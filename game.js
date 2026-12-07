(function () {
  const { $, el, sleep, pick, shuffle } = LM;
  const A = LM.audio;
  const face = (k) => LM.face(LM.F[k]);

  const stageEl = $("#stage");
  const textEl = $("#text");
  const choicesEl = $("#choices");
  const boxEl = $("#textbox");
  const timerEl = $("#timer");
  const timerBar = $("#timer > div");

  const S = { hp: 3, gun: false, stage: 0, loc: "" };

  /* ================= 基本 UI ================= */
  function hud() {
    const hp = Math.max(0, S.hp);
    $("#hp").innerHTML = "♥".repeat(hp) + `<span class="lost">${"♥".repeat(Math.max(0, 3 - hp))}</span>`;
    $("#gun").textContent = S.gun ? "【手槍】" : "【空手】";
    $("#loc").textContent = S.loc;
  }

  const DECOR = {
    gate: `<div class="sign">♥ FANCY ISLAND ♥</div><div class="gatebars"></div><div class="poster">FANCY ISLAND<br><b>GRAND OPEN</b><br>2009 . 8 . 14<br><small>夢の島へようこそ</small></div>`,
    corridor: `<div class="lamp" style="left:15%"></div><div class="lamp" style="left:65%;animation-delay:.7s"></div><div class="floorline"></div>`,
    locker: `<div class="lockers">${'<div class="lk"></div>'.repeat(6)}</div><div class="tv"></div><div class="notice">【告示】<br>奇妙島將自<br>2009 年 9 月 1 日起<br>永久停止營業。<br>── 管理部</div>`,
    mirror: `<div class="mirrors">${'<div class="mr"></div>'.repeat(5)}</div>`,
    staff: `<div class="chandelier"></div>`,
    stage: `<div class="curtain l"></div><div class="curtain r"></div><div class="sign small">MOGURATAKI STAGE</div>`,
    theater: `<div class="curtain l"></div><div class="curtain r"></div>`,
    garden: `<div class="plants"></div>`,
    kitchen: `<div class="fridge"></div>`,
    plaza: `<div class="sign small">CENTRAL PLAZA</div><div class="floorline"></div>`,
    school: `<div class="blackboard">逃げられない 逃げられない<br>　　　　　逃げられない</div>`,
    cafe: ``,
    boss: `<div class="carousel"></div>`,
    boss2: `<div class="spot"></div>`,
    office: `<div class="desk"></div>`,
    dawn: ``,
    black: ``,
  };

  function scene(name, loc) {
    stageEl.className = "stage scene-" + name;
    stageEl.innerHTML = DECOR[name] || "";
    stageEl.onclick = null;
    S.loc = loc || S.loc;
    hud();
  }

  function figure(html, cls = "") {
    const f = el("div", "figure " + cls, html);
    stageEl.appendChild(f);
    return f;
  }

  function say(text, choices) {
    return new Promise((res) => {
      choicesEl.innerHTML = "";
      textEl.textContent = "";
      let i = 0, typed = false;
      const iv = setInterval(() => {
        i++;
        textEl.textContent = text.slice(0, i);
        if (i % 3 === 0) A.blip();
        if (i >= text.length) finish();
      }, 26);
      function finish() {
        if (typed) return;
        typed = true;
        clearInterval(iv);
        textEl.textContent = text;
        boxEl.onclick = null;
        if (choices === null) return res();
        const real = choices && choices.length;
        const list = real ? choices : ["▼ 繼續"];
        list.forEach((t, idx) => {
          const b = el("button", "choice" + (real ? "" : " next"), t);
          b.onclick = (e) => { e.stopPropagation(); A.blip(); choicesEl.innerHTML = ""; boxEl.onclick = null; res(idx); };
          choicesEl.appendChild(b);
        });
        if (!real) boxEl.onclick = () => { boxEl.onclick = null; choicesEl.innerHTML = ""; res(0); };
      }
      boxEl.onclick = finish;
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "Enter") {
      const d = choicesEl.querySelector(".dodge:not(:disabled)") || choicesEl.querySelector(".next");
      if (d) { e.preventDefault(); d.click(); }
    }
  });

  function timer(ms, onEnd) {
    timerEl.classList.add("on");
    const t0 = performance.now();
    let stopped = false;
    function frame(now) {
      if (stopped) return;
      const p = Math.min(1, (now - t0) / ms);
      timerBar.style.width = 100 - p * 100 + "%";
      if (p >= 1) { stop(); onEnd(); } else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    function stop() { stopped = true; timerEl.classList.remove("on"); }
    return { stop, progress: () => Math.min(1, (performance.now() - t0) / ms) };
  }

  function timedChoice(opts, ms) {
    return new Promise((res) => {
      choicesEl.innerHTML = "";
      let done = false;
      const tm = timer(ms, () => fin(-1));
      opts.forEach((t, i) => {
        const b = el("button", "choice", t);
        b.onclick = (e) => { e.stopPropagation(); fin(i); };
        choicesEl.appendChild(b);
      });
      function fin(i) {
        if (done) return;
        done = true;
        tm.stop();
        choicesEl.innerHTML = "";
        res(i);
      }
    });
  }

  function keypad(len = 4) {
    return new Promise((res) => {
      choicesEl.innerHTML = "";
      const box = el("div", "keypad");
      const disp = el("div", "kdisp", "_".repeat(len));
      box.appendChild(disp);
      let v = "";
      const upd = () => (disp.textContent = (v + "_".repeat(len)).slice(0, len));
      "1234567890".split("").forEach((d) => {
        const b = el("button", "kbtn", d);
        b.onclick = (e) => {
          e.stopPropagation();
          A.blip();
          if (v.length >= len) return;
          v += d;
          upd();
          if (v.length === len) setTimeout(() => { choicesEl.innerHTML = ""; res(v); }, 250);
        };
        box.appendChild(b);
      });
      const c = el("button", "kbtn", "C");
      c.onclick = (e) => { e.stopPropagation(); v = ""; upd(); };
      box.appendChild(c);
      choicesEl.appendChild(box);
    });
  }

  /* ================= 特效 ================= */
  function muzzle() {
    const f = $("#flash");
    f.classList.remove("on"); void f.offsetWidth; f.classList.add("on");
  }
  function redFlash() {
    const r = $("#red");
    r.classList.remove("on"); void r.offsetWidth; r.classList.add("on");
  }
  function floatText(target, txt) {
    const t = el("div", "float", txt);
    t.style.left = target.offsetLeft + target.offsetWidth / 2 - 20 + "px";
    t.style.top = target.offsetTop + "px";
    stageEl.appendChild(t);
    setTimeout(() => t.remove(), 800);
  }
  async function scare(html, ms = 900) {
    const o = $("#scare");
    o.innerHTML = `<div>${html}</div>`;
    o.classList.add("on");
    A.scream();
    document.body.classList.add("shake");
    await sleep(ms);
    o.classList.remove("on");
    document.body.classList.remove("shake");
    o.innerHTML = "";
  }
  async function damage(n, html) {
    S.hp -= n;
    hud();
    if (html) await scare(html, 700);
    redFlash();
    A.heart();
    if (S.hp <= 0) throw { dead: true, face: html, msg: "你的身體再也動不了了。奇妙島又多了一位「永遠的遊客」。" };
  }
  const SCARES = ["hanged", "karasu", "nini", "shin", "tomato", "lady404", "jker", "ellis", "kageboshi"];
  async function randomScare() {
    scene("black");
    textEl.textContent = "";
    choicesEl.innerHTML = "";
    await sleep(500 + Math.random() * 900);
    await scare(face(pick(SCARES)), 650);
    await sleep(300);
  }

  /* ================= 戰鬥 ================= */
  function mon(html, size) {
    const m = el("div", "monster", html);
    m.style.width = size + "px";
    stageEl.appendChild(m);
    return m;
  }
  function place(m) {
    const W = stageEl.clientWidth, H = stageEl.clientHeight;
    const w = m.offsetWidth, h = m.offsetHeight || w * 1.2;
    m.style.left = Math.max(0, Math.random() * (W - w)) + "px";
    m.style.top = Math.max(0, Math.random() * (H - h)) + "px";
  }
  function hitFx(m) {
    m.classList.remove("hit"); void m.offsetWidth; m.classList.add("hit");
    if (S.gun) muzzle();
  }
  function blobSvg() {
    const c = pick(["#2a1a1a", "#3a2a1a", "#1a2a1a", "#2a1a2a"]);
    let s = `<svg viewBox="0 0 100 100"><path d="M50 8 Q90 10 88 52 Q92 92 50 90 Q8 94 12 52 Q8 12 50 8Z" fill="${c}"/>`;
    const n = 1 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const x = 28 + Math.random() * 44, y = 30 + Math.random() * 30;
      s += `<circle cx="${x}" cy="${y}" r="8" fill="#eee"/><circle cx="${x}" cy="${y}" r="3" fill="#a00"/>`;
    }
    return s + `<path d="M34 72 Q50 64 66 72" stroke="#000" stroke-width="3" fill="none"/></svg>`;
  }

  // 回傳剩餘血量（0 = 勝利）
  function fight(o) {
    return new Promise((res) => {
      stageEl.classList.add("aim");
      const m = mon(o.face, o.size || 150);
      let left = o.hp, over = false, hidden = false;
      const blobs = [];
      const counter = el("div", "counter");
      stageEl.appendChild(counter);
      const upd = () => (counter.textContent = (o.label || "") + " " + "▮".repeat(left));
      upd();
      const move = () => {
        place(m);
        if (o.blink) { hidden = Math.random() < 0.45; m.classList.toggle("ghost", hidden); }
      };
      move();
      const mv = setInterval(move, o.speed || 800);
      let sp = null;
      if (o.spawn) sp = setInterval(() => {
        const b = el("div", "blob", blobSvg());
        stageEl.appendChild(b);
        b.style.left = Math.random() * (stageEl.clientWidth - 80) + "px";
        b.style.top = Math.random() * (stageEl.clientHeight - 80) + "px";
        b.onclick = (e) => { e.stopPropagation(); A.hit(); b.remove(); };
        blobs.push(b);
        if (o.onSpawn) o.onSpawn();
      }, o.spawn);
      m.onclick = (e) => {
        e.stopPropagation();
        if (over || hidden) return;
        S.gun ? A.shot() : A.hit();
        hitFx(m);
        left--;
        upd();
        if (left <= 0) end(true);
      };
      stageEl.onclick = () => { if (!over && S.gun) { A.shot(); muzzle(); } };
      const tm = timer(o.time, () => end(false));
      function end(win) {
        if (over) return;
        over = true;
        clearInterval(mv);
        if (sp) clearInterval(sp);
        tm.stop();
        stageEl.onclick = null;
        stageEl.classList.remove("aim");
        m.classList.remove("ghost");
        m.classList.add(win ? "dying" : "attack");
        setTimeout(() => {
          m.remove(); counter.remove(); blobs.forEach((b) => b.remove());
          res(win ? 0 : left);
        }, 700);
      }
    });
  }

  // 多目標：全部擊倒才算勝利
  function multiFight(faces, ms) {
    return new Promise((res) => {
      stageEl.classList.add("aim");
      let alive = faces.length, over = false;
      const ms_ = faces.map((f) => {
        const m = mon(f, 100);
        place(m);
        m.onclick = (e) => {
          e.stopPropagation();
          if (over || m.dead) return;
          A.shot(); hitFx(m);
          m.dead = true;
          m.classList.add("dying");
          if (--alive === 0) end(true);
        };
        return m;
      });
      const mv = setInterval(() => ms_.forEach((m) => !m.dead && place(m)), 750);
      stageEl.onclick = () => { if (!over) { A.shot(); muzzle(); } };
      const tm = timer(ms, () => end(false));
      function end(win) {
        if (over) return;
        over = true;
        clearInterval(mv);
        tm.stop();
        stageEl.onclick = null;
        stageEl.classList.remove("aim");
        ms_.forEach((m) => !m.dead && m.classList.add("attack"));
        setTimeout(() => { ms_.forEach((m) => m.remove()); res(win); }, 700);
      }
    });
  }

  /* ================= 關卡：固定 ================= */
  async function intro() {
    scene("black", "？？？");
    A.drone(true);
    await say("……喵。");
    await say("Visitor，你終於來了呢。咪咪等你好久、好久了喵。");
    await say("這裡是「奇妙島」——咪咪最喜歡的、夢幻的地方。");
    await say("咪咪要去收集夢幻的東西了。Visitor 就……自己加油吧？");
    A.heart();
    await say("（咪咪的聲音消失了。黑暗中只剩下你的心跳聲。）");
  }

  async function gate() {
    scene("gate", "奇妙島・正門");
    await say("粉紅色的大門緊閉著。門上的彩燈一閃一閃，像是在對你眨眼。");
    await say("門旁有一台四位數的密碼鎖。旁邊貼著一張褪色的海報。");
    let tries = 0;
    while (true) {
      await say("輸入密碼：", null);
      const v = await keypad(4);
      if (v === "0814") {
        A.chime();
        await say("「喀嚓」——大門打開了。遠處傳來旋轉木馬的音樂。走音的。");
        return;
      }
      tries++;
      if (tries === 1) await say("錯誤。……頭頂上，好像有什麼東西在晃動。");
      else if (tries === 2) {
        await scare(face("hanged"));
        await say("一個吊著的女人從門框上垂了下來，盯著你，又慢慢縮了回去。");
      } else {
        await damage(1, face("hanged"));
        await say("她的頭髮纏住了你的脖子……你勉強掙脫了。（提示：海報上寫著「夢開始的日子」。）");
      }
    }
  }

  async function locker() {
    scene("locker", "員工休息室");
    await say("員工休息室。一排生鏽的置物櫃，其中一個上了密碼鎖，縫隙裡透出冰冷的金屬光澤。");
    await say("角落的舊電視忽然「啪」地自己打開了。");
    const tv = $(".tv");
    tv.innerHTML = face("boy");
    tv.classList.add("on", "dance");
    await say("畫面裡，一個臉色蒼白的少年正在跳一支……非常、非常奇怪的舞。");
    await say("他用雙手圍出一個圓「0」，扭了扭腰，比出「4」……轉一圈，又圍出「0」，再比一個「4」。");
    await say("然後他停下來，非常認真地對你點了點頭。（這就是傳說中的「文章神」嗎……？）");
    tv.classList.remove("dance");
    let tries = 0;
    while (true) {
      await say("置物櫃的密碼：", null);
      const v = await keypad(4);
      if (v === "0404") {
        tv.classList.remove("on");
        tv.innerHTML = "";
        S.gun = true;
        hud();
        A.chime();
        await say("櫃門打開了。裡面放著一把手槍，和一張紙條：「給下一位 Visitor。──經理」");
        await say("【獲得：手槍】從現在起，點擊敵人就能射擊。");
        return;
      }
      tries++;
      if (tries >= 2) {
        await damage(1, face("jker"));
        await say("隔壁的櫃子猛然彈開，一隻灰綠色的手抓了你一把！（電視裡的少年又跳了一次：0、4、0、4。）");
      } else await say("錯誤。電視裡的少年失望地搖了搖頭。");
    }
  }

  function lightsPuzzle(ms, fig) {
    return new Promise((res) => {
      const N = 3;
      let st = Array(N * N).fill(true);
      const toggle = (i) => {
        const r = Math.floor(i / N), c = i % N;
        [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([y, x]) => {
          if (y >= 0 && y < N && x >= 0 && x < N) st[y * N + x] = !st[y * N + x];
        });
      };
      do {
        st.fill(true);
        shuffle([...Array(N * N).keys()]).slice(0, 3 + Math.floor(Math.random() * 3)).forEach(toggle);
      } while (st.every(Boolean));
      const panel = el("div", "lights");
      const cells = st.map((_, i) => {
        const b = el("div", "light");
        b.onclick = () => {
          if (over) return;
          A.tone(300 + i * 40, 0.08, "square", 0.1);
          toggle(i);
          draw();
          if (st.every(Boolean)) end(true);
        };
        panel.appendChild(b);
        return b;
      });
      const draw = () => cells.forEach((c, i) => c.classList.toggle("on", st[i]));
      draw();
      stageEl.appendChild(panel);
      let over = false;
      const step = setInterval(() => {
        const p = tm.progress();
        fig.style.transform = `translateX(-50%) scale(${0.45 + p * 1.3})`;
        if (Math.random() < 0.1) A.heart();
      }, 60);
      const tm = timer(ms, () => end(false));
      function end(win) {
        if (over) return;
        over = true;
        clearInterval(step);
        tm.stop();
        setTimeout(() => { panel.remove(); res(win); }, 400);
      }
    });
  }

  async function tamoru() {
    scene("staff", "機械室");
    const f = face("tamoru");
    await say("機械室。天花板懸著一盞巨大的吊燈，牆上是一整排燈光控制面板。");
    const fig = figure(f, "approach");
    fig.style.transform = "translateX(-50%) scale(.45)";
    await say("黑暗中，一個沒有鼻子的女人一步一步走了過來。");
    if (S.gun) {
      A.shot(); muzzle();
      await say("你開了一槍——子彈直接穿過了她的身體。");
    }
    await say("「Tamoru」不怕子彈。也許可以利用這個房間的機關……（把面板上的燈全部點亮，吊燈就會落下。點一盞燈，它和上下左右的燈都會切換。）");
    while (true) {
      const ok = await lightsPuzzle(40000, fig);
      if (ok) {
        $(".chandelier").classList.add("fall");
        await sleep(330);
        A.noise(1, 0.9, 300, 0.5, "lowpass");
        document.body.classList.add("shake");
        fig.classList.add("crushed");
        await sleep(400);
        document.body.classList.remove("shake");
        await say("「轟——！」吊燈直直砸在 Tamoru 身上。她再也沒有站起來。");
        return;
      }
      await damage(1, f);
      fig.style.transform = "translateX(-50%) scale(.45)";
      await say("她的臉貼到了你眼前——本該是鼻子的地方，只有一個黑洞。你把她推開，面板重置了。");
    }
  }

  function whack(ms, need) {
    return new Promise((res) => {
      const grid = el("div", "holes");
      const score = el("div", "score");
      const holes = [];
      for (let i = 0; i < 9; i++) {
        const h = el("div", "hole");
        const p = el("div", "pop");
        h.appendChild(p);
        grid.appendChild(h);
        holes.push(p);
      }
      stageEl.appendChild(grid);
      stageEl.appendChild(score);
      let n = 0, over = false;
      const upd = () => (score.textContent = `擊倒：${n} / ${need}`);
      upd();
      const doll = face("ichimatsuko"), mimi = face("mimiHead");
      function popOne() {
        if (over) return;
        const free = holes.filter((p) => !p.classList.contains("up"));
        if (free.length) {
          const p = pick(free);
          const isMimi = Math.random() < 0.15;
          p.innerHTML = isMimi ? mimi : doll;
          p.classList.remove("whacked");
          p.classList.add("up");
          p.onclick = () => {
            if (over || !p.classList.contains("up") || p.classList.contains("whacked")) return;
            p.classList.add("whacked");
            if (isMimi) {
              A.tone(900, 0.2, "triangle", 0.2, 500);
              n = Math.max(0, n - 2);
              score.textContent = "咪咪：「好痛喵！」 −2";
              setTimeout(upd, 700);
            } else {
              A.hit();
              n++;
              upd();
              if (n >= need) end(true);
            }
            setTimeout(() => p.classList.remove("up"), 150);
          };
          setTimeout(() => p.classList.remove("up"), 700 + Math.random() * 400);
        }
        setTimeout(popOne, 380 + Math.random() * 380);
      }
      popOne();
      const tm = timer(ms, () => end(false));
      function end(win) {
        if (over) return;
        over = true;
        tm.stop();
        setTimeout(() => { grid.remove(); score.remove(); res(win); }, 500);
      }
    });
  }

  async function mogura() {
    scene("stage", "Mogurataki 舞台");
    await say("一座小小的打地鼠舞台。洞裡傳來咯咯咯的笑聲……");
    await say("穿紅色和服的小人偶「Ichimatsuko」一個接一個探出頭來！20 秒內打倒 12 隻！（不要打到咪咪）");
    while (true) {
      const ok = await whack(20000, 12);
      if (ok) {
        await say("最後一隻人偶的頭滾到舞台邊緣，對你眨了眨眼。舞台的燈熄滅了。");
        return;
      }
      await damage(1, face("ichimatsuko"));
      await say("人偶們一起從洞裡爬出來，咬住了你的腳踝。……再來一次。");
    }
  }

  function dollFight() {
    return new Promise((res) => {
      choicesEl.innerHTML = "";
      const dodge = el("button", "choice dodge", "閃避！（空白鍵）");
      dodge.disabled = true;
      choicesEl.appendChild(dodge);
      stageEl.classList.add("aim");
      const d = mon(face("ichimatsu"), 130);
      const m = mon(face("mk2"), 110);
      const counter = el("div", "counter");
      stageEl.appendChild(counter);
      let hp = 5, state = "ground", over = false, jt;
      const upd = () => (counter.textContent = "市松人偶 " + "▮".repeat(hp));
      upd();
      place(d); place(m);
      const mv = setInterval(() => { place(m); if (state === "ground") place(d); }, 1100);
      d.onclick = (e) => {
        e.stopPropagation();
        if (over || state !== "ground") return;
        A.shot(); hitFx(d);
        hp--; upd();
        if (hp <= 0) end(true);
      };
      m.onclick = (e) => {
        e.stopPropagation();
        if (over) return;
        A.shot(); muzzle();
        A.tone(1400, 0.08, "square", 0.2);
        floatText(m, "叮！無效");
      };
      stageEl.onclick = () => { if (!over) { A.shot(); muzzle(); } };
      function charge() {
        if (over) return;
        state = "charge";
        d.classList.add("charge");
        A.tone(440, 0.25, "square", 0.2, 880);
        dodge.disabled = false;
        let dodged = false;
        dodge.onclick = (e) => {
          e && e.stopPropagation();
          dodged = true;
          dodge.disabled = true;
          A.noise(0.2, 0.3, 800);
          floatText(d, "躲開了！");
        };
        setTimeout(() => {
          if (over) return;
          d.classList.remove("charge");
          dodge.disabled = true;
          if (!dodged) return end(false);
          state = "ground";
          jt = setTimeout(charge, 1800 + Math.random() * 1500);
        }, 1000);
      }
      jt = setTimeout(charge, 2200);
      function end(win) {
        if (over) return;
        over = true;
        clearInterval(mv);
        clearTimeout(jt);
        stageEl.onclick = null;
        stageEl.classList.remove("aim");
        d.classList.remove("charge");
        d.classList.add(win ? "dying" : "attack");
        setTimeout(() => {
          d.remove();
          if (win) m.classList.add("dying");
          setTimeout(() => { m.remove(); counter.remove(); choicesEl.innerHTML = ""; res(win); }, 700);
        }, 500);
      }
    });
  }

  async function doll() {
    scene("theater", "人偶劇場");
    await say("劇場的幕布緩緩拉開。舞台上坐著一個市松人偶，旁邊站著一個縫縫補補的玩偶「Mk-2」。");
    await say("人偶的頭「喀」地轉了過來。看到「！」時按【閃避】，在它落地時射擊它。Mk-2 是打不死的。");
    while (true) {
      const ok = await dollFight();
      if (ok) {
        await say("市松人偶碎成了好幾塊。Mk-2 呆呆地看著它，然後像斷了線一樣倒下，化成了灰。");
        return;
      }
      await damage(1, face("ichimatsu"));
      await say("人偶跳到你的臉上，冰冷的小手摀住了你的眼睛……你把它甩開了。它又回到了舞台上。");
    }
  }

  async function rest() {
    scene("cafe", "貓咪咖啡廳");
    figure(face("nyami"), "left fadein");
    figure(face("yomi"), "right fadein");
    A.drone(false);
    await say("一間亮著暖黃燈光的小咖啡廳。兩個貓娘坐在吧台邊喝著熱可可。");
    await say("Nyami：「哇！是活著的 Visitor 喵！好久沒看到了！」");
    await say("Yomi：「……你受傷了。喝這個吧。」");
    S.hp = 3;
    hud();
    A.chime();
    await say("【HP 完全恢復】");
    const c = await say("Nyami：「要問我們什麼嗎喵？」", ["咪咪在哪裡？", "這座樂園怎麼了？", "（道謝）"]);
    if (c === 0) await say("Yomi：「咪咪……在收集東西。夢幻的東西。」　Nyami：「她說這次要收集的是……啊，不能說喵！」");
    if (c === 1) await say("Nyami：「經理先生走了以後，一個叫 Pieyama 的傢伙佔領了這裡，把玩偶都改造成了殺人機器喵……」　Yomi：「還有 Ellis。她附身在 Nekoshow 身上了。」");
    await say("Yomi：「前面……很危險。要活著喔。」");
    A.drone(true);
  }

  async function cursedCat() {
    scene("boss", "旋轉木馬");
    await say("壞掉的旋轉木馬上，蹲著一隻巨大的黑貓。它曾經是一隻叫 Nekoshow 的白貓——樂園的吉祥物。");
    figure(LM.cat(true), "big fadein");
    A.tone(80, 1.2, "sawtooth", 0.4, 40);
    await say("貓的臉裂開了。Ellis 的笑聲從裡面傳出來：「這個身體是我的！誰都不准帶走！」");
    stageEl.querySelector(".figure").remove();
    let hp = 10;
    while (true) {
      hp = await fight({ face: LM.cat(true), hp, time: 8000, speed: 520, size: 170, label: "Cursed Cat" });
      if (hp === 0) break;
      await damage(1, LM.cat(true));
      await say(`Cursed Cat 撲倒了你！（剩餘：${hp}）`);
    }
    figure(LM.cat(false), "fadein");
    A.chime();
    await say("黑色從貓的身上褪去……一隻白色的小貓倒在地上，輕輕地「喵」了一聲。");
    await say("一縷黑長髮從空中飄過，尖叫著消失了。Nekoshow 自由了。");
  }

  async function yorishiro() {
    scene("office", "經理室");
    figure(face("yorishiro"), "ghost fadein");
    await say("經理室。桌上堆滿了日記本。一個半透明的男人坐在桌後，低著頭。");
    await say("「……我是這裡的經理。不，我只是他留下來的『依代』。」");
    await say("「如果你真的想讓這座樂園解脫……告訴我，奇妙島是在哪一天永遠關閉的？」");
    const opts = ["2009 年 8 月 14 日", "2009 年 9 月 1 日", "2009 年 9 月 14 日", "2010 年 4 月 4 日"];
    while (true) {
      const c = await say("經理的依代靜靜地看著你。", opts);
      if (c === 1) break;
      await damage(1, face("yorishiroAngry"));
      await say(
        c === 0 ? "「那是夢開始的日子。」他的臉扭曲了。" :
        c === 2 ? "「那是我一直等待……卻永遠沒有到來的日子。」" :
        "「那是『我的』日子。不是它的。」"
      );
    }
    await say("「……對。九月一日。那一天，夢結束了。」");
    await say("「Pieyama 就在中央舞台。他以前……只是個會變魔術的好人。」");
    await say("「拜託你了，Visitor。讓大家……解脫吧。」");
  }

  async function pieyama() {
    scene("boss2", "中央舞台");
    A.drone(true);
    await say("中央舞台。聚光燈「啪」地亮起。");
    const f = face("pieyama");
    const fig = figure(f, "big fadein");
    await say("「Ladies and gentlemen！歡迎來到 Pieyama 神的魔術秀！」");
    await say("「今天要表演的魔術是——把 Visitor 變不見！」");
    fig.remove();
    let hp = 8;
    while (true) {
      hp = await fight({ face: f, hp, time: 9000, speed: 600, size: 170, label: "Pieyama 神" });
      if (!hp) break;
      await damage(1, f);
      await say(`「哈哈哈哈哈！」（Pieyama 神剩餘：${hp}）`);
    }
    await say("「不錯嘛！那麼……助手們，上場！」舞台兩側湧出了大量玩偶！10 秒內全部擊倒！");
    while (true) {
      const ok = await multiFight([face("mk2"), face("ichimatsuko"), face("mk2"), face("ichimatsuko"), face("mk2"), face("ichimatsuko")], 10000);
      if (ok) break;
      await damage(1, face("ichimatsu"));
      await say("玩偶們淹沒了你……你從玩偶堆裡爬了出來。");
    }
    await say("「不可能……不可能！我是神！我是 Pieyama 神！！」他的身體膨脹、裂開，長出了無數隻眼睛。");
    stageEl.classList.add("rage");
    const f2 = face("pieyama2");
    hp = 12;
    while (true) {
      hp = await fight({ face: f2, hp, time: 10000, speed: 430, size: 200, label: "Pieyama 神" });
      if (!hp) break;
      await damage(1, f2);
      await say(`「看著我！看著我！看著我！」（剩餘：${hp}）`);
    }
    stageEl.classList.remove("rage");
    await scare(f2, 1100);
    await say("Pieyama 神發出最後一聲尖叫，像煙火一樣炸開，化成了漫天的彩色紙片。");
  }

  async function ending() {
    A.drone(false);
    scene("dawn", "奇妙島");
    await say("鬼魂們一個接一個離開了奇妙島。");
    await say("粉紅色的彩燈一盞一盞熄滅。這裡又變回了一座普通的廢墟。");
    const m = figure(LM.mimi("normal"), "fadein");
    m.style.width = "190px";
    A.chime();
    await say("咪咪：「Visitor！你做到了喵！」");
    await say("咪咪：「謝謝你。托你的福，咪咪收集到了最棒的東西喔——」");
    m.classList.add("cursed");
    A.tone(60, 1, "sawtooth", 0.3);
    await say("咪咪：「——Visitor 的『恐懼』。好甜、好甜喵♡」");
    m.classList.remove("cursed");
    localStorage.setItem("lomando_clear", "1");
    const c = await say("【CLEAR】恭喜通關！畫廊已解鎖。", ["前往畫廊", "回到首頁"]);
    location.href = c === 0 ? "gallery.html" : "index.html";
  }

  /* ================= 關卡：隨機事件 ================= */
  async function fCrow() {
    scene("corridor", "走廊");
    await say("天花板上傳來「啪嗒、啪嗒」的聲音……像是濕頭髮拍打著什麼。");
    await say("一顆伸著長舌頭的女人頭顱飛了下來！快打倒它！（點擊它）");
    const left = await fight({ face: face("karasu"), hp: 3, time: 5000, speed: 550, size: 120, label: "鴉" });
    if (left) {
      await damage(1, face("karasu"));
      await say("「鴉」咬了你一口，咯咯笑著飛進了黑暗裡。");
    } else await say("頭顱發出一聲怪叫，碎成了一地黑色的羽毛。");
  }

  async function fPetit() {
    scene("plaza", "中央廣場");
    await say("廣場的長椅上坐著一個小小的老人。他對你笑了笑，嘴裡念念有詞……");
    A.murmur();
    await say("「Petit」開始繁殖了！在它生出更多東西之前打倒它！（冒出來的東西會擋住你）");
    const left = await fight({ face: face("petit"), hp: 7, time: 8000, speed: 900, size: 110, spawn: 850, onSpawn: () => A.murmur(), label: "Petit" });
    if (left) {
      await damage(1, face("petit"));
      await say("奇怪的東西們爬滿了你的全身。老人低聲說了什麼……你聽不懂。");
    } else await say("老人縮成了一團灰。那些奇怪的東西也跟著消失了。他最後到底在說什麼呢？");
  }

  async function fHanged() {
    scene("corridor", "長廊");
    const f = face("hanged");
    figure(f, "hang");
    const c = await say("走廊正中央，一個黑長髮的女人吊在半空中，輕輕地轉著。她擋住了路。", ["從她下面鑽過去", "抬頭看她的臉", "繞到旁邊的小門"]);
    if (c === 0) {
      if (Math.random() < 0.6) {
        await damage(1, f);
        await say("她的腳踢中了你的頭。……她在笑。");
      } else await say("你屏住呼吸鑽了過去。身後傳來繩子「吱嘎、吱嘎」的聲音。");
    } else if (c === 1) {
      await scare(f, 1100);
      await say("她睜開了眼睛。原來她一直都在看著你。");
    } else {
      if (Math.random() < 0.5) await say("小門後是一條安靜的通道。你鬆了一口氣。");
      else {
        await scare(f);
        await say("門後……也吊著一個。");
      }
    }
  }

  async function fMandlake() {
    scene("garden", "溫室");
    A.cry();
    await say("溫室裡長滿了枯萎的植物。泥土底下……傳來嬰兒一樣的哭聲。");
    await say("有什麼東西正從土裡鑽出來。千萬——不要看。", null);
    const r = await timedChoice(["看看是什麼", "閉上眼睛，摸著牆離開"], 6000);
    if (r !== 1) {
      throw {
        dead: true,
        face: face("mandlake"),
        msg: r === -1 ? "你猶豫太久，眼睛自己睜開了。你看見了「Mandlake」。" : "你看見了「Mandlake」。沒有人能在看見它之後活下來。",
      };
    }
    scene("black", "溫室");
    await say("你緊閉雙眼。哭聲在耳邊越來越近……越來越近……然後越來越遠。");
    await say("等你再睜開眼睛時，已經在溫室外面了。");
  }

  async function fKage() {
    scene("corridor", "影之迴廊");
    figure(face("kageboshi"), "shadow");
    await say("牆上的影子……不是你的。它歪著頭，模仿著你看見的一切。");
    const opts = shuffle(["前進", "前谁", "荊進", "前逬", "剪進"]);
    const c = await say("「Kageboshi」為你準備了很多條路。只有一條是真的。", opts);
    if (opts[c] === "前進") await say("你穿過了影子。它在背後發出失望的嘆息。");
    else {
      for (let i = 0; i < 8; i++) {
        const b = el("div", "blob", blobSvg());
        b.style.left = Math.random() * (stageEl.clientWidth - 80) + "px";
        b.style.top = Math.random() * (stageEl.clientHeight - 80) + "px";
        stageEl.appendChild(b);
        A.murmur();
        await sleep(90);
      }
      await damage(1, face("kageboshi"));
      await say("那條路通往牆壁裡面。牆壁裡全是眼睛。你好不容易才爬了出來。");
    }
  }

  async function fEllis() {
    scene("mirror", "鏡之屋");
    const f = face("ellis");
    const c = await say("無數面鏡子，每一面都映著你……除了一面。那面鏡子裡站著一個黑長髮的女人。", ["盯著那面鏡子", "低頭快步走過", "問她是誰"]);
    if (c === 0) {
      figure(f, "mirrorface");
      await damage(1, f);
      await say("她從鏡子裡伸出手，指甲劃過你的臉頰。「別看我。」");
    } else if (c === 1) await say("你低著頭走過去。背後傳來輕輕的笑聲：「……那隻白貓，是我的了。」");
    else {
      figure(f, "mirrorface");
      await say("「我是 Ellis。」她微笑著說。「我在找一個身體……白色的、柔軟的、會喵喵叫的。」");
      A.noise(0.4, 0.5, 4000);
      await say("鏡子碎了。她不見了。");
    }
  }

  function armed(sc, loc, intro, key, hp, time, speed, size, name, winMsg, loseMsg, extra = {}) {
    return async function () {
      scene(sc, loc);
      await say(intro);
      const f = face(key);
      const left = await fight(Object.assign({ face: f, hp, time, speed, size, label: name }, extra));
      if (!left) await say(winMsg);
      else {
        await damage(1, f);
        await say(loseMsg);
      }
    };
  }
  const fTomato = armed("kitchen", "餐廳廚房", "冰箱門緩緩打開。一個女人從裡面爬了出來，頭上淌滿了鮮血，像一顆被捏爛的番茄。", "tomato", 4, 6000, 800, 150, "Tomato Onna", "「Tomato Onna」倒在血泊裡。冰箱裡傳來空空的回聲。", "她用沾滿血的手抓住了你的臉。黏黏的、溫溫的。");
  const fJker = armed("school", "鬼屋・教室區", "教室的門被撞開！一個灰綠色皮膚的女高中生朝你衝了過來！她很快！", "jker", 4, 5500, 430, 140, "J-ker", "「J-ker」撞翻了一排桌椅，再也不動了。", "她咬住了你的肩膀。制服的領結上全是血。");
  const fShin = armed("corridor", "長廊盡頭", "燈滅了。燈亮了。那個沒有眼睛的長髮女人，每次都離你更近一點。", "shin", 3, 7000, 650, 140, "神出鬼沒", "「神出鬼沒」在槍聲中散成了一團頭髮。", "她出現在你身後。冰冷的頭髮蓋住了你的臉。", { blink: true });
  const fGrandpa = armed("corridor", "黑暗走廊", "黑暗中，一個佝僂的老人慢慢走出來，臉黑得像炭。「……陪爺爺玩嘛。」", "grandpa", 6, 8000, 900, 150, "黑暗祖父", "「黑暗祖父」嘆了一口氣，融化在黑暗裡。", "老人緊緊抱住了你。你聞到了泥土的味道。");
  const fNini = armed("plaza", "中央廣場・噴水池", "噴水池裡浮起一個女人。她的臉嚴重損壞，一隻眼球掛在眼眶外面，正盯著你看。", "nini", 4, 6500, 700, 140, "泥泥", "「泥泥」沉回了池底。水面上只剩下一圈圈漣漪。", "她的眼球滾到了你的腳邊……然後她撲了上來。");

  const SAFE = [fCrow, fPetit, fHanged, fMandlake, fKage, fEllis];
  const ARMED = [fTomato, fJker, fShin, fGrandpa, fNini];

  function buildPlan() {
    const s = shuffle(SAFE), a = shuffle(ARMED);
    return [intro, gate, s[0], s[1], locker, a[0], a[1], tamoru, s[2], mogura, doll, a[2], rest, cursedCat, a[3], yorishiro, pieyama];
  }

  /* ================= 主流程 ================= */
  function deathScreen(e) {
    return new Promise(async (res) => {
      timerEl.classList.remove("on");
      if (e.face) await scare(e.face, 1300);
      const d = $("#dead");
      d.querySelector(".dface").innerHTML = e.face || "";
      d.querySelector(".dmsg").textContent = e.msg || "你死了。";
      d.classList.add("on");
      $("#retry").onclick = () => { d.classList.remove("on"); res(); };
    });
  }

  async function run() {
    const plan = buildPlan();
    while (S.stage < plan.length) {
      const checkpoint = { gun: S.gun };
      try {
        await plan[S.stage]();
        S.stage++;
        if (S.stage > 2 && S.stage < plan.length && Math.random() < 0.15) await randomScare();
      } catch (e) {
        if (!(e && e.dead)) throw e;
        await deathScreen(e);
        S.hp = 3;
        S.gun = checkpoint.gun;
        hud();
      }
    }
    await ending();
  }

  hud();
  $("#startBtn").onclick = () => {
    A.init();
    $("#start").classList.remove("on");
    run();
  };
})();
