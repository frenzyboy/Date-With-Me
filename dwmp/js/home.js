/* =========================================================
   Date With Me, Please! · home page
   The waving bear in the hero (tap it to change its mood).
   Uses Mascot from layouts/booking/js/core/mascot.js.
   ========================================================= */
(() => {
  const $ = s => document.querySelector(s);
  const bear = new Mascot($("#heroBear"), "nervous");
  const bubble = $("#heroBubble");

  // Tap the bear: it cycles through a few moods with a line each
  const lines = [
    ["happy", "Psst… want to ask someone out? 👀"],
    ["nervous", "I get nervous too. That's why I'm here. 😬"],
    ["think", "A booking form… for a date… genius. 🤔"],
    ["shocked", "They said YES?! 😳"],
    ["happy", "Go on, try the demo. I'll be the bouncer. 🕶️"]
  ];
  let i = 0;
  const show = () => {
    const [mood, text] = lines[i % lines.length];
    bear.set(mood);
    bubble.textContent = text;
    i++;
  };
  setTimeout(show, 900);
  $("#heroBear").addEventListener("click", show);
})();
