-- Date With Me, Please! · MySQL 8 schema (database: webloverdb)
-- Safe to run again: it only creates what's missing. Run it with `npm run db:setup`
-- (reads the connection from .env) or paste it into MySQL Workbench.
-- utf8mb4 everywhere, so emoji in invitations survive. The default collation is
-- case-insensitive, so "Alex" and "alex" count as the same username.
-- Times are UTC and have no defaults on purpose: every query writes them with UTC_TIMESTAMP()
-- (UTC_TIMESTAMP(3) for updated_at). MySQL's own clock may be on local time (+8), so a default
-- would silently be 8 hours off; a missing time fails loudly instead.

SET NAMES utf8mb4;

-- Creators and the admin. The admin is a user with role = 'admin', made only by tools/make-admin.mjs.
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username      VARCHAR(20)  NOT NULL,
  pass_hash     VARCHAR(255) NOT NULL,              -- PBKDF2: "pbkdf2$<iterations>$<salt>$<hash>"
  display_name  VARCHAR(60)  NOT NULL,
  contact       VARCHAR(100) NULL,                  -- optional email or phone, for the admin
  role          ENUM('creator','admin') NOT NULL DEFAULT 'creator',
  disabled      TINYINT(1)   NOT NULL DEFAULT 0,
  created_at    DATETIME     NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Logged-in browsers. Only the SHA-256 of the cookie token is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash  CHAR(64)     NOT NULL,
  user_id     INT UNSIGNED NOT NULL,
  expires_at  DATETIME     NOT NULL,
  created_at  DATETIME     NOT NULL,
  PRIMARY KEY (token_hash),
  KEY ix_sessions_user (user_id),
  KEY ix_sessions_expires (expires_at),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- One invitation = one booking page. Editable in every status except 'disabled'.
--   draft → waiting (payment sent) → active (admin approved) → disabled (admin turned it off)
--                    ↘ rejected (admin note) → waiting (payment sent again)
CREATE TABLE IF NOT EXISTS invitations (
  id           CHAR(12)     NOT NULL,                -- random, also the link: …/booking/#i=<id>
  user_id      INT UNSIGNED NOT NULL,
  title        VARCHAR(80)  NOT NULL DEFAULT '',     -- who it's for, shown on the card
  data         JSON         NOT NULL,                -- same shape as the link data today
  secret_lock  JSON         NULL,                    -- the secret word as NameLock hashes, never the word
  status       ENUM('draft','waiting','active','rejected','disabled') NOT NULL DEFAULT 'draft',
  created_at   DATETIME     NOT NULL,
  updated_at   DATETIME(3)  NOT NULL,                   -- also catches edits from two tabs
  approved_at  DATETIME     NULL,
  PRIMARY KEY (id),
  KEY ix_invitations_user (user_id, updated_at),
  KEY ix_invitations_status (status),
  CONSTRAINT fk_invitations_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Every Maya payment try. A rejected try stays as history; the next try is a new row.
CREATE TABLE IF NOT EXISTS payments (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  invitation_id  CHAR(12)     NOT NULL,
  amount         INT UNSIGNED NOT NULL,              -- whole pesos (₱)
  reference      VARCHAR(40)  NOT NULL,              -- Maya reference number
  receipt_key    VARCHAR(100) NULL,                  -- R2 key under receipts/; NULL after cleanup
  status         ENUM('waiting','approved','rejected') NOT NULL DEFAULT 'waiting',
  admin_note     VARCHAR(300) NULL,                  -- shown to the creator when rejected
  created_at     DATETIME     NOT NULL,
  reviewed_at    DATETIME     NULL,
  PRIMARY KEY (id),
  KEY ix_payments_queue (status, created_at),        -- "oldest waiting first"
  KEY ix_payments_reference (reference),             -- "this reference was used before"
  KEY ix_payments_invitation (invitation_id),
  CONSTRAINT fk_payments_invitation FOREIGN KEY (invitation_id) REFERENCES invitations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Small settings the admin changes from the admin page (for now: price_php).
CREATE TABLE IF NOT EXISTS settings (
  name   VARCHAR(40)  NOT NULL,
  value  VARCHAR(200) NOT NULL,
  PRIMARY KEY (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Wrong logins and sign-ups per IP, for the lockout (5 wrong logins → 15 min; 5 sign-ups per hour).
CREATE TABLE IF NOT EXISTS login_tries (
  id        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ip        VARCHAR(45)     NOT NULL,
  kind      ENUM('login','signup') NOT NULL,
  tried_at  DATETIME        NOT NULL,
  PRIMARY KEY (id),
  KEY ix_login_tries (ip, kind, tried_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Starting price: the Maya QR (images/QR/QR-CODE.webp) has ₱100.00 built in. INSERT IGNORE keeps a
-- price the admin already changed. If the price changes, the QR has to be replaced too.
INSERT IGNORE INTO settings (name, value) VALUES ('price_php', '100');

-- ---------- P2 ----------
-- When the invitee tapped Yes (paid #i= invitations only; tests by the owner or the admin don't count).
-- MySQL 8 has no "ADD COLUMN IF NOT EXISTS", so check first: safe to run again.
SET @has_yes := (SELECT COUNT(*) FROM information_schema.COLUMNS
                  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'invitations' AND COLUMN_NAME = 'answered_yes_at');
SET @sql := IF(@has_yes = 0, 'ALTER TABLE invitations ADD COLUMN answered_yes_at DATETIME NULL AFTER approved_at', 'SELECT 1');
PREPARE add_yes FROM @sql; EXECUTE add_yes; DEALLOCATE PREPARE add_yes;

-- Earlier versions of an invitation, for "Undo my changes": a copy of what was there before a save,
-- at most one every 10 minutes, the newest 15 kept.
CREATE TABLE IF NOT EXISTS invitation_versions (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  invitation_id  CHAR(12)     NOT NULL,
  title          VARCHAR(80)  NOT NULL DEFAULT '',
  data           JSON         NOT NULL,
  secret_lock    JSON         NULL,
  saved_at       DATETIME(3)  NOT NULL,             -- when that version was the current one (its updated_at)
  created_at     DATETIME     NOT NULL,
  PRIMARY KEY (id),
  KEY ix_versions_invitation (invitation_id, id),
  CONSTRAINT fk_versions_invitation FOREIGN KEY (invitation_id) REFERENCES invitations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- What the admin did and when (approve, reject, turn off, delete, password reset, price…)
CREATE TABLE IF NOT EXISTS admin_log (
  id        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id  INT UNSIGNED    NULL,
  action    VARCHAR(40)     NOT NULL,
  target    VARCHAR(80)     NOT NULL DEFAULT '',
  detail    VARCHAR(300)    NOT NULL DEFAULT '',
  at        DATETIME        NOT NULL,
  PRIMARY KEY (id),
  KEY ix_admin_log_at (at),
  CONSTRAINT fk_admin_log_admin FOREIGN KEY (admin_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
