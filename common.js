/* lomando 共用模組：工具、音效、角色繪圖 */
(function () {
  const LM = (window.LM = {});

  LM.$ = (s) => document.querySelector(s);
  LM.el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  LM.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  LM.pick = (a) => a[Math.floor(Math.random() * a.length)];
  LM.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /* ---------- 音效（全部由 WebAudio 即時合成，不需要音檔） ---------- */
  const A = (LM.audio = {
    ctx: null,
    master: null,
    droneNodes: null,
    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume();
        return;
      }
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.6;
        this.master.connect(this.ctx.destination);
      } catch (e) {}
    },
    tone(f, d = 0.2, type = "sine", v = 0.2, slide) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + d + 0.05);
    },
    noise(d = 0.3, v = 0.3, freq = 1000, q = 1, type = "bandpass") {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * d);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      src.start(t);
    },
    scream() {
      this.noise(1.2, 0.9, 2500, 0.8);
      this.tone(900, 1.1, "sawtooth", 0.35, 300);
      this.tone(1340, 1.0, "square", 0.15, 500);
      this.tone(70, 1.2, "sawtooth", 0.4, 40);
    },
    shot() {
      this.noise(0.25, 0.8, 1800, 0.5, "lowpass");
      this.tone(150, 0.15, "square", 0.3, 40);
    },
    hit() {
      this.tone(200, 0.1, "square", 0.2, 80);
    },
    heart() {
      this.tone(55, 0.15, "sine", 0.6, 40);
      setTimeout(() => this.tone(50, 0.15, "sine", 0.5, 35), 180);
    },
    chime() {
      [880, 1175, 1568].forEach((f, i) =>
        setTimeout(() => this.tone(f, 0.5, "triangle", 0.12), i * 90)
      );
    },
    blip() {
      this.tone(600 + Math.random() * 200, 0.03, "square", 0.02);
    },
    murmur() {
      for (let i = 0; i < 6; i++)
        setTimeout(
          () => this.tone(90 + Math.random() * 60, 0.25, "sawtooth", 0.08, 60 + Math.random() * 30),
          i * 120
        );
    },
    cry() {
      for (let i = 0; i < 3; i++) setTimeout(() => this.tone(700, 0.5, "sine", 0.12, 520), i * 600);
    },
    snip() {
      this.noise(0.06, 0.6, 6000, 2, "highpass");
      setTimeout(() => this.noise(0.06, 0.6, 6000, 2, "highpass"), 120);
    },
    drone(on = true) {
      if (!this.ctx) return;
      if (!on) {
        if (this.droneNodes) this.droneNodes.forEach((n) => { try { n.stop(); } catch (e) {} });
        this.droneNodes = null;
        return;
      }
      if (this.droneNodes) return;
      const g = this.ctx.createGain();
      g.gain.value = 0.07;
      g.connect(this.master);
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 220;
      lp.connect(g);
      this.droneNodes = [43, 43.7, 87.1].map((f) => {
        const o = this.ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = f;
        o.connect(lp);
        o.start();
        return o;
      });
    },
  });

  /* ---------- 鬼怪臉孔產生器 ---------- */
  LM.face = function (o = {}) {
    const skin = o.skin || "#e9dfd2";
    const hc = o.hairColor || "#0a0a0a";
    const cloth = o.cloth || "#1b1b1b";
    const shade = "rgba(0,0,0,.2)";
    const ex = o.extra || [];
    const has = (k) => ex.includes(k);
    const H = o.hair;
    const E = o.eyes || "normal";
    const M = o.mouth || "line";
    const ey = 104, ex1 = 78, ex2 = 122, my = 146;
    let s = `<svg class="face" viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg"${o.opacity ? ` opacity="${o.opacity}"` : ""}>`;

    if (has("rope")) s += `<line x1="100" y1="0" x2="100" y2="170" stroke="#7a5a32" stroke-width="5"/>`;
    // 後髮
    if (H === "long" || H === "covered") s += `<path d="M38 100 Q30 22 100 20 Q170 22 162 100 L176 240 L24 240Z" fill="${hc}"/>`;
    if (H === "bob") s += `<path d="M40 100 Q38 28 100 26 Q162 28 160 100 L162 160 L38 160Z" fill="${hc}"/>`;
    if (H === "leaves") s += `<path d="M100 52 Q60 -10 72 42 Q30 2 56 62Z M100 52 Q140 -10 128 42 Q170 2 144 62Z" fill="#3d6b2a" stroke="#2c4f1e" stroke-width="3"/>`;
    // 身體
    if (!has("nobody")) {
      s += `<path d="M14 240 Q24 186 100 182 Q176 186 186 240Z" fill="${cloth}"/>`;
      s += `<path d="M86 150 L86 190 Q100 198 114 190 L114 150Z" fill="${skin}"/>`;
      if (has("kimono")) s += `<path d="M72 188 L100 236 L128 188" stroke="#f3e6d0" stroke-width="7" fill="none"/><rect x="40" y="226" width="120" height="14" fill="#c9a23a"/>`;
      if (has("uniform")) s += `<path d="M50 192 L100 222 L150 192 L160 208 L100 240 L40 208Z" fill="#f2f2f2"/><path d="M92 222 L108 222 L104 240 L96 240Z" fill="#b01818"/>`;
      if (has("suit")) s += `<path d="M86 186 L100 236 L114 186Z" fill="#eee"/><path d="M97 196 L103 196 L104 228 L100 234 L96 228Z" fill="#600"/>`;
      if (has("bandage")) s += `<rect x="84" y="164" width="32" height="12" fill="#f4f1ea" stroke="#cbbfa8"/>`;
      if (has("collar")) s += `<rect x="84" y="168" width="32" height="8" rx="4" fill="#e0457b"/><circle cx="100" cy="180" r="5" fill="#f2c94c"/>`;
      if (has("rope")) s += `<path d="M84 166 Q100 182 116 166" stroke="#7a5a32" stroke-width="6" fill="none"/>`;
    }
    if (has("roots")) s += `<path d="M70 160 Q60 200 40 240 M90 166 Q88 210 80 240 M110 166 Q114 210 122 240 M130 160 Q146 200 166 240" stroke="#6b4a2c" stroke-width="7" fill="none"/>`;
    if (has("catears")) s += `<path d="M52 66 L46 8 L92 42Z" fill="${hc}"/><path d="M148 66 L154 8 L108 42Z" fill="${hc}"/><path d="M57 56 L53 22 L82 44Z" fill="#ffb6d0"/><path d="M143 56 L147 22 L118 44Z" fill="#ffb6d0"/>`;
    // 臉
    s += `<ellipse cx="100" cy="104" rx="52" ry="62" fill="${skin}"/>`;
    if (has("wrinkles")) s += `<path d="M70 70 Q100 62 130 70 M74 80 Q100 73 126 80 M62 132 Q66 142 72 146 M138 132 Q134 142 128 146" stroke="${shade}" stroke-width="2" fill="none"/>`;
    if (has("damaged")) s += `<path d="M58 90 Q80 70 96 96 Q110 120 88 140 Q64 150 54 120Z" fill="#5a2a1e" opacity=".85"/><path d="M110 60 Q140 64 146 90 Q130 84 116 80Z" fill="#6b3324" opacity=".8"/>`;
    // 眼睛
    const eye = (x) => {
      switch (E) {
        case "stare": return `<ellipse cx="${x}" cy="${ey}" rx="12" ry="9" fill="#fff"/><circle cx="${x}" cy="${ey}" r="2.2" fill="#000"/>`;
        case "red": return `<ellipse cx="${x}" cy="${ey}" rx="11" ry="6" fill="#efe6dc"/><circle cx="${x}" cy="${ey}" r="4.5" fill="#c00"/><circle cx="${x}" cy="${ey}" r="1.5" fill="#000"/>`;
        case "hollow": return `<ellipse cx="${x}" cy="${ey}" rx="12" ry="10" fill="#050505"/><circle cx="${x}" cy="${ey + 1}" r="1.8" fill="#f22"/>`;
        case "none": return `<path d="M${x - 10} ${ey} Q${x} ${ey + 3} ${x + 10} ${ey}" stroke="${shade}" stroke-width="2" fill="none"/>`;
        case "closed": return `<path d="M${x - 10} ${ey} Q${x} ${ey + 6} ${x + 10} ${ey}" stroke="#222" stroke-width="2.5" fill="none"/>`;
        case "doll": return `<ellipse cx="${x}" cy="${ey}" rx="9" ry="8" fill="#0d0d0d"/><circle cx="${x - 3}" cy="${ey - 3}" r="2.5" fill="#fff"/>`;
        case "button": return `<circle cx="${x}" cy="${ey}" r="8" fill="#2b2b2b"/><circle cx="${x - 3}" cy="${ey - 2}" r="1.5" fill="#888"/><circle cx="${x + 3}" cy="${ey + 2}" r="1.5" fill="#888"/>`;
        case "glow": return `<path d="M${x - 12} ${ey} Q${x} ${ey - 7} ${x + 12} ${ey} Q${x} ${ey + 3} ${x - 12} ${ey}Z" fill="#fff"/>`;
        case "cute": return `<ellipse cx="${x}" cy="${ey}" rx="10" ry="13" fill="#fff"/><ellipse cx="${x}" cy="${ey + 1}" rx="8" ry="11" fill="${o.eyeColor || "#3a8f5a"}"/><circle cx="${x}" cy="${ey + 2}" r="4" fill="#123"/><circle cx="${x - 3}" cy="${ey - 4}" r="3" fill="#fff"/>`;
        default: return `<ellipse cx="${x}" cy="${ey}" rx="10" ry="6" fill="#f4f0e8"/><circle cx="${x}" cy="${ey}" r="4" fill="#111"/>`;
      }
    };
    if (E === "one") {
      s += `<ellipse cx="${ex1}" cy="${ey}" rx="11" ry="9" fill="#120808"/>`;
      s += `<circle cx="${ex2 + 2}" cy="${ey + 8}" r="15" fill="#f1ece0"/><path d="M${ex2 - 10} ${ey + 2} l6 4 M${ex2 + 14} ${ey + 14} l-6 -3 M${ex2 + 4} ${ey + 22} l0 -6" stroke="#c22" stroke-width="1.5"/><circle cx="${ex2 + 4}" cy="${ey + 9}" r="6" fill="#4b2d18"/><circle cx="${ex2 + 4}" cy="${ey + 9}" r="2.5" fill="#000"/>`;
    } else if (E === "many") {
      s += `<ellipse cx="${ex1}" cy="${ey}" rx="13" ry="11" fill="#050505"/><circle cx="${ex1}" cy="${ey}" r="3" fill="#f22"/><ellipse cx="${ex2}" cy="${ey}" rx="13" ry="11" fill="#050505"/><circle cx="${ex2}" cy="${ey}" r="3" fill="#f22"/>`;
      [[100, 74, 8], [74, 80, 5], [126, 80, 5], [62, 124, 5], [138, 124, 5], [100, 92, 4]].forEach(([x, y, r]) => {
        s += `<ellipse cx="${x}" cy="${y}" rx="${r + 3}" ry="${r}" fill="#fff"/><circle cx="${x}" cy="${y}" r="${r / 2.2}" fill="#000"/>`;
      });
    } else s += eye(ex1) + eye(ex2);
    // 鼻
    if (o.nose !== false) s += `<path d="M100 112 L96 128 Q100 131 104 128" stroke="${shade}" stroke-width="2" fill="none"/>`;
    else s += `<ellipse cx="100" cy="122" rx="8" ry="5" fill="rgba(110,30,30,.3)"/>`;
    // 嘴
    switch (M) {
      case "smile": s += `<path d="M88 ${my - 2} Q100 ${my + 8} 112 ${my - 2}" stroke="#8a2a3a" stroke-width="3" fill="none"/>`; break;
      case "redsmall": s += `<path d="M94 ${my - 1} Q100 ${my + 5} 106 ${my - 1}Z" fill="#c4122a"/>`; break;
      case "grin":
        s += `<path d="M66 ${my - 8} Q100 ${my + 26} 134 ${my - 8} Q100 ${my + 8} 66 ${my - 8}Z" fill="#1a0505"/><path d="M74 ${my - 3} L80 ${my + 6} L86 ${my} L92 ${my + 9} L98 ${my + 1} L104 ${my + 9} L110 ${my} L116 ${my + 6} L122 ${my - 1} L126 ${my - 3}" stroke="#eee" stroke-width="2" fill="none"/>`;
        break;
      case "open": s += `<ellipse cx="100" cy="${my + 4}" rx="16" ry="22" fill="#0a0000"/>`; break;
      case "tongue": s += `<ellipse cx="100" cy="${my}" rx="12" ry="9" fill="#120000"/><path d="M92 ${my + 2} Q90 ${my + 50} 100 ${my + 62} Q110 ${my + 50} 108 ${my + 2}Z" fill="#b8323f"/>`; break;
      case "tape": s += `<rect x="72" y="${my - 10}" width="56" height="18" fill="#c9c2b0" transform="rotate(-8 100 ${my})"/><rect x="72" y="${my - 8}" width="56" height="16" fill="#ddd5c2" transform="rotate(9 100 ${my})"/>`; break;
      case "stitched": {
        let p = `M80 ${my} L120 ${my}`;
        for (let x = 84; x <= 116; x += 8) p += ` M${x} ${my - 5} L${x} ${my + 5}`;
        s += `<path d="${p}" stroke="#300" stroke-width="2"/>`;
        break;
      }
      case "cat": s += `<path d="M90 ${my - 6} q5 6 10 0 q5 6 10 0" stroke="#a5526b" stroke-width="2.5" fill="none" stroke-linecap="round"/>`; break;
      default: s += `<path d="M86 ${my} L114 ${my}" stroke="#5a2a2a" stroke-width="2.5"/>`;
    }
    if (has("cheeks")) s += `<circle cx="64" cy="128" r="9" fill="#e23" opacity=".7"/><circle cx="136" cy="128" r="9" fill="#e23" opacity=".7"/>`;
    if (has("blush")) s += `<ellipse cx="66" cy="126" rx="9" ry="5" fill="#ffaac4" opacity=".8"/><ellipse cx="134" cy="126" rx="9" ry="5" fill="#ffaac4" opacity=".8"/>`;
    if (o.blood) s += `<path d="M${ex1 - 2} ${ey + 8} Q${ex1 - 4} ${ey + 40} ${ex1} ${ey + 62} Q${ex1 + 3} ${ey + 40} ${ex1 + 2} ${ey + 8}Z M${ex2 - 2} ${ey + 8} Q${ex2 - 3} ${ey + 30} ${ex2} ${ey + 48} Q${ex2 + 3} ${ey + 30} ${ex2 + 2} ${ey + 8}Z M104 ${my + 6} Q102 ${my + 30} 106 ${my + 44} Q110 ${my + 30} 108 ${my + 6}Z" fill="#9a0000"/>`;
    if (has("beard")) s += `<path d="M70 152 Q100 204 130 152 Q120 170 100 172 Q80 170 70 152Z" fill="#bdbdbd"/>`;
    // 前髮
    if (H === "long") s += `<path d="M46 104 Q42 36 100 34 Q158 36 154 104 Q150 66 128 58 Q100 70 72 58 Q50 66 46 104Z" fill="${hc}"/>`;
    if (H === "covered") s += `<path d="M46 104 Q42 36 100 34 Q158 36 154 110 L156 190 Q126 140 104 66 Q70 64 46 104Z" fill="${hc}"/>`;
    if (H === "bob") s += `<path d="M46 88 Q46 32 100 30 Q154 32 154 88Z" fill="${hc}"/>`;
    if (H === "short") s += `<path d="M46 100 Q40 36 100 34 Q160 36 154 100 Q146 70 120 64 Q96 76 70 64 Q52 74 46 100Z" fill="${hc}"/>`;
    if (H === "oldman") s += `<path d="M48 110 Q42 76 58 70 Q60 92 56 118Z M152 110 Q158 76 142 70 Q140 92 144 118Z" fill="${o.hairColor || "#aaa"}"/>`;
    if (o.bloodHead) s += `<path d="M48 82 Q50 30 100 28 Q150 30 152 82 Q140 72 136 102 Q130 80 120 94 Q112 72 100 114 Q92 78 82 98 Q74 76 66 106 Q60 78 48 82Z" fill="#8a0000"/><path d="M62 42 Q100 22 138 42" stroke="#d00" stroke-width="6" fill="none" opacity=".6"/>`;
    if (has("tophat")) s += `<rect x="58" y="0" width="84" height="46" fill="#1a1a1a"/><rect x="40" y="40" width="120" height="10" rx="4" fill="#1a1a1a"/><rect x="58" y="32" width="84" height="8" fill="#a01818"/>`;
    if (has("bow")) s += `<path d="M120 36 L146 22 L146 50Z M120 36 L94 22 L94 50Z" fill="#c4122a" transform="translate(28 4)"/>`;
    if (has("scissors")) s += `<g transform="translate(150 175) rotate(-30)"><circle cx="0" cy="40" r="9" stroke="#999" stroke-width="4" fill="none"/><circle cx="20" cy="40" r="9" stroke="#999" stroke-width="4" fill="none"/><path d="M4 32 L22 -34 M16 32 L-2 -34" stroke="#ddd" stroke-width="5"/></g>`;
    s += `</svg>`;
    return s;
  };

  /* ---------- 貓（Nekoshow / Cursed Cat） ---------- */
  LM.cat = function (cursed) {
    const fur = cursed ? "#1e1212" : "#f7f7f7";
    const line = cursed ? "#600" : "#ccc";
    let s = `<svg class="face" viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg">`;
    s += `<ellipse cx="100" cy="200" rx="72" ry="48" fill="${fur}" stroke="${line}" stroke-width="3"/>`;
    s += `<path d="M38 96 L46 20 L92 62Z M162 96 L154 20 L108 62Z" fill="${fur}" stroke="${line}" stroke-width="3"/>`;
    s += `<path d="M48 82 L52 38 L80 62Z M152 82 L148 38 L120 62Z" fill="${cursed ? "#600" : "#ffb6d0"}"/>`;
    s += `<ellipse cx="100" cy="112" rx="72" ry="60" fill="${fur}" stroke="${line}" stroke-width="3"/>`;
    if (cursed) {
      s += `<path d="M58 100 Q74 84 92 104 Q74 108 58 100Z M142 100 Q126 84 108 104 Q126 108 142 100Z" fill="#ff1a1a"/><path d="M75 92 L75 106 M125 92 L125 106" stroke="#000" stroke-width="3"/>`;
      s += `<path d="M54 130 Q100 190 146 130 Q100 156 54 130Z" fill="#120000"/><path d="M62 134 L68 146 L74 138 L80 152 L86 141 L92 155 L98 142 L104 155 L110 141 L116 152 L122 138 L128 146 L136 134" stroke="#fff" stroke-width="2" fill="none"/>`;
      s += `<path d="M72 108 Q70 140 76 160 Q80 140 78 108Z M128 108 Q126 130 130 150 Q134 130 132 108Z" fill="#a00"/>`;
      s += `<path d="M40 30 Q60 60 50 120 M160 30 Q140 60 150 120" stroke="#000" stroke-width="2" fill="none" opacity=".6"/>`;
    } else {
      s += `<ellipse cx="76" cy="106" rx="10" ry="13" fill="#3fa0d8"/><ellipse cx="124" cy="106" rx="10" ry="13" fill="#3fa0d8"/><circle cx="72" cy="101" r="3" fill="#fff"/><circle cx="120" cy="101" r="3" fill="#fff"/>`;
      s += `<path d="M95 124 L105 124 L100 130Z" fill="#ff8fb0"/><path d="M90 134 q5 6 10 0 q5 6 10 0" stroke="#a5526b" stroke-width="2.5" fill="none"/>`;
      s += `<path d="M40 120 L70 124 M40 132 L70 130 M160 120 L130 124 M160 132 L130 130" stroke="#bbb" stroke-width="2"/>`;
    }
    s += `</svg>`;
    return s;
  };

  /* ---------- 咪咪 ---------- */
  LM.mimi = function (v = "normal") {
    const gen1 = v === "gen1", xmas = v === "xmas", ny = v === "newyear";
    const hair = gen1 ? "#4f7fd8" : "#9a6ad6";
    const hairD = gen1 ? "#3a62ad" : "#7a4cb8";
    const eye = gen1 ? "#9a5ad8" : "#3fbf6a";
    const skin = "#ffeadf";
    const dress = xmas ? "#e0303f" : ny ? "#ff9cc8" : "#ffffff";
    const trim = xmas ? "#ffffff" : ny ? "#e05a95" : "#f0d0e4";
    let s = `<svg class="mimi-svg" viewBox="0 0 300 440" xmlns="http://www.w3.org/2000/svg">`;
    s += `<path d="M195 320 Q275 325 262 250 Q256 215 280 200" stroke="${hair}" stroke-width="16" fill="none" stroke-linecap="round"/>`;
    if (ny) {
      s += `<path d="M72 150 Q62 64 150 58 Q238 64 228 150 L222 200 Q150 210 78 200Z" fill="${hairD}"/>`;
      s += `<path d="M212 88 Q292 118 264 228 Q252 268 270 300 Q220 282 228 210 Q236 150 202 118Z" fill="${hair}"/>`;
    } else s += `<path d="M70 150 Q60 60 150 55 Q240 60 230 150 L242 290 Q150 305 58 290Z" fill="${hairD}"/>`;
    s += `<rect x="124" y="330" width="18" height="50" rx="6" fill="${skin}"/><rect x="158" y="330" width="18" height="50" rx="6" fill="${skin}"/>`;
    const boot = (x) => `<rect x="${x - 4}" y="358" width="26" height="48" rx="8" fill="#fff" stroke="#d9c8d4" stroke-width="2"/><ellipse cx="${x + 9}" cy="406" rx="17" ry="8" fill="#fff" stroke="#d9c8d4" stroke-width="2"/>`;
    s += boot(124) + boot(158);
    if (gen1) s += `<path d="M122 228 L178 228 L188 340 Q150 352 112 340Z" fill="#fff" stroke="#d8cde0" stroke-width="2"/>`;
    else {
      s += `<path d="M118 228 L182 228 L218 342 Q150 360 82 342Z" fill="${dress}" stroke="${trim}" stroke-width="3"/>`;
      s += `<path d="M82 342 q11 12 22 2 q11 12 22 2 q11 12 22 2 q11 12 22 2 q11 12 22 2 q11 12 22 2" fill="none" stroke="${trim}" stroke-width="5"/>`;
    }
    if (ny) s += `<path d="M130 228 L150 268 L170 228" stroke="#fff" stroke-width="6" fill="none"/><rect x="103" y="274" width="94" height="20" fill="#e05a95"/><circle cx="150" cy="284" r="6" fill="#ffe066"/>`;
    if (xmas) s += `<circle cx="150" cy="258" r="5" fill="#fff"/><circle cx="150" cy="282" r="5" fill="#fff"/>`;
    const arm = gen1 ? "#fff" : dress;
    s += `<path d="M124 240 Q100 268 94 296" stroke="${arm}" stroke-width="22" stroke-linecap="round" fill="none"/><path d="M176 240 Q200 268 206 296" stroke="${arm}" stroke-width="22" stroke-linecap="round" fill="none"/>`;
    const paw = (x) => `<circle cx="${x}" cy="306" r="17" fill="#fff" stroke="#e6cfe0" stroke-width="2"/><ellipse cx="${x}" cy="311" rx="7" ry="5" fill="#ffb6d0"/><circle cx="${x - 8}" cy="300" r="3" fill="#ffb6d0"/><circle cx="${x}" cy="296" r="3" fill="#ffb6d0"/><circle cx="${x + 8}" cy="300" r="3" fill="#ffb6d0"/>`;
    s += paw(94) + paw(206);
    s += `<rect x="140" y="205" width="20" height="28" fill="${skin}"/>`;
    if (gen1) s += `<rect x="134" y="212" width="32" height="14" fill="#f5f2ea" stroke="#cbbfa8"/><path d="M140 214 l6 10 M152 214 l6 10" stroke="#cbbfa8"/>`;
    else s += `<rect x="134" y="216" width="32" height="9" rx="4.5" fill="#e0457b"/><circle cx="150" cy="230" r="6.5" fill="#f2c94c" stroke="#c99a1a"/>`;
    s += `<circle cx="150" cy="145" r="76" fill="${skin}"/>`;
    const ears = `<path d="M86 100 L78 26 L132 70Z" fill="${hair}"/><path d="M92 90 L87 42 L121 70Z" fill="#ffb6d0"/><path d="M214 100 L222 26 L168 70Z" fill="${hair}"/><path d="M208 90 L213 42 L179 70Z" fill="#ffb6d0"/>`;
    if (!xmas) s += ears;
    s += `<path d="M74 150 Q70 66 150 64 Q230 66 226 150 Q216 112 196 100 Q186 128 166 104 Q150 130 134 104 Q114 128 104 100 Q84 112 74 150Z" fill="${hair}"/>`;
    s += `<path d="M76 130 Q66 200 84 246 Q92 200 94 150Z" fill="${hair}"/><path d="M224 130 Q234 200 216 246 Q208 200 206 150Z" fill="${hair}"/>`;
    if (xmas) {
      s += `<path d="M84 84 Q150 18 216 84Z" fill="#d42a3c"/><path d="M150 42 Q215 0 252 58" stroke="#d42a3c" stroke-width="22" fill="none" stroke-linecap="round"/><circle cx="256" cy="64" r="14" fill="#fff"/><rect x="74" y="74" width="152" height="22" rx="11" fill="#fff"/>`;
      s += ears;
    }
    if (ny) s += `<circle cx="212" cy="94" r="11" fill="#ff5d9e"/><circle cx="212" cy="94" r="4" fill="#ffe066"/>`;
    const eyeG = (x) => `<ellipse cx="${x}" cy="160" rx="15" ry="19" fill="#fff"/><ellipse class="iris" cx="${x}" cy="162" rx="12" ry="16" fill="${eye}"/><ellipse class="pupil" cx="${x}" cy="164" rx="5.5" ry="9" fill="#123"/><circle cx="${x - 5}" cy="153" r="4.5" fill="#fff"/><circle cx="${x + 5}" cy="170" r="2" fill="#fff"/>`;
    s += `<g class="eyes">${eyeG(120)}${eyeG(180)}</g>`;
    s += `<path class="tears" d="M116 178 Q112 210 118 236 Q122 210 120 178Z M176 178 Q172 214 178 244 Q182 214 180 178Z" fill="#a00"/>`;
    s += `<ellipse cx="102" cy="188" rx="12" ry="6" fill="#ffaac4" opacity=".7"/><ellipse cx="198" cy="188" rx="12" ry="6" fill="#ffaac4" opacity=".7"/>`;
    s += `<path class="mouth" d="M140 190 q5 6 10 0 q5 6 10 0" stroke="#a5526b" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    s += `<path class="grin" d="M108 186 Q150 232 192 186 Q150 206 108 186Z" fill="#200"/><path class="grin" d="M116 190 l6 8 l6 -6 l6 9 l6 -7 l6 9 l6 -7 l6 9 l6 -7 l6 9 l6 -6 l6 8" stroke="#fff" stroke-width="2" fill="none"/>`;
    s += `</svg>`;
    return s;
  };

  /* ---------- 角色外觀設定 ---------- */
  LM.F = {
    ellis: { hair: "long", eyes: "red", mouth: "smile", skin: "#ddd4c9", cloth: "#3a0d0d" },
    petit: { hair: "oldman", eyes: "hollow", mouth: "grin", skin: "#c9b79a", cloth: "#4a3d2a", extra: ["wrinkles", "beard"] },
    mandlake: { hair: "leaves", eyes: "hollow", mouth: "open", skin: "#8b6b4a", extra: ["nobody", "roots", "wrinkles"] },
    hanged: { hair: "long", eyes: "hollow", mouth: "tongue", skin: "#b4c0c6", cloth: "#d8d8d0", extra: ["rope"] },
    tamoru: { hair: "bob", eyes: "stare", nose: false, mouth: "line", skin: "#e6d8c8", cloth: "#5a5048" },
    tomato: { hair: "short", eyes: "hollow", mouth: "open", skin: "#d8c4b8", cloth: "#6a1010", bloodHead: true, blood: true },
    jker: { hair: "long", eyes: "red", mouth: "stitched", skin: "#9fae8c", cloth: "#1c2340", blood: true, extra: ["uniform"] },
    shin: { hair: "covered", eyes: "none", mouth: "line", skin: "#ececec", cloth: "#e8e8e8" },
    ichimatsu: { hair: "bob", eyes: "doll", mouth: "redsmall", skin: "#fbf3ea", cloth: "#8a1020", extra: ["kimono"] },
    mk2: { hair: "none", eyes: "button", mouth: "stitched", skin: "#d9c39a", cloth: "#6a5a8a", extra: ["wrinkles"] },
    ichimatsuko: { hair: "bob", eyes: "doll", mouth: "grin", skin: "#fbf3ea", cloth: "#c4122a", extra: ["kimono", "bow"] },
    kageboshi: { hair: "none", eyes: "glow", mouth: "grin", skin: "#0e0e0e", cloth: "#050505", nose: false },
    grandpa: { hair: "oldman", hairColor: "#666", eyes: "red", mouth: "grin", skin: "#4a4038", cloth: "#1a1a1a", extra: ["wrinkles", "beard"] },
    karasu: { hair: "long", eyes: "hollow", mouth: "tongue", skin: "#cfc6bc", extra: ["nobody"] },
    lady404: { hair: "long", eyes: "stare", mouth: "tape", skin: "#e4dbd0", cloth: "#2a2a2a", extra: ["scissors"] },
    boy: { hair: "short", eyes: "hollow", mouth: "smile", skin: "#cfe0e6", cloth: "#d8d8d8", hairColor: "#222" },
    nini: { hair: "long", eyes: "one", mouth: "open", skin: "#cdbfae", cloth: "#3a2a20", blood: true, extra: ["damaged"] },
    niniHealthy: { hair: "covered", eyes: "stare", mouth: "line", skin: "#f0e4d8", cloth: "#3a2a20" },
    yorishiro: { hair: "short", hairColor: "#555", eyes: "closed", mouth: "line", skin: "#c4cbd8", cloth: "#1d2340", extra: ["suit"], opacity: 0.85 },
    yorishiroAngry: { hair: "short", hairColor: "#555", eyes: "hollow", mouth: "open", skin: "#9aa6c0", cloth: "#1d2340", extra: ["suit"], blood: true },
    pieyama: { hair: "none", eyes: "stare", mouth: "grin", skin: "#ffffff", cloth: "#5a1a6a", extra: ["tophat", "cheeks", "suit"] },
    pieyama2: { hair: "none", eyes: "many", mouth: "grin", skin: "#f0eaea", cloth: "#3a0a4a", blood: true, extra: ["tophat", "cheeks", "suit"] },
    nyami: { hair: "short", hairColor: "#f0a040", eyes: "cute", eyeColor: "#e0802a", mouth: "cat", skin: "#ffeadf", cloth: "#ffd0e0", extra: ["catears", "blush"] },
    yomi: { hair: "long", hairColor: "#2a2a3a", eyes: "cute", eyeColor: "#4a7ad8", mouth: "cat", skin: "#ffeadf", cloth: "#c8d8ff", extra: ["catears", "blush"] },
    mimiHead: { hair: "long", hairColor: "#9a6ad6", eyes: "cute", eyeColor: "#3fbf6a", mouth: "cat", skin: "#ffeadf", cloth: "#ffffff", extra: ["catears", "blush", "collar"] },
  };

  /* ---------- 畫廊資料 ---------- */
  const f = (k) => () => LM.face(LM.F[k]);
  LM.chars = [
    { name: "咪咪 Mimi", tag: "吉祥物", art: () => LM.mimi("normal"), friendly: true, desc: "喜歡收集夢幻事物、10016 歲的貓娘。紫髮綠瞳，白色連衣裙、白靴、獸爪手套與項圈。她是奇妙島裡極少數不會嚇你的存在……大概。" },
    { name: "咪咪（聖誕）", tag: "季節限定", art: () => LM.mimi("xmas"), friendly: true, desc: "聖誕節期間限定的聖誕服咪咪。「Visitor 的襪子裡，咪咪放了很棒的東西喔♡」" },
    { name: "咪咪（新春）", tag: "番外小遊戲", art: () => LM.mimi("newyear"), friendly: true, desc: "在新春抽籤番外小遊戲中登場。粉紅色和服，頭髮紮成馬尾。籤筒裡似乎全都是「大凶」。" },
    { name: "Generation 1 Mimi", tag: "已廢棄", art: () => LM.mimi("gen1"), friendly: true, desc: "咪咪的早期版本。藍髮紫瞳，脖子上綁著繃帶，穿著白色緊身衣。此版本已被廢棄——但她偶爾還是會出現在不該出現的地方。" },
    { name: "Nyami", tag: "貓娘朋友", art: f("nyami"), friendly: true, desc: "咪咪的好朋友，活潑的橘髮貓娘。在咖啡廳替 Visitor 療傷。" },
    { name: "Yomi", tag: "貓娘朋友", art: f("yomi"), friendly: true, desc: "咪咪的另一位好朋友，話不多但很溫柔的黑髮貓娘。" },
    { name: "Nekoshow", tag: "前吉祥物", art: () => LM.cat(false), friendly: true, desc: "奇妙島的白貓吉祥物。被 Ellis 附身後變成了 Cursed Cat。" },
    { name: "幽靈少年（文章神）", tag: "提示角色", art: f("boy"), friendly: true, desc: "在解謎提示影片中出現的少年。舞姿非常魔性，獵奇的外表與友善的行為形成強烈反差，人氣很高。" },
    { name: "Ellis", tag: "怪物", art: f("ellis"), desc: "留著黑長直髮的女怪物。棲身於鏡中，附身於 Nekoshow 並把它變成了 Cursed Cat。" },
    { name: "Petit", tag: "怪物", art: f("petit"), desc: "像老人一樣的小怪物。不快點打倒它，它就會一邊低聲呢喃，一邊繁殖出很多奇奇怪怪的東西。原因不明。" },
    { name: "Mandlake", tag: "不可擊敗", art: f("mandlake"), desc: "無法擊敗的怪物。只要「看見」它，遊戲就結束了。……你現在正在看著它。" },
    { name: "吊死鬼", tag: "怪物", art: f("hanged"), desc: "一直保持吊著姿態的黑長直女子。她總是在轉，慢慢地轉。" },
    { name: "Tamoru", tag: "怪物", art: f("tamoru"), desc: "沒有鼻子的女子。子彈對她無效，只能利用房間的機關擊敗。" },
    { name: "Tomato Onna", tag: "怪物", art: f("tomato"), desc: "頭上滿是鮮血的女子，像一顆被捏爛的番茄。可用槍擊敗。" },
    { name: "J-ker", tag: "怪物", art: f("jker"), desc: "長得像殭屍的女高中生。動作很快。可用槍擊敗。" },
    { name: "神出鬼沒", tag: "怪物", art: f("shin"), desc: "長髮、沒有眼睛的女性生物。時隱時現，可用槍擊敗。" },
    { name: "市松人偶", tag: "怪物", art: f("ichimatsu"), desc: "會跳躍攻擊玩家的人偶。" },
    { name: "Mk-2", tag: "怪物", art: f("mk2"), desc: "市松人偶的隨從玩偶。打不死，只有在市松人偶被擊敗後才會消失。" },
    { name: "Ichimatsuko（小）", tag: "怪物", art: f("ichimatsuko"), desc: "穿著紅色和服的小洋娃娃，成群出現在 Mogurataki 舞台上。" },
    { name: "Kageboshi", tag: "怪物", art: f("kageboshi"), desc: "影子。會複製你看見的東西，製造出許多奇怪的「假貨」。" },
    { name: "黑暗祖父", tag: "怪物", art: f("grandpa"), desc: "從黑暗中出現的老人。很耐打，可用槍擊敗。" },
    { name: "鴉", tag: "怪物", art: f("karasu"), desc: "伸著舌頭的黑長髮女人頭顱。不迅速打倒它，就會被它攻擊。" },
    { name: "404 女士", tag: "隱藏角色", art: f("lady404"), desc: "嘴上貼著膠布、手拿剪刀的女人。長久以來只存在於隱藏頁面。據說點了（偽造的）廣告就會見到她。" },
    { name: "泥泥", tag: "怪物", art: f("nini"), desc: "臉部嚴重損壞的女性，一隻眼球露出眼眶。也存在只露出雙眼的「健康」版本。" },
    { name: "Cursed Cat", tag: "中頭目", art: () => LM.cat(true), desc: "被 Ellis 附身的 Nekoshow。貓的惡魔化版本。" },
    { name: "管理人的依代", tag: "？？？", art: f("yorishiro"), friendly: true, desc: "奇妙島經理 Yukihito 的靈魂所附身的鬼魂。他一直在等待某個人來結束這一切。" },
    { name: "Pieyama 神", tag: "最終頭目", art: f("pieyama2"), desc: "前魔術表演者 Pieyama Pie-Man 的進化形態。佔領了奇妙島，改造了所有玩偶，狂熱地想殺死每一位 Visitor。" },
  ];
})();
