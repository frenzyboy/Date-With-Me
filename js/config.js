/* =========================================================
   CONFIG: edit content here, not in the markup
   ========================================================= */
const CONFIG = {
  // Her first name is typed by her in Section A; this is only used if she leaves it blank somehow
  HER_NAME: "Beautiful",
  // The answer to the welcome checkpoint (not case sensitive).
  // The published page never contains it: `node tools/build.mjs` swaps it for scrambled codes (NAME_LOCK).
  SECOND_NAME: "Christina",
  MY_NAME: "Gabriel",
  // Pace of the whole page: 1 = normal, 1.5 = slower, 0.7 = faster.
  // For testing you can also add ?speed=0.2 to the link.
  speed: 1,

  // Welcome checkpoint lines. {me} = MY_NAME, {name} = SECOND_NAME, {letter} = its first letter
  gate: {
    hello: "Halt! ✋ Who goes there?",
    empty: "Name first, please. I can't check an empty box. 🐻",
    thinking: "Wait a minute… I need to check this one. 🤔",
    log: ["Checking the guest list", "Comparing with {me}'s heart", "Running cuteness scan"],
    drumroll: "Drumroll… 🥁",
    wrong: [
      "You're not the girl I'm looking for 😤",
      "ACCESS DENIED. The bear is not impressed. 😠",
      "Hmm… suspicious. Try again, mystery girl. 🕵️"
    ],
    hint: "Okay, okay, here's a hint: it starts with “{letter}”… 🤫",
    close: "Sooo close… check the spelling 👀",
    sure1: "{name}? …Are you sure? 🤨",
    sniff: "*sniff sniff* 👃",
    sure2: "Hmm… REALLY sure? 🧐 Because the real {name} is very cute. Impostors get sent home. 🐻",
    retry: "Take your time. I'm patient. Mostly. 🕶️",
    lastScan: "Fine… one last scan…",
    shocked: "…!!! 😳",
    welcome: "IT'S REALLY YOU! Hi {name}, my favorite person 💖 {me} has been waiting for you."
  },

  // Step 3: photo booth
  booth: {
    caption: "Applicant photo · Rating: 11/10 · Approved by {bear} ✔",
    taken: "Gorgeous. {Bear} needs a minute. 😍",
    shy: "{Bear} covered its eyes. No photo, no problem. 🙈 (You can still add one.)"
  },

  // Step 4: "How well do you know {me}?" — answer = index of the right option (0, 1, 2) or "any".
  // yes = shown when she's right, no = shown when she's wrong, miss = the stamp on a wrong pick.
  quiz: [
    {
      q: "What does {me} call you most of the time?",
      options: ["Tito 🧔", "Kuya 👦", "Hobby 💗", "Mader 👩", "Bakla 💅"],
      answer: 2,
      yes: "Correct, Hobby. 💗 Get used to it.",
      no: "It's Hobby! 💗 Always has been, Hobby."
    },
    {
      q: "Which part of your face does {me} like the most?",
      options: ["Your nose 👃", "Your eyes 👀", "Your angry eyebrows 😤"],
      answer: 1,
      yes: "Your eyes. 👀 Every time he looks at them, he forgets what he was saying.",
      no: "It's your eyes. 👀 He forgets his own words when he looks at them."
    },
    {
      q: "What would {me} play on repeat all day?",
      options: ["Rain sounds 🌧️", "You singing 🎤", "His own jokes 🤡"],
      answer: 1,
      yes: "Your voice. 🎶 You sing so good, it's honestly unfair.",
      no: "It's you singing! 🎤 Your voice is his favorite song."
    },
    {
      q: "Why does {me} think you're so special?",
      options: ["You're kind 💗", "You're caring 🤍", "Both. Obviously. ✨"],
      answer: 2,
      miss: "ALMOST 💗",
      yes: "Kind AND caring. That's rare, honey. 💗",
      no: "Not wrong… but it's both. Kind AND caring. That's rare, honey. 💗"
    },
    {
      q: "Fill in the blank: {me} is ___ lucky to know you.",
      options: ["A little 🤏", "Very 🙌", "Ridiculously 🍀"],
      answer: "any",
      yes: "Trick question: all correct. He's all of them. 🍀"
    }
  ],
  quizResult: {
    percent: 300,
    text: "The system is shocked. {me} is not surprised. 💞",
    score: "You got {score} of {total} right. The rest he'll explain on the date."
  },

  // Step 6: sliders. Each stop has its own reply from {me}. Every slider is also shown on the ticket.
  moods: [
    {
      id: "hunger", label: "Hunger level",
      stops: ["🥨 A little snack", "🍟 Snack & a drink", "🍔 A proper meal", "🍕 Two meals", "🍽️ I will eat the menu"],
      replies: [
        "Just a snack? I'll bring backup snacks anyway.",
        "Snack & a drink. Classic.",
        "A proper meal. Excellent decision.",
        "Two meals. Respect. 🫡",
        "Noted: maximum hunger. {me}'s wallet is preparing itself. 💸"
      ]
    },
    {
      id: "laugh", label: "Laugh level",
      stops: ["🙂 Polite smile", "😄 Giggles", "😂 Real laughs", "🤣 Can't breathe", "🐷 Snort-laughing allowed"],
      replies: [
        "A polite smile… challenge accepted. 😏",
        "Giggles. I can work with that.",
        "Real laughs. My bad jokes are ready.",
        "Can't breathe?! I'll bring water.",
        "Snort-laughing allowed. Cutest sound anyway."
      ]
    },
    {
      id: "talk", label: "Talk level",
      stops: ["🤫 Quiet & cozy", "💬 Easy chat", "🗣️ Lots of stories", "📢 Non-stop stories", "🎤 Karaoke mode"],
      replies: [
        "Quiet & cozy. Comfortable silence is nice too.",
        "Easy chat. Perfect.",
        "Lots of stories. I'm all ears. 👂",
        "Non-stop stories. I want to hear every one.",
        "Karaoke mode?! Yes please. You know I love your voice. 🎤"
      ]
    }
  ],

  // Step 8: catch-the-hearts mini-game. {score} = hearts caught, {me} = MY_NAME
  game: {
    seconds: 10,
    hearts: ["❤️", "💖", "💗", "💕", "💘"],
    honey: "🍯", honeyChance: 0.12, honeyPoints: 5,
    intro: "Tap the hearts as they fall. 🍯 honey jars are worth 5!",
    badge: "💘 Official Heart Catcher",
    lowScore: 8,
    lowWin: "Only {score}? Doesn't matter. You caught the one that counts: {me}'s. 💘",
    highWin: "{score} hearts! Okay, show-off. You caught {me}'s heart a long time ago anyway. 💘",
    // {me}'s own record, shown before she plays and compared after each round. {best} = this number
    myBest: 40,
    record: "🏆 {me}'s highest score: {best}. Can you beat it?",
    beatRecord: "🏆 NEW RECORD! You beat {me}'s {best}. He's never living this down. 😱",
    tieRecord: "🏆 You tied {me}'s record of {best}. A perfect match, obviously. 💞",
    underRecord: "🏆 {me}'s record is still {best}… for now. 😏"
  },

  activities: [
    { id: "coffee",  emo: "☕", t: "Coffee",          s: "Cozy & classic",       note: "Excellent choice. I will pretend to know about coffee." },
    { id: "icecream",emo: "🍦", t: "Ice cream",       s: "Two scoops included",
      // One message per tap, in order (it keeps cycling if she keeps trying)
      blocked: [
        "Sorry, this item is not available for you because of your asthma. {me}'s rules: your lungs come first 💗 Please choose another package.",
        "Still no ice cream. 🍦🚫 Your lungs and I had a meeting. They said no.",
        "Tapping it harder won't help. 😌 The system is very protective of you.",
        "Error 418: ice cream permanently out of stock (for you). The coffee is warm and safe ☕",
        "Okay, deal: no ice cream, but dessert on the date is 100% yours. 🍰 It's in the terms, I can't take it back."
      ] },
    { id: "sunset",  emo: "🌅", t: "Sunset walk",     s: "Golden hour views",    note: "Romantic. Comfortable shoes recommended." },
    { id: "food",    emo: "🌮", t: "Street food",     s: "Tasting tour",         note: "Great taste. Napkins are on me." },
    { id: "movie",   emo: "🍿", t: "Movie",           s: "You pick the film",    note: "You pick the movie. I hold the popcorn. Deal." },
    { id: "surprise",emo: "🎁", t: "Surprise me",     s: "Trust the process",    note: "Risky. I like it. Planning has already begun." }
  ],
  // Only these dates can be picked (YYYY-MM-DD)
  dates: [
    { id: "2026-12-24", emo: "🎄", s: "Christmas Eve" },
    { id: "2026-12-25", emo: "🎁", s: "Christmas Day" },
    { id: "2026-12-30", emo: "✨", s: "Almost New Year" }
  ],
  slots: [
    // hour = start time used by the countdown and the calendar event (24h clock)
    { id: "morning",   emo: "☀️", t: "Morning",   s: "I'll bring the coffee",    hour: 10 },
    { id: "afternoon", emo: "🌤️", t: "Afternoon", s: "I'll bring the snacks",    hour: 15 },
    { id: "evening",   emo: "🌙", t: "Evening",   s: "I'll bring the bad jokes", hour: 18 }
  ],
  terms: [
    "This Temporary Date™ is valid for one (1) outing and may be extended without prior notice.",
    "The applicant agrees to be laughed *with*, never *at*.",
    "Food can be shared, but dessert is 100% yours. No negotiations.",
    "The requester promises to arrive on time and slightly overdressed.",
    "Awkward silences will be filled with bad jokes. Complaints may be filed in the form of eye-rolls.",
    "Photos are allowed. Unflattering photos must be deleted immediately upon request. Taking photos together is optional, unless the applicant happens to want one.",
    "Holding hands is optional and subject to the applicant's approval at any time.",
    "Phones are allowed, but friendly reminder: the person across the table is way more interesting than your feed. (Food pictures are exempt.)",
    "The requester promises to make sure the applicant gets home safe and sound.",
    "The webpage made for this booking will be taken down when this agreement ends, unless extended by both parties (or extended to forever).",
    "At the applicant's discretion, this Temporary Date™ may be upgraded to a permanent one.",
    "The applicant reserves the right to smile, laugh, and enjoy the date without any expectations or obligations."
  ]
};

// Secret room: the little home page she can open after the ticket.
// {me} = MY_NAME, {name} = SECOND_NAME, {her} = her first name,
// {activity} / {date} / {time} = what she picked in the booking.
CONFIG.room = {
  title: "Welcome to the secret room 🔐",
  intro: "Only ticket holders get in here, {her}. {Bear} checked. Twice.",
  // Official notice at the top of the room
  notice: {
    title: "Official notice 📜",
    lines: [
      "This webpage was made just for you, {her}. Nobody else has the key. 🔐",
      "As stated in the Temporary Date™ Agreement, it will be taken down when the contract ends.",
      "Extension options: it can be extended if we keep dating… or extended to forever. ♾️"
    ],
    status: "Status: Active ✔ · Expires: end of contract · Extension: up to us 💗",
    stamp: "MADE FOR YOU"
  },
  dateTitle: "About our date",
  dateNote: "{activity} on {date}, {time}. I'll be there early (and slightly overdressed, as promised in the terms). You don't need to plan anything. Just bring yourself, that's the whole point. 💗",
  meTitle: "A little about me",
  meNote: "Hi, it's {me}. I'm the nervous one who built a whole booking system just to ask you out. 🙈 I like bad jokes, good food and, apparently, you. More about me coming soon… for now, ask me anything on the date.",
  sign: "— {me}",
  back: "Back to registration",

  // The sealed love letter. Tap the heart to open; each paragraph types itself out.
  // (Draft: rewrite it in your own words.)
  letterTitle: "A letter for you",
  letterHint: "Sealed. Tap the heart to open.",
  letter: [
    "Dear {her},",
    "If you're reading this, you said yes. I'm probably still smiling about it somewhere.",
    "I made this whole silly booking system because asking you normally felt too small for how much I wanted to ask. Thank you for clicking through every step, even the bear's interrogation.",
    "I can't wait to see you. Bring your appetite, your laugh, and maybe your singing voice.",
    "Yours (temporarily, for now),"
  ],
  letterSign: "{me} 💌",

  // Shown when she taps the letter or a door while another one is still opening
  oneAtATime: "One at a time 😌 Finish reading the one that's open first.",

  // The last door, at the very end of the room. Opens like `door` below.
  lastDoor: {
    title: "The last door",
    sign: "Open this one last",
    hint: "I saved the most honest one for the end.",
    // Knock-knock before it opens: the door's lines and her answers (buttons) take turns
    knock: ["Knock knock. 🚪", "Who's there?", "Real.", "Real who?", "Real-ly me. And everything I've ever told you was real. 🤍"],
    message: [
      "Hey {her} 💗",
      "I know we haven't known each other for very long. But there's one thing I want you to be sure of.",
      "Nothing I've ever told you was fake. Not one compliment. I know I turn into a bit of a fanboy when it comes to you 🙈, but every single word was real.",
      "And when I laugh with you, that's real too. I've never faked a laugh with you. You just make me laugh like that.",
      "It's only been a short time, but everything I've felt in it has been real. 🤍"
    ],
    messageSign: "— {me}"
  },

  // Prank door: the first taps only rattle it (one line each from `refusals`);
  // tap number `taps` opens it, and inside is a frog saying sorry.
  prank: {
    title: "Another door",
    sign: "You don't need to open this door",
    hint: "Really. Nothing to see here.",
    taps: 5,
    refusals: [
      "It's locked. 🔒",
      "Seriously, you don't need to open it. 😅",
      "{Bear} is holding it shut from the other side. 🐻",
      "Okay, okay… you're very persistent. One more push. 😩"
    ],
    sorry: "SORRY 🙏",
    reveal: "You opened it for… a frog. Sorry! 🐸 But you didn't give up, and honestly, that's one of my favorite things about you."
  },

  // A closed door near the bottom of the room. She doesn't have to open it;
  // if she taps it, it swings open and the message types out.
  door: {
    title: "One more door",
    sign: "You don't need to open this one",
    hint: "This room is something else.",
    // Knock-knock before it opens: the door's lines and her answers (buttons) take turns
    knock: ["Knock knock. 🚪", "Who's there?", "{me}.", "{me} who?", "{me}, who misses you every single day. 💗"],
    message: [
      "Hey {her} 💗",
      "I know we haven't had much time on our calls lately, and things don't feel quite like they used to. Those first 7 days of talking felt like our normal, and then life got in the way.",
      "My shift at work changed, so by the time I get home it's already 11pm. I don't want you to think it's because I care less, because it's the opposite.",
      "I just wanted you to know that I really miss you, every single day. I miss hearing your voice.",
      "I know we're still at the beginning, so I'm always careful not to push or overstep. I want to respect your space and go at a pace that feels right for you. But I didn't want to stay quiet about how I feel either.",
      "So here it is: I miss you, and I'm still here. If you're ever free, even for a short call, I'd love that. 🤍"
    ],
    messageSign: "— {me}"
  },

  // Countdown to the date she picked (uses the slot's hour)
  countdownTitle: "Countdown to our date",
  countdownToday: "It's today!! 💖 See you soon.",
  countdownPast: "Our first date already happened. Thank you for saying yes 💗",
  calendarBtn: "Add to calendar 📅",
  calendarTitle: "Temporary Date™ with {me} 💖",
  calendarHours: 3,

  // "Reasons I like you" flip cards. front = shown first, back = shown after a tap. (Draft: edit freely.)
  reasonsTitle: "Reasons I like you",
  reasonsHint: "Tap a card to flip it",
  reasons: [
    { front: "👀", back: "Your eyes. I forget what I was saying every single time." },
    { front: "🎤", back: "Your voice. You sing so well it's honestly unfair." },
    { front: "💗", back: "You're kind, even when nobody's watching." },
    { front: "🤍", back: "You care about people in a way that makes them feel safe." },
    { front: "📞", back: "How every \"quick call\" with you turns into hours, and I still never want it to end." },
    { front: "🍯", back: "I really like calling you \"honey\", even though I get shy every time I say it. 🙈" }
  ],
  // Extra photos for the carousel, e.g. { src: "images/us-1.jpg", caption: "…" }.
  // Her selfie from the photo booth is always shown first; with no photos at all the carousel is hidden.
  // (When publishing, add each photo to `files` too.)
  photos: []
};

// Photo sections in the secret room (js/steps/gallery.js). Captions can use {her}, {me}, {bear}.
// When publishing, every photo listed here must be in `files` too (same path).
CONFIG.room.gallery = (() => {
  const dir = "images/hannah/";
  const shots = (batch, names) => names.map(n => `${dir}${batch}/Screenshot_20261126-${n}_1.webp`);
  const wall = shots("batch 1", ["010713", "010727", "010740", "010752", "010809", "010821", "010830", "010842", "010914"]);
  const instant = shots("batch 3", ["011449", "011459", "011508", "011516"]);
  const outfits = shots("batch 2", ["011331", "011340", "011348"]);
  const [scratch] = shots("batch 4", ["011622"]);
  return {
    // 3×3 board of pinned Polaroids
    wall: {
      title: "Exhibit wall",
      hint: "Evidence that you're the cutest applicant. Tap any photo to inspect it.",
      photos: wall.map((src, i) => ({ src, caption: `Exhibit ${"ABCDEFGHI"[i]}` }))
    },
    // Blank instant photos: each one she taps develops from dark film to the photo
    instant: {
      title: "Fresh instant photos",
      hint: "Still developing… tap each one to shake it 📸",
      waiting: "Tap to develop",
      done: "All developed. {Bear} says the camera loves you. 📸",
      photos: [
        { src: instant[0], caption: "Shy mode: on 🙈" },
        { src: instant[1], caption: "Cutest passenger 🚗" },
        { src: instant[2], caption: "Window light, perfect timing" },
        { src: instant[3], caption: "11/10, no filter needed" }
      ]
    },
    // Fanned cards, each with a stamp that appears when they spread
    outfits: {
      title: "Outfit check",
      hint: "Tap the cards to spread them out.",
      hintOpen: "Security has been alerted. Tap a card to look closer.",
      photos: [
        { src: outfits[0], stamp: "10/10 OUTFIT", caption: "Outfit check: passed with honors" },
        { src: outfits[1], stamp: "DRESS CODE: EXCEEDED", caption: "The dress code was not ready for this" },
        { src: outfits[2], stamp: "TOO PRETTY ⚠️", caption: "Security alert: too pretty" }
      ]
    },
    // One photo under a scratch-card layer
    scratch: {
      title: "One last surprise",
      hint: "Scratch the card with your finger ✨",
      cover: "Scratch me ✨",
      photo: { src: scratch, caption: "Officially the prettiest applicant. {Bear} agrees. 💗" }
    }
  };
})();

// Envelope at the very start: "You have 1 new letter 💌"
CONFIG.intro = {
  title: "You have 1 new letter 💌",
  hint: "Tap the heart to open",
  letter: "Official business inside 🐻"
};

// Step 2: she names the bear. {bear} / {Bear} in any text becomes the name she picks.
CONFIG.bearName = {
  hello: "Hi! I'm your guide for today. I don't have a name yet… 🥺",
  reply: "{bear}? I LOVE it. That's me now. 🥹",
  note: "Name saved. {Bear} will walk you through the booking.",
  ideas: [
    { id: "honey",  emo: "🍯", t: "Mr. Honey",       s: "Sweet & sticky",      reply: "Mr. Honey! Sweet, like the person naming me. 🍯" },
    { id: "fluffy", emo: "☁️", t: "Sir Fluffington", s: "Very distinguished",  reply: "Sir Fluffington, at your service. 🎩" },
    { id: "junior", emo: "🧸", t: "Gabriel Jr.",     s: "Same nervous energy", reply: "Gabriel Jr.?! Okay, I AM nervous a lot. 😅" },
    { id: "boba",   emo: "🧋", t: "Boba",            s: "Short & cute",        reply: "Boba! Short, round, cute. Accurate. 🧋" }
  ]
};

// Pickup lines she rates. low = 1–2 stars, mid = 3 stars, high = 4–5 stars. {avg} = her average.
CONFIG.pickup = {
  lines: [
    { line: "Are you a phone call? Because I could listen to you for hours. 📞",
      low: "Okay, shorter calls then. 😅 (He's not agreeing to that.)", mid: "A 3? He'll call back with a better one.", high: "He's already planning a 3-hour call. 📞💖" },
    { line: "Are you a bear? Because I can't bear a single day without you. 🐻",
      low: "{Bear} is offended on behalf of all bears. 😤", mid: "{Bear} says it was un-bear-ably average.", high: "{Bear} approves. Bear-y approved. 🐻💖" },
    { line: "Your eyes are so pretty, I forgot my next pickup line.",
      low: "He really did forget it. That's on your eyes. 👀", mid: "Fair. He's still staring, though.", high: "He's still not over the eyes. 👀💖" }
  ],
  goodAvg: "Average ⭐ {avg}. {me} will never stop talking about this.",
  okAvg: "Average ⭐ {avg}. He'll keep practicing. On you.",
  badAvg: "Average ⭐ {avg}. Noted. The date will have zero pickup lines. (Probably.)"
};

// The little bear in the corner. Each reaction is [mood, text].
// Moods: nervous, sad, happy, angry, think, suspicious, shocked
CONFIG.buddy = {
  steps: ["applicant", "activity", "mood", "pickup", "schedule", "terms", "home"],
  enter: {
    home:      ["happy", "Welcome back! I picked you some lilies. 🐻"],
    applicant: ["happy", "Psst, it's me, {bear}. I'll be down here. 👋"],
    activity:  ["think", "Ooh, I love this part. Choose wisely."],
    mood:      ["happy", "Be honest. {me} is taking notes."],
    pickup:    ["nervous", "He practiced these in the mirror. Be gentle. 😬"],
    schedule:  ["happy", "Any day works. His calendar is suspiciously empty."],
    terms:     ["suspicious", "Read the fine print. I wrote some of it. 🧐"]
  },
  activity: {
    coffee:   ["happy", "Coffee! Cozy. I'll take a cookie. ☕"],
    icecream: ["sad", "Nope. Your lungs come first. 💗"],
    sunset:   ["happy", "Golden hour! So romantic I might cry. 🥹"],
    food:     ["happy", "Street food?! I'm drooling. 🤤"],
    movie:    ["happy", "Movie night! I'm guarding the popcorn. 🍿"],
    surprise: ["shocked", "A SURPRISE?! He doesn't even have a plan yet!! 😱"]
  },
  slots: {
    morning:   ["happy", "Morning date! Fresh and early. ☀️"],
    afternoon: ["happy", "Afternoon. Snacks confirmed. 🌤️"],
    evening:   ["happy", "Evening. Stars and bad jokes. 🌙"]
  },
  misc: {
    date:    ["happy", "Saved! I'll circle it in my calendar. 📅"],
    moodMax: ["shocked", "Maximum?! Bold. I respect it."],
    moodMin: ["think", "Low-key. Also good."],
    cutest:  ["suspicious", "You can't uncheck that. I tried too."],
    noBack:  ["angry", "There's no going back! Only forward! 😤"],
    agree:   ["happy", "Agreed! Now sign it, officially. ✍️"],
    signed:  ["happy", "Beautiful signature. Very official. 🖋️"]
  }
};

// Her own place (PLAN-HANNAH.md): the home screen she lands on after she said yes.
// {her} = her first name, {me}, {bear}/{Bear}, {ticket} = her ticket number,
// {activity} / {date} / {time} = what she picked. {best} = a game's best score.
CONFIG.home = {
  label: "{her}'s place 🏠",
  status: "Welcome back ✔",
  eyebrow: "Members only · Ticket {ticket}",
  title: "Welcome back, {her} 💗",
  intro: "This is your place now. Pick anything, as often as you like. {Bear} keeps the key.",
  back: "← Back home",
  // The lily bouquet under the greeting (lilies are her favourite). It has 7 lilies: one more opens
  // on every day she visits (Keepsake), and every tap shows the next note.
  // {n} = lilies open, {left} = buds still closed.
  lily: {
    title: "Lilies, for you",
    first: "{me} heard lilies are your favourite. These ones never wilt. 🤍",
    hint: "Tap the lilies 🌸",
    day: "Day {n}: a new lily opened, just for you. 🌸",
    again: "{left} more to go. A new one opens every day you visit. 🌱",
    full: "All 7 lilies are open. A whole bouquet, one visit at a time. 💐",
    fullAgain: "Your bouquet is complete. It stays like this, forever in bloom. 🤍",
    growHint: "Tap the lilies 🌸 · a new one opens each day you visit",
    notes: [
      "The last bud opened just for you. 🌸",
      "Fun fact: lilies stand for pure, honest love. No comment. 😌",
      "{Bear} tried to pick these himself. It was a whole thing. 🐻",
      "A lily for every time you made {me} smile. He ran out of space. 💗",
      "Still blooming. Just like the way he feels about you. 🤍"
    ]
  },
  // The tiles, in order. id: ticket, letters, coupons, write, photos, covers, games, replay, room
  // ({me} also gets a 📬 Inbox tile, CONFIG.home.inbox, that only he can see)
  tiles: [
    { id: "ticket",  emo: "🎟️", t: "My ticket", s: "See it big, save it" },
    { id: "letters", emo: "✉️", t: "Open when…", s: "Letters for every mood" },
    { id: "coupons", emo: "🎫", t: "Coupons", s: "Redeemable. Really." },
    { id: "write",   emo: "📝", t: "Write to {me}", s: "He reads every one" },
    { id: "photos",  emo: "📷", t: "Photos", s: "All of them, no doors" },
    { id: "covers",  emo: "🎵", t: "Covers", s: "Songs and piano 🎶" },
    { id: "games",   emo: "🎮", t: "Minigames", s: "Beat your best" },
    { id: "replay",  emo: "💌", t: "Try the invitation again", s: "Your real yes stays safe" },
    { id: "room",    emo: "🚪", t: "Secret room", s: "Letters, doors and a frog" }
  ],

  // Visits (Keepsake): the chips under the greeting. {streak} = days in a row, {visits} = days visited.
  streak: {
    row: "🔥 {streak} days in a row",
    visits: "💗 Visit day {visits}",
    lilies: "🌸 {n}/7 lilies"
  },

  // A note for every day: the card on the home screen shows a different one each day
  // (picked by the date, so the list goes round). SAMPLE TEXTS: change them to your own.
  daily: {
    title: "Today's note 💌",
    notes: [
      "You don't have to do anything special today. You're already someone's favourite person.",
      "Reason I like you #1: the way you laugh at your own jokes before you finish them.",
      "Drink some water. {me}'s orders. 💧",
      "If today feels long, remember: it ends, and tomorrow you get another lily. 🌸",
      "Someone out there replays your voice notes. (It's {me}.)",
      "You make ordinary days feel like a plan.",
      "Reason I like you #2: you're kind even when nobody is watching.",
      "{Bear} says hi. {Bear} also says you look nice today. {Bear} is right.",
      "Fun fact: you crossed {me}'s mind more times today than he'd admit.",
      "Be proud of the small things you did today. He is.",
      "Reason I like you #3: you make people around you feel safe.",
      "Rest is productive too. Go easy on yourself today. 🤍",
      "You're the best part of {me}'s phone screen time.",
      "Whatever happens today, you still have a ticket to a date. 🎟️",
      "Reason I like you #4: your taste in music (mostly). 🎵",
      "Smile at least once today. Doctor's orders. Well, {me}'s orders.",
      "You are allowed to take up space. Loudly, if you want.",
      "Reason I like you #5: you remember the small things people say.",
      "Today's forecast: 100% chance of {me} thinking about you. ☀️",
      "Breathe in. Breathe out. You're doing better than you think.",
      "Reason I like you #6: you're cute when you're sleepy. Don't argue.",
      "Little reminder: lilies, songs and a bear are waiting for you here, any time.",
      "You make the world a little softer.",
      "Reason I like you #7: you said yes. 💗",
      "Treat yourself to something small today. You've earned it.",
      "If no one told you today: you're doing great.",
      "Reason I like you #8: the way you talk about the things you love.",
      "One day closer to our date. 📅",
      "You're someone's reason to check their phone. (Still {me}.)",
      "Reason I like you #9: you're you. That's the whole reason, really.",
      "Good night in advance. Sleep well when it's time. 🌙"
    ]
  },

  // "Open when…" letters. Each opens once into a letter from {me}; she can read them again any time.
  // text = paragraphs. SAMPLE TEXTS: change them to your own.
  letters: {
    title: "Open when… ✉️",
    hint: "Letters for different moods. Open the one that fits today.",
    opened: "opened",
    close: "Fold it back ✉️",
    sign: "— {me} 💗",
    list: [
      { id: "sad", emo: "🌧️", when: "you're sad",
        text: ["Hey. Come here for a second.", "You don't have to explain why you're sad. You don't even have to fix it right now. Some days are just heavy, and that's allowed.",
          "But I want you to know something: you're not alone in it. If you want to talk, I'm one message away. If you don't, I'll just sit with you, even from far away.",
          "It will pass. And when it does, I'll still be here."] },
      { id: "sleep", emo: "🌙", when: "you can't sleep",
        text: ["Can't sleep? Same, probably. I'm likely awake thinking about something you said.", "Put the phone a little further from your face. Take three slow breaths. In… and out.",
          "Now think of something small and nice: warm blankets, rain outside, the smell of coffee in the morning, our date.", "Close your eyes. Good night. 🌙"] },
      { id: "miss", emo: "💭", when: "you miss me",
        text: ["You miss me? Good. I mean, not good. But also… good. 😌", "Here's a secret: I probably miss you more. I just pretend to be cool about it.",
          "Go play one of the covers, I recorded them thinking of you. Or send me a message. I'll answer faster than you think."] },
      { id: "bad", emo: "😤", when: "you had a bad day",
        text: ["Okay. Who do I need to fight? {Bear} is ready. {Bear} has been practicing.", "Seriously though, I'm sorry today was bad. You didn't deserve it.",
          "Tomorrow is a new day, and you get a new lily for coming back here. That's a deal.", "Now go eat something good, and let me know when you're home safe."] },
      { id: "laugh", emo: "😂", when: "you need a laugh",
        text: ["Why did the bear dissolve in water? Because it was polar. 🐻‍❄️", "What do you call a sleeping bull? A bulldozer.",
          "Why don't eggs tell jokes? They'd crack each other up.", "If none of these worked, picture {me} trying to look cool on our date. There. You laughed."] },
      { id: "happy", emo: "✨", when: "you're happy",
        text: ["You're happy! That's my favourite version of you.", "Whatever made you smile today, I hope it happens again tomorrow.",
          "And if I'm even a tiny part of the reason… tell me. I'll pretend I didn't do it on purpose."] }
    ]
  },

  // Coupons she can redeem. uses = how many times (default 1). msg = the WhatsApp message to {me}.
  // {day} in stamp = the day she used it ({date} is already the date of the booking).
  // SAMPLE COUPONS: change them, add or remove.
  coupons: {
    title: "Coupons 🎫",
    hint: "Valid forever. No fine print. Well, a little fine print.",
    redeem: "Use it",
    confirm: "Tap again to use it",
    used: "Used",
    left: "{n} left",
    stamp: "USED · {day}",
    tell: "Tell {me} on WhatsApp 💬",
    doneCloud: "Done! {me} can see you used it. 💗",
    doneLocal: "Done! Send it to {me} so he knows. 💗",
    list: [
      { id: "coffee", emo: "☕", t: "One coffee date", s: "My treat. You pick the place.", msg: "I'm using my coupon: one coffee date, your treat ☕" },
      { id: "movie", emo: "🎬", t: "You pick the movie", s: "Zero complaints from me. Even if it's a sad one.", msg: "Coupon time 🎬 I'm picking the movie, no complaints!" },
      { id: "food", emo: "🍜", t: "Street food run", s: "I pay. You just point at things.", msg: "I'm using my street food coupon 🍜 you pay, I point!" },
      { id: "hug", emo: "🤗", t: "One long hug", s: "Redeemable anytime. Can be used 3 times.", uses: 3, msg: "I'm redeeming a hug coupon 🤗" },
      { id: "call", emo: "📞", t: "A late-night call", s: "As long as you want. I won't fall asleep first.", uses: 2, msg: "Late-night call coupon 📞 tonight?" },
      { id: "song", emo: "🎵", t: "A song cover of your choice", s: "Any song. I'll record it just for you.", msg: "I'm using my song coupon 🎵 the song is: " },
      { id: "win", emo: "🏆", t: "Win one argument", s: "No questions asked. You're right, I'm wrong.", msg: "I'm using my win-an-argument coupon 🏆 I'm right!" },
      { id: "photo", emo: "📸", t: "Personal photographer", s: "For a day. I'll take 100 photos until one is perfect.", msg: "Photographer coupon 📸 get ready!" }
    ]
  },

  // "Write to {me}": her notes. With the db they are saved here and only he can read them;
  // without it, Send opens WhatsApp with the note ready.
  write: {
    title: "Write to {me} 📝",
    hint: "Anything at all: a reply to a letter, a song you want covered, a random thought at 2 a.m.",
    placeholder: "Dear {me}…",
    send: "Send 💌",
    sendWa: "Send on WhatsApp 💬",
    orWa: "or send it on WhatsApp 💬",
    cloud: "Saved right here. Only {me} can read it.",
    local: "This opens WhatsApp with your note ready to send. A copy stays here for you.",
    sent: "Sent! {me} will read it soon. 💗",
    sentWa: "Opening WhatsApp… your note is saved below too.",
    empty: "Write something first. Even a 💗 counts.",
    mine: "Your notes",
    none: "Nothing yet. He's waiting. 👀"
  },

  // 📬 Inbox: only {me} sees this tile (the artifact's owner, on claude.ai). It shows what she left:
  // visits, notes, coupons used and letters opened. Also opens with #inbox at the end of the link.
  inbox: {
    tile: { id: "inbox", emo: "📬", t: "Inbox", s: "Only you can see this" },
    title: "Inbox 📬",
    hint: "What she left here. Only you can see this screen.",
    loading: "Loading… 💗",
    empty: "Nothing yet. When she visits, writes or uses a coupon, it shows up here.",
    offline: "The inbox only works on claude.ai, where her data is saved.",
    you: "You (testing)",
    someone: "Her"
  },
  // The 🎵 Covers screen (js/steps/covers.js). Files in media/covers/ (copies of the Video/ folder).
  // length = shown before the file loads. Listed in play order (song-2 is part 1 of "12:51", so it goes first).
  // Piano cover #4: song name not known yet.
  covers: {
    title: "Covers 🎵",
    hint: "Songs and piano, just for you. The background music takes a break while one plays.",
    songsTitle: "Song covers 🎤",
    songsHint: "Press play. Headphones recommended. 🎧",
    pianoTitle: "Piano covers 🎹",
    pianoHint: "Every white key is one cover. Press one to start the recital. 🎹",
    stageIdle: "The stage is ready. Pick a key.",
    nowPlaying: "Now playing: {title}",
    recitalDone: "That's the whole recital. Encore? Press any key. 👏",
    big: "Watch it big ⛶",
    songs: [
      { src: "media/covers/song-2.mp4", title: "12:51 (Part 1)", length: "1:01" },
      { src: "media/covers/song-1.mp4", title: "12:51 (Part 2)", length: "0:43" },
      { src: "media/covers/song-3.mp4", title: "Passenger Seat", length: "1:00" },
      { src: "media/covers/song-4.mp4", title: "If I Were a Boy", length: "1:00" }
    ],
    piano: [
      { src: "media/covers/piano-1.mp4", poster: "media/covers/piano-1.webp", title: "River Flows in You · Yiruma", length: "0:41", note: "Live recital · front row 💗" },
      { src: "media/covers/piano-2.mp4", poster: "media/covers/piano-2.webp", title: "Pasilyo · SunKissed Lola", length: "0:40", note: "Live recital · front row 💗" },
      { src: "media/covers/piano-3.mp4", poster: "media/covers/piano-3.webp", title: "From The Start · Laufey", length: "0:39", note: "Live recital · front row 💗" },
      { src: "media/covers/piano-4.mp4", poster: "media/covers/piano-4.webp", title: "Piano cover #4", length: "0:35", note: "Live recital · front row 💗" }
    ]
  },
  // Under the ticket (the first time) and in the secret room
  homeButton: "Go to my place 🏠",
  roomBack: "Back home",

  ticket: {
    title: "Your ticket 🎟️",
    // The ticket image (shown as it is). If it's missing, the ticket drawn by the page is shown instead.
    // Keep her second name out of this file name: the image is published next to the page.
    image: "images/hannah/ticket/ticket.webp",
    hint: "Tap it to see it big.",
    download: "Download ticket 🎟️",
    saved: "Ticket saved! 💖",
    full: "Open the full registration (portrait & more) →"
  },

  photos: {
    title: "Photos 📷",
    hint: "Every photo from the secret room, no doors to open. Tap one to see it big and save it.",
    ticket: "The ticket",
    ticketCaption: "Ticket {ticket} 🎟️"
  },

  replay: {
    bar: "🔁 Replay · your real ticket is safe",
    done: "That was a replay. Your real yes and ticket are still safe 💗",
    home: "Back home 🏠",
    again: "Play it again 🔁"
  },

  games: {
    title: "Minigames 🎮",
    hint: "Play any of them, as often as you like. Your best scores are kept on this phone.",
    back: "← All games",
    again: "Play again 🔁",
    noBest: "Not played yet",
    // The scoreboard (games list) and each game's top 5. {me} = MY_NAME, {n} = rounds played in all
    board: {
      title: "🏆 Scoreboard",
      game: "Game", best: "Best", plays: "Played",
      total: "{n} rounds played in all. Tap a game to play it.",
      top: "Top 5",
      empty: "No scores yet. This is your chance. 😏",
      me: "{me}'s record"
    },
    // score: how one result is shown on the scoreboard ({v}); games without it have no top 5
    // best: how the best score is shown ({best})
    list: [
      { id: "heart",   emo: "💘", t: "Catch the hearts", s: "10 seconds, tap fast", best: "Best: {best} hearts", score: "{v} hearts",
        hint: "Tap as many falling hearts as you can. 🍯 honey jars are worth 5!" },
      { id: "quiz",    emo: "💞", t: "The quiz", s: "How well do you know {me}?", best: "Best: {best} of 5", score: "{v} of 5",
        hint: "Same 5 questions. Can you get them all?" },
      { id: "runaway", emo: "🙅", t: "Catch the No button", s: "It runs away", best: "Fastest: {best}s", score: "{v}s",
        hint: "Try to press No. It gives up after a while… how fast can you make it give up?",
        q1: "Try to press No, {her}.", q2: "Go on. I dare you. 😏",
        win: "Yes again! {Bear} knew it. 💖", gaveUp: "No gave up after {secs}s. 😤" },
      { id: "pickup",  emo: "⭐", t: "Pickup lines", s: "Rate them again", best: "Favourite: “{best}”",
        hint: "Rate them again. Your favourite one is kept." },
      { id: "booth",   emo: "📸", t: "Photo booth", s: "A new Polaroid", best: "Last Polaroid kept 📸",
        hint: "Take a new photo. It stays on this phone, never uploaded. You can save it as a Polaroid.",
        caption: "Rating: 11/10 · Approved by {bear} ✔", download: "Download Polaroid 🖼️", saved: "Polaroid saved 📸" },
      { id: "memory",  emo: "🃏", t: "Memory match", s: "Find the pairs", best: "Best: {best} moves", score: "{v} moves",
        hint: "Flip two cards at a time and find the matching photos.",
        moves: "Moves: {moves}", done: "All pairs in {moves} moves! 🎉" },
      { id: "scratch", emo: "✨", t: "Scratch to reveal", s: "A photo and a note", best: "Scratched: {best}",
        hint: "Rub the card with your finger.", cover: "Scratch me ✨", next: "Another one ✨",
        notes: [
          "Reminder: you're the prettiest applicant. Officially. 💗",
          "{me} smiled while picking this one. 🙈",
          "Fun fact: {Bear} has a crush on you too. 🐻",
          "This one made {me} forget what he was saying. 👀",
          "Certified 11/10. No filter, no notes. ✨",
          "{me} misses you. Just so you know. 🤍",
          "Proof that the camera loves you. 📸"
        ] },
      { id: "feed",    emo: "🐻", t: "Feed the bear", s: "Catch treats for {bear}", best: "Best: {best} treats", score: "{v} treats",
        hint: "Drag the bear left and right to catch the falling treats. Don't catch the 🌶️!",
        seconds: 20, start: "Start 🍯",
        low: "{Bear} is still a little hungry, but very happy you tried. 🥺", mid: "{Bear} is full and happy. 😋", high: "{Bear} is SO full. Best caretaker ever. 💖" }
    ]
  }
};

// "Start over" button (under the ticket and in the secret room). It needs a second tap to confirm,
// then clears everything saved in her browser and starts again from the envelope.
CONFIG.restart = {
  button: "Start over 🔄",
  confirm: "Tap again to clear everything 🔄",
  wait: 4000   // ms before the button goes back to normal if she doesn't tap again
};

// Tap any bear 10 times quickly and this appears
CONFIG.easterEgg = {
  taps: 10,
  // Each time she finds it, the next secret shows (then it starts over)
  secrets: [
    { title: "You found the secret! 🤫",
      text: "{me} wanted you to know: he smiles every time he thinks about you. That's it. That's the secret. 💗" },
    { title: "You found another secret! 🤫",
      text: "Secret #2: the best part of {me}'s day is the call with you. Even when it's already 11pm. 📞" },
    { title: "Secret #3 unlocked 🔓",
      text: "{me} practiced the pickup lines. Out loud. More than once. 😳" },
    { title: "Secret #4 unlocked 🔓",
      text: "{Bear} isn't really a security guard. He just wanted to meet you. 🐻" },
    { title: "That's all of them! 💗",
      text: "There are no more secrets. Just {me}, liking you a lot. (You can stop tapping the bear now, he's getting dizzy. 😵‍💫)" }
  ]
};

// "Send to {me}" button under the ticket. Set enabled: false to hide it.
// On phones it opens the share sheet with the ticket image (WhatsApp, Messenger, …).
// Elsewhere it opens WhatsApp with a message. whatsapp = your number with country code
// (e.g. "63912…") to send it straight to you, or "" to let her pick the chat.
CONFIG.share = {
  enabled: false,
  whatsapp: "",
  button: "Send it to {me} 💬",
  text: "It's a date! 💖 Ticket {ticket}: {activity} on {date}. — {her}",
  done: "Sent! {me} is probably screaming right now 📱",
  fallback: "Opening WhatsApp… (download the ticket above to send the picture too)"
};

// TESTING ONLY: true = show the portrait right under the first card so it's easy to check.
// Set back to false before sending the link to her.
const PREVIEW_PORTRAIT = false;
