/* =========================================================
   CONFIG: "The Booking" layout, demo content for Date With Me, Please!
   Neutral wording: works for anyone asking anyone.
   (Phase 2 will fill this object from the creator form instead.)
   ========================================================= */
const CONFIG = {
  // The guest types their first name in Section A; this is only used if they leave it blank somehow
  HER_NAME: "Cutie",
  // The secret word for the welcome checkpoint (not case sensitive). In the demo it's shown on the gate.
  SECOND_NAME: "Demo",
  MY_NAME: "Alex",
  // Demo mode: shows the "Exit demo" button (custom links turn it off)
  demo: true,
  // Shown on the gate so demo visitors know what to type ("" to hide it)
  DEMO_HINT: "Demo mode: the secret word is “Demo” 🤫",
  // The big question, typed after "So, {first name}…"
  finalQuestion: "will you go on this date with me? 💌",
  // Pace of the whole page: 1 = normal, 1.5 = slower, 0.7 = faster. Also ?speed=0.2 in the link.
  speed: 1,

  // Welcome checkpoint lines. {me} = MY_NAME, {name} = SECOND_NAME, {letter} = its first letter
  gate: {
    hello: "Halt! ✋ Who goes there?",
    empty: "Word first, please. I can't check an empty box. 🐻",
    thinking: "Wait a minute… I need to check this one. 🤔",
    log: ["Checking the guest list", "Comparing with {me}'s heart", "Running cuteness scan"],
    drumroll: "Drumroll… 🥁",
    wrong: [
      "You're not the one I'm looking for 😤",
      "ACCESS DENIED. The bear is not impressed. 😠",
      "Hmm… suspicious. Try again, mystery guest. 🕵️"
    ],
    hint: "Okay, okay, here's a hint: it starts with “{letter}”… 🤫",
    close: "Sooo close… check the spelling 👀",
    sure1: "{name}? …Are you sure? 🤨",
    sniff: "*sniff sniff* 👃",
    sure2: "Hmm… REALLY sure? 🧐 Because the real one is very cute. Impostors get sent home. 🐻",
    retry: "Take your time. I'm patient. Mostly. 🕶️",
    lastScan: "Fine… one last scan…",
    shocked: "…!!! 😳",
    welcome: "IT'S REALLY YOU! Hi, my favorite person 💖 {me} has been waiting for you."
  },

  // Photo booth
  booth: {
    caption: "Applicant photo · Rating: 11/10 · Approved by {bear} ✔",
    taken: "Gorgeous. {Bear} needs a minute. 😍",
    shy: "{Bear} covered its eyes. No photo, no problem. 🙈 (You can still add one.)"
  },

  // "How well do you know {me}?" — answer = index of the right option or "any".
  quiz: [
    {
      q: "What does {me} do when they're nervous?",
      options: ["Stays calm 😎", "Talks too much 🗣️", "Builds a whole website 💻"],
      answer: 2,
      yes: "Correct. You're looking at it. 💻",
      no: "They built a whole website. You're looking at it. 💻"
    },
    {
      q: "What's {me}'s favorite part of the day?",
      options: ["Breakfast 🥞", "Talking to you 💬", "Bedtime 😴"],
      answer: 1,
      yes: "Talking to you. Obviously. 💬",
      no: "It's talking to you! Breakfast is a close second, though. 💬"
    },
    {
      q: "What would {me} play on repeat all day?",
      options: ["Rain sounds 🌧️", "Your laugh 😄", "Their own jokes 🤡"],
      answer: 1,
      yes: "Your laugh. 🎶 Best sound there is.",
      no: "It's your laugh! 😄 Best sound there is."
    },
    {
      q: "Why does {me} think you're so special?",
      options: ["You're kind 💗", "You're funny 😂", "Both. Obviously. ✨"],
      answer: 2,
      miss: "ALMOST 💗",
      yes: "Kind AND funny. That's rare. 💗",
      no: "Not wrong… but it's both. Kind AND funny. That's rare. 💗"
    },
    {
      q: "Fill in the blank: {me} is ___ lucky to know you.",
      options: ["A little 🤏", "Very 🙌", "Ridiculously 🍀"],
      answer: "any",
      yes: "Trick question: all correct. {me} is all of them. 🍀"
    }
  ],
  quizResult: {
    percent: 300,
    text: "The system is shocked. {me} is not surprised. 💞",
    score: "You got {score} of {total} right. The rest will be explained on the date."
  },

  // Sliders. Each stop has its own reply from {me}. Every slider is also shown on the ticket.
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
        "Karaoke mode?! Yes please. 🎤"
      ]
    }
  ],

  // Catch-the-hearts mini-game. {score} = hearts caught
  game: {
    seconds: 10,
    hearts: ["❤️", "💖", "💗", "💕", "💘"],
    honey: "🍯", honeyChance: 0.12, honeyPoints: 5,
    intro: "Tap the hearts as they fall. 🍯 honey jars are worth 5!",
    badge: "💘 Official Heart Catcher",
    lowScore: 8,
    lowWin: "Only {score}? Doesn't matter. You caught the one that counts: {me}'s. 💘",
    highWin: "{score} hearts! Okay, show-off. You caught {me}'s heart a long time ago anyway. 💘",
    myBest: 40,
    record: "🏆 {me}'s highest score: {best}. Can you beat it?",
    beatRecord: "🏆 NEW RECORD! You beat {me}'s {best}. They're never living this down. 😱",
    tieRecord: "🏆 You tied {me}'s record of {best}. A perfect match, obviously. 💞",
    underRecord: "🏆 {me}'s record is still {best}… for now. 😏"
  },

  activities: [
    { id: "coffee",  emo: "☕", t: "Coffee",          s: "Cozy & classic",       note: "Excellent choice. I will pretend to know about coffee." },
    { id: "icecream",emo: "🍦", t: "Ice cream",       s: "Two scoops included",
      // One message per tap, in order (it keeps cycling)
      blocked: [
        "Sorry, ice cream is sold out today. 🍦🚫 Please choose another package.",
        "Still sold out. The freezer and I had a meeting. It said no.",
        "Tapping it harder won't help. 😌 The freezer is very stubborn.",
        "Error 418: ice cream temporarily out of stock. The coffee is warm and ready ☕",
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
    "Photos are allowed. Unflattering photos must be deleted immediately upon request.",
    "Holding hands is optional and subject to the applicant's approval at any time.",
    "Phones are allowed, but the person across the table is way more interesting than your feed. (Food pictures are exempt.)",
    "The requester promises to make sure the applicant gets home safe and sound.",
    "At the applicant's discretion, this Temporary Date™ may be upgraded to a permanent one.",
    "The applicant reserves the right to smile, laugh, and enjoy the date without any expectations or obligations."
  ]
};

// Secret room. {me} = MY_NAME, {name} = SECOND_NAME, {her} = the guest's first name,
// {activity} / {date} / {time} = what they picked in the booking.
CONFIG.room = {
  title: "Welcome to the secret room 🔐",
  intro: "Only ticket holders get in here, {her}. {Bear} checked. Twice.",
  notice: {
    title: "Official notice 📜",
    lines: [
      "This webpage was made just for you, {her}. Nobody else has the key. 🔐",
      "It stays up as long as the Temporary Date™ Agreement does.",
      "Extension options: it can be extended if we keep dating… or extended to forever. ♾️"
    ],
    status: "Status: Active ✔ · Expires: end of contract · Extension: up to us 💗",
    stamp: "MADE FOR YOU"
  },
  dateTitle: "About our date",
  dateNote: "{activity} on {date}, {time}. I'll be there early (and slightly overdressed, as promised in the terms). You don't need to plan anything. Just bring yourself, that's the whole point. 💗",
  meTitle: "A little about me",
  meNote: "Hi, it's {me}. I'm the nervous one who built a whole booking system just to ask you out. 🙈 I like bad jokes, good food and, apparently, you. Ask me anything on the date.",
  sign: "— {me}",
  back: "Back to registration",

  letterTitle: "A letter for you",
  letterHint: "Sealed. Tap the heart to open.",
  letter: [
    "Dear {her},",
    "If you're reading this, you said yes. I'm probably still smiling about it somewhere.",
    "I made this whole silly booking system because asking you normally felt too small for how much I wanted to ask. Thank you for clicking through every step, even the bear's interrogation.",
    "I can't wait to see you. Bring your appetite and your laugh.",
    "Yours (temporarily, for now),"
  ],
  letterSign: "{me} 💌",

  oneAtATime: "One at a time 😌 Finish reading the one that's open first.",

  lastDoor: {
    title: "The last door",
    sign: "Open this one last",
    hint: "I saved the most honest one for the end.",
    knock: ["Knock knock. 🚪", "Who's there?", "Real.", "Real who?", "Real-ly me. And everything I've ever told you was real. 🤍"],
    message: [
      "Hey {her} 💗",
      "There's one thing I want you to be sure of.",
      "Every compliment in this page is real. Every single word.",
      "And when I laugh with you, that's real too. You just make me laugh like that. 🤍"
    ],
    messageSign: "— {me}"
  },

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

  door: {
    title: "One more door",
    sign: "You don't need to open this one",
    hint: "This room is something else.",
    knock: ["Knock knock. 🚪", "Who's there?", "{me}.", "{me} who?", "{me}, who thinks about you way too much. 💗"],
    message: [
      "Hey {her} 💗",
      "I don't want to rush anything. I want to go at a pace that feels right for you.",
      "But I didn't want to stay quiet about how I feel either.",
      "So here it is: I like you, and I'm really glad you clicked through all of this. 🤍"
    ],
    messageSign: "— {me}"
  },

  countdownTitle: "Countdown to our date",
  countdownToday: "It's today!! 💖 See you soon.",
  countdownPast: "Our first date already happened. Thank you for saying yes 💗",
  calendarBtn: "Add to calendar 📅",
  calendarTitle: "Temporary Date™ with {me} 💖",
  calendarHours: 3,

  reasonsTitle: "Reasons I like you",
  reasonsHint: "Tap a card to flip it",
  reasons: [
    { front: "😄", back: "Your laugh. It's my favorite sound." },
    { front: "💗", back: "You're kind, even when nobody's watching." },
    { front: "🤍", back: "You make people feel safe around you." },
    { front: "📞", back: "Every \"quick chat\" with you turns into hours, and I never want it to end." },
    { front: "✨", back: "You're just you. That's more than enough." }
  ],
  photos: [],
  // Demo only: the "cutest applicant" photo at the start of the carousel, shown instead of the
  // visitor's photo booth selfie. Pages made with the creator turn this off (custom-config.js).
  applicantPhoto: "assets/photos/model-01.webp"
};

// Photo sections in the secret room. Demo photos: assets/photos/ (test model, swap before going public).
CONFIG.room.gallery = (() => {
  const p = n => `assets/photos/model-${String(n).padStart(2, "0")}.webp`;
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => p(a + i));
  const wall = range(1, 9), outfits = range(10, 12), instant = range(13, 16), scratch = p(17);
  return {
    wall: {
      title: "Exhibit wall",
      hint: "Evidence that you're the cutest applicant. Tap any photo to inspect it.",
      photos: wall.map((src, i) => ({ src, caption: `Exhibit ${"ABCDEFGHI"[i]}` }))
    },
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
    outfits: {
      title: "Outfit check",
      hint: "Tap the cards to spread them out.",
      hintOpen: "Security has been alerted. Tap a card to look closer.",
      photos: [
        { src: outfits[0], stamp: "10/10 OUTFIT", caption: "Outfit check: passed with honors" },
        { src: outfits[1], stamp: "DRESS CODE: EXCEEDED", caption: "The dress code was not ready for this" },
        { src: outfits[2], stamp: "TOO GOOD ⚠️", caption: "Security alert: too good-looking" }
      ]
    },
    // A messy pile of Polaroids: swipe or tap the top one to toss it and see the next
    pile: {
      title: "The whole camera roll",
      hint: "Swipe or tap the top photo to toss it aside 📸",
      count: "Photo {n} of {total}",
      done: "That's all {total} photos! 📸",
      again: "Stack them again 🔄",
      zoom: "Look closer 🔍",
      photos: range(1, 17).map((src, i) => ({ src, caption: [
        "Exhibit A, again", "Still cute", "Okay, this one's my favorite", "No, wait, this one", "Golden hour", "Candid. Perfect.",
        "That smile, though", "Caught you looking", "Main character energy", "Outfit: approved", "Cozy mode", "Ready to go",
        "Shy mode: on 🙈", "Passenger princess", "Window light", "11/10", "Saving the best for last 💗"][i] }))
    },
    scratch: {
      title: "One last surprise",
      hint: "Scratch the card with your finger ✨",
      cover: "Scratch me ✨",
      photo: { src: scratch, caption: "Officially the best-looking applicant. {Bear} agrees. 💗" }
    }
  };
})();

CONFIG.intro = {
  title: "You have 1 new letter 💌",
  hint: "Tap the heart to open",
  letter: "Official business inside 🐻"
};

CONFIG.bearName = {
  hello: "Hi! I'm your guide for today. I don't have a name yet… 🥺",
  reply: "{bear}? I LOVE it. That's me now. 🥹",
  note: "Name saved. {Bear} will walk you through the booking.",
  ideas: [
    { id: "honey",  emo: "🍯", t: "Mr. Honey",       s: "Sweet & sticky",      reply: "Mr. Honey! Sweet, like the person naming me. 🍯" },
    { id: "fluffy", emo: "☁️", t: "Sir Fluffington", s: "Very distinguished",  reply: "Sir Fluffington, at your service. 🎩" },
    { id: "junior", emo: "🧸", t: "{me} Jr.",        s: "Same nervous energy", reply: "{me} Jr.?! Okay, I AM nervous a lot. 😅" },
    { id: "boba",   emo: "🧋", t: "Boba",            s: "Short & cute",        reply: "Boba! Short, round, cute. Accurate. 🧋" }
  ]
};
// Tile titles aren't run through fill(), so put the requester's name in here
CONFIG.bearName.ideas.forEach(i => { i.t = i.t.replace("{me}", CONFIG.MY_NAME); });

CONFIG.pickup = {
  lines: [
    { line: "Are you a phone call? Because I could listen to you for hours. 📞",
      low: "Okay, shorter calls then. 😅 ({me} does not agree.)", mid: "A 3? {me} will call back with a better one.", high: "{me} is already planning a 3-hour call. 📞💖" },
    { line: "Are you a bear? Because I can't bear a single day without you. 🐻",
      low: "{Bear} is offended on behalf of all bears. 😤", mid: "{Bear} says it was un-bear-ably average.", high: "{Bear} approves. Bear-y approved. 🐻💖" },
    { line: "Your smile is so nice, I forgot my next pickup line.",
      low: "{me} really did forget it. That's on your smile. 😊", mid: "Fair. Still smiling back, though.", high: "{me} is still not over the smile. 😊💖" }
  ],
  goodAvg: "Average ⭐ {avg}. {me} will never stop talking about this.",
  okAvg: "Average ⭐ {avg}. {me} will keep practicing. On you.",
  badAvg: "Average ⭐ {avg}. Noted. The date will have zero pickup lines. (Probably.)"
};

CONFIG.buddy = {
  steps: ["applicant", "activity", "mood", "pickup", "schedule", "terms"],
  enter: {
    applicant: ["happy", "Psst, it's me, {bear}. I'll be down here. 👋"],
    activity:  ["think", "Ooh, I love this part. Choose wisely."],
    mood:      ["happy", "Be honest. {me} is taking notes."],
    pickup:    ["nervous", "{me} practiced these in the mirror. Be gentle. 😬"],
    schedule:  ["happy", "Any day works. {me}'s calendar is suspiciously empty."],
    terms:     ["suspicious", "Read the fine print. I wrote some of it. 🧐"]
  },
  activity: {
    coffee:   ["happy", "Coffee! Cozy. I'll take a cookie. ☕"],
    icecream: ["sad", "Sold out. The freezer won this round. 🍦"],
    sunset:   ["happy", "Golden hour! So romantic I might cry. 🥹"],
    food:     ["happy", "Street food?! I'm drooling. 🤤"],
    movie:    ["happy", "Movie night! I'm guarding the popcorn. 🍿"],
    surprise: ["shocked", "A SURPRISE?! {me} doesn't even have a plan yet!! 😱"]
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

CONFIG.restart = {
  button: "Start over 🔄",
  confirm: "Tap again to clear everything 🔄",
  wait: 4000
};

CONFIG.easterEgg = {
  taps: 10,
  secrets: [
    { title: "You found the secret! 🤫",
      text: "{me} wanted you to know: they smile every time they think about you. That's it. That's the secret. 💗" },
    { title: "Secret #2 unlocked 🔓",
      text: "{me} practiced the pickup lines. Out loud. More than once. 😳" },
    { title: "Secret #3 unlocked 🔓",
      text: "{Bear} isn't really a security guard. {Bear} just wanted to meet you. 🐻" },
    { title: "That's all of them! 💗",
      text: "There are no more secrets. Just {me}, liking you a lot. (You can stop tapping the bear now, it's getting dizzy. 😵‍💫)" }
  ]
};

CONFIG.share = {
  enabled: false,
  whatsapp: "",
  button: "Send it to {me} 💬",
  text: "It's a date! 💖 Ticket {ticket}: {activity} on {date}. — {her}",
  done: "Sent! {me} is probably screaming right now 📱",
  fallback: "Opening WhatsApp… (download the ticket above to send the picture too)"
};

const PREVIEW_PORTRAIT = false;
