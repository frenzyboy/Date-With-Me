/* =========================================================
   MySQL through Cloudflare Hyperdrive (binding HYPERDRIVE).

   One connection per request, opened only when a route runs its first query and
   closed after the response is sent (Hyperdrive keeps the real pool near the database).

     const db = openDb(env, ctx);
     const user = await db.one("SELECT id FROM users WHERE username = ?", [name]);
     db.close();   // the router does this for every request

   Always pass values as `?` placeholders; never glue text into SQL.
   Times: write them with UTC_TIMESTAMP() in the SQL (the tables have no time defaults, see schema.sql);
   mysql2 reads them back as UTC (timezone "Z").
   Locally (`npm run dev`) the connection comes from .env:
     CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE=mysql://USER:PASSWORD@127.0.0.1:3306/webloverdb
   ========================================================= */
import { createConnection } from "mysql2/promise";

export function openDb(env, ctx) {
  let conn = null;   // a promise, so two queries at once share one connection

  function connect() {
    if (!env.HYPERDRIVE) throw new Error("The database isn't set up on this site (no HYPERDRIVE binding).");
    conn = conn || createConnection({
      host: env.HYPERDRIVE.host,
      port: env.HYPERDRIVE.port,
      user: env.HYPERDRIVE.user,
      password: env.HYPERDRIVE.password,
      database: env.HYPERDRIVE.database,
      charset: "utf8mb4",
      timezone: "Z",             // DATETIME values are UTC
      disableEval: true          // Workers don't allow eval; mysql2 needs this to run there
    });
    return conn;
  }

  return {
    get ready() { return !!env.HYPERDRIVE; },

    // All rows (SELECT) or the result info (INSERT/UPDATE/DELETE: affectedRows, insertId)
    async query(sql, params = []) {
      const c = await connect();
      const [rows] = await c.query(sql, params);
      return rows;
    },

    // The first row, or null
    async one(sql, params = []) {
      const rows = await this.query(sql, params);
      return Array.isArray(rows) && rows.length ? rows[0] : null;
    },

    // Several queries that must all happen or none (e.g. save a payment + change the status)
    async transaction(work) {
      const c = await connect();
      await c.beginTransaction();
      try {
        const out = await work({ query: async (sql, params = []) => (await c.query(sql, params))[0] });
        await c.commit();
        return out;
      } catch (e) {
        await c.rollback().catch(() => {});
        throw e;
      }
    },

    close() {
      if (!conn) return;
      const done = conn.then(c => c.end()).catch(() => {});
      conn = null;
      if (ctx && ctx.waitUntil) ctx.waitUntil(done);
    }
  };
}
