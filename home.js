(function () {
  const { $, el, sleep, pick } = LM;
  const A = LM.audio;

  const now = new Date();
  const month = now.getMonth(), day = now.getDate();
  const qs = new URLSearchParams(location.search);
  const variant = qs.get("v") || (month === 11 ? "xmas" : month === 0 && day <= 15 ? "newyear" : "normal");

  const mimiEl = $("#mimi");
  const lineEl = $("#line");
  const optsEl = $("#opts");
  mimiEl.innerHTML = LM.mimi(variant);

  let typing = null, talkCount = 0, triggered = false;

  setInterval(() => {
    if (mimiEl.classList.contains("cursed")) return;
    mimiEl.classList.add("blink");
    setTimeout(() => mimiEl.classList.remove("blink"), 140);
  }, 3300);

  function type(text) {
    return new Promise((res) => {
      clearInterval(typing);
      lineEl.textContent = "";
      let i = 0;
      typing = setInterval(() => {
        lineEl.textContent = text.slice(0, ++i);
        if (i % 3 === 0) A.tone(1200 + Math.random() * 300, 0.03, "triangle", 0.03);
        if (i >= text.length) { clearInterval(typing); res(); }
      }, 35);
    });
  }

  function opts(list) {
    optsEl.innerHTML = "";
    list.forEach(([t, fn]) => {
      const b = el("button", "", t);
      b.onclick = () => { A.init(); A.blip(); fn(); };
      optsEl.appendChild(b);
    });
  }

  async function glitchBlip() {
    document.body.classList.add("glitch");
    mimiEl.classList.add("cursed");
    A.noise(0.25, 0.3, 3000);
    await sleep(220);
    document.body.classList.remove("glitch");
    mimiEl.classList.remove("cursed");
  }

  const greet =
    variant === "xmas" ? "喵～聖誕快樂！咪咪今天穿上聖誕服了喔！" :
    variant === "newyear" ? "新年快樂喵！要不要和咪咪一起抽籤？" :
    variant === "gen1" ? "……咪咪？這個版本的咪咪……不是已經被丟掉了嗎？" :
    "喵～歡迎來到 lomando！";

  async function root(first) {
    await type(first ? `${greet}我是咪咪，今年 10016 歲喵！` : pick(["還想知道什麼喵？", "嘿嘿，Visitor 還在呢♪", "咪咪最喜歡聊天了喵！"]));
    opts([
      ["咪咪是誰？", who],
      ["奇妙島是什麼？", island],
      ["陪咪咪聊天", chat],
      ["我想去奇妙島！", go],
    ]);
  }

  async function who() {
    optsEl.innerHTML = "";
    await type("咪咪是奇妙島的吉祥物喵！最喜歡收集夢幻的東西了——星星糖、玻璃珠、彩虹色的羽毛……");
    await sleep(500);
    if (Math.random() < 0.4) {
      await glitchBlip();
      await type("……還有 Visitor 的眼睛。");
      await sleep(900);
    }
    root();
  }

  async function island() {
    optsEl.innerHTML = "";
    await type("奇妙島是一座粉紅色的夢之樂園喵！2009 年 8 月 14 日開幕，有旋轉木馬、鏡之屋，還有魔術表演！");
    await sleep(600);
    await glitchBlip();
    await type("現在也……還開著喵。一直、一直、一直都開著。");
    await sleep(700);
    root();
  }

  const chats = [
    "Nyami 和 Yomi 是咪咪最好的朋友喵！下次介紹給你認識～",
    "咪咪的手套是肉球造型的！軟軟的喔，要摸摸看嗎？",
    "你知道嗎？奇妙島的經理先生很溫柔喔。他現在……在哪裡呢？",
  ];

  async function chat() {
    optsEl.innerHTML = "";
    talkCount++;
    if (talkCount >= 4) return trigger("你一直待在這裡呢……那就——永遠待著吧♡");
    await type(chats[(talkCount - 1) % chats.length]);
    await sleep(300);
    opts([
      ["嗯嗯！", () => (talkCount >= 3 ? trigger("Visitor 真好……那就一起走吧。去奇妙島。") : root())],
      ["沒興趣", async () => {
        optsEl.innerHTML = "";
        mimiEl.classList.add("cursed");
        A.tone(60, 0.6, "sawtooth", 0.3);
        await type("……是嗎。");
        await sleep(800);
        mimiEl.classList.remove("cursed");
        root();
      }],
    ]);
  }

  function go() {
    trigger("真的嗎！太好了喵！那就……一起去吧。永遠、永遠都不要回來喔♡");
  }

  mimiEl.onclick = () => {
    A.init();
    if (triggered) return;
    A.chime();
    optsEl.innerHTML = "";
    type("喵？要和咪咪一起去奇妙島嗎？").then(() =>
      opts([["一起去！", go], ["再想想", () => root()]])
    );
  };

  $("#aboutLink").onclick = (e) => {
    e.preventDefault();
    A.init();
    optsEl.innerHTML = "";
    type("奇妙島是經理 Yukihito 先生建造的室內主題樂園喵。他說這裡是「夢想之地」……他寫了很多日記喔。").then(() => root());
  };

  async function trigger(msg) {
    if (triggered) return;
    triggered = true;
    optsEl.innerHTML = "";
    await type(msg);
    await sleep(500);
    mimiEl.classList.add("cursed");
    document.body.classList.add("glitch");
    A.drone(true);
    lineEl.classList.add("bloody");
    const base = "一起玩吧";
    const junk = "死呪縺ァ繧ゅ≧鬼■□▓░";
    for (let i = 0; i < 16; i++) {
      let t = base.repeat(1 + (i >> 2));
      if (i > 6) t = t.split("").map((c) => (Math.random() < 0.3 ? pick(junk.split("")) : c)).join("");
      lineEl.textContent = t;
      A.noise(0.1, 0.3, 1000 + Math.random() * 3000);
      await sleep(110);
    }
    A.scream();
    $("#blackout").classList.add("on");
    await sleep(1800);
    document.body.classList.remove("glitch");
    A.drone(false);
    $("#bo-text").textContent = "Visitor が ログイン しました";
    A.heart();
    await sleep(2200);
    location.href = "game.html";
  }

  // 訪客計數器偶爾會壞掉
  const vis = $("#visits");
  setInterval(() => {
    if (Math.random() < 0.15) {
      vis.textContent = "0000000";
      setTimeout(() => (vis.textContent = "0010016"), 150);
    }
  }, 2000);

  root(true);
})();
