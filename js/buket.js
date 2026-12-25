// =====================================================================
//   LALE & LİLYUM — Bora'dan Petek'e, hiç solmayan bir buket
//   Her taç yaprak binlerce harften oluşur; harfler gizli bir mesajı
//   tekrar tekrar yazar. WebGL + Web Audio ile gerçek zamanlı çalışır.
// =====================================================================
(function buket() {
  "use strict";

  // ---------------------------------------------------------------
  //  Ayarlar (js/ayarlar.js) + adres çubuğu parametreleri
  // ---------------------------------------------------------------
  const Q = new URLSearchParams(location.search);
  const A = Object.assign({}, window.AYARLAR || {});
  const ayar = (k, d) => (Q.get(k) || A[k] || d);

  const GIRIS   = ayar("giris", "Bora'dan Petek'e");
  const ETIKET  = ayar("etiket", "Petek için");
  const ACILIS  = ayar("acilis", "Gerçek çiçekler solar. Bunlar solmaz.");
  const KAPANIS = ayar("kapanis", "Seni seviyorum.");
  const MESAJ   = ayar("mesaj", "seni seviyorum").toLocaleLowerCase("tr");
  const IMZA    = ayar("imza", "@bora");
  const TEMA    = ayar("tema", "pembe").toLocaleLowerCase("tr");
  const MUZIK   = ayar("muzik", "muzik.mp3");
  let   sesAcik = Q.has("ses") ? Q.get("ses") !== "0" : (A.ses !== false);

  // ---------------------------------------------------------------
  //  Renk temaları  ("pembe" varsayılan, "kirmizi", "beyaz")
  // ---------------------------------------------------------------
  const rgb = (r, g, b) => [r / 255, g / 255, b / 255];
  const TEMALAR = {
    pembe: {
      golge:    rgb(138,   8,  64),  // zengin kadife magenta (gölge)
      cekirdek: rgb(255,  32, 128),  // canlı sıcak pembe çekirdek
      orta:     rgb(255, 110, 178),  // kadife pembe orta ton
      dis:      rgb(255, 188, 224),  // parlak açık pembe
      uc:       rgb(255, 236, 246),  // ipeksi pembe-beyaz kenar
      benek:    rgb(122,   4,  48),  // lilyum benekleri
      yaprakA:  rgb(210,  28,  88),  // düşen yapraklar
      yaprakB:  rgb(255, 108, 166),
      zemin:    [0.095, 0.0, 0.045],
      kalp:     "#ff3d8b",
    },
    kirmizi: {
      golge:    rgb( 92,   4,  20),
      cekirdek: rgb(232,  20,  52),
      orta:     rgb(250,  64,  88),
      dis:      rgb(255, 142, 152),
      uc:       rgb(255, 212, 214),
      benek:    rgb( 86,   0,  14),
      yaprakA:  rgb(180,  10,  30),
      yaprakB:  rgb(245,  56,  74),
      zemin:    [0.085, 0.0, 0.015],
      kalp:     "#f0264a",
    },
    beyaz: {
      golge:    rgb(138, 128, 140),
      cekirdek: rgb(232, 222, 234),
      orta:     rgb(244, 238, 246),
      dis:      rgb(252, 248, 252),
      uc:       rgb(255, 255, 255),
      benek:    rgb(218,  88, 146),
      yaprakA:  rgb(236, 228, 238),
      yaprakB:  rgb(255, 252, 255),
      zemin:    [0.04, 0.032, 0.045],
      kalp:     "#f4dce8",
    },
  };
  const TH = TEMALAR[TEMA] || TEMALAR.pembe;
  document.documentElement.style.setProperty("--kalp", TH.kalp);

  // Sabit renkler: yeşillik, ambalaj kâğıdı, kurdele
  const YESIL_KOYU = rgb( 20,  78,  52);
  const YESIL_ACIK = rgb( 76, 166, 112);
  const SAP        = rgb( 46, 114,  74);
  const AMBALAJ_LO = rgb(146, 140, 144);
  const AMBALAJ_HI = rgb(238, 232, 230);
  const KURDELE_HI = rgb(255, 246, 238);
  const KURDELE_LO = rgb(172, 160, 156);
  const YAZI_RENK  = rgb(246, 246, 248);
  const BASAK      = rgb(176,  62,  36);   // lilyum başçıkları (pas-tarçın)
  const FILAMENT   = rgb(168, 212, 144);
  const DISICIK    = rgb(202, 234, 162);
  const BEYAZ      = [1, 1, 1];

  // ---------------------------------------------------------------
  //  Küçük yardımcılar
  // ---------------------------------------------------------------
  const PI = Math.PI, TAU = PI * 2;
  const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
  const sst = (a, b, x) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const eio = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const eob = x => { const c1 = 1.35, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const lerp = (a, b, t) => a + (b - a) * t;
  function hh(a) {                        // hızlı tamsayı karması → [0,1)
    a = (a | 0) ^ 0x9e3779b9;
    a = Math.imul(a ^ (a >>> 16), 0x45d9f3b);
    a = Math.imul(a ^ (a >>> 16), 0x45d9f3b);
    a ^= a >>> 16;
    return (a >>> 0) / 4294967296;
  }

  // Renk karıştırma (çöp üretmemek için global kanallar)
  let cr = 0, cg = 0, cb = 0;
  const setc = c => { cr = c[0]; cg = c[1]; cb = c[2]; };
  const mixc = (c, t) => { cr += (c[0] - cr) * t; cg += (c[1] - cg) * t; cb += (c[2] - cb) * t; };
  function petalGrad(u) {
    if (u < 0.22)      { setc(TH.golge);    mixc(TH.cekirdek, u / 0.22); }
    else if (u < 0.58) { setc(TH.cekirdek); mixc(TH.orta, (u - 0.22) / 0.36); }
    else if (u < 0.86) { setc(TH.orta);     mixc(TH.dis, (u - 0.58) / 0.28); }
    else               { setc(TH.dis);      mixc(TH.uc, (u - 0.86) / 0.14); }
  }

  // ---------------------------------------------------------------
  //  Ses motoru (Web Audio API — sıfır harici dosya)
  //  Yumuşak arp / celesta tınıları, ipeksi geçiş esintileri,
  //  fısıltı gibi daktilo ve dokunma parıltıları
  // ---------------------------------------------------------------
  const Ses = (() => {
    let ctx = null, ana = null, yankiGiris = null, padGain = null, basladi = false;
    // Romantik Fmaj9 / Dmin9 pentatonik skalası (Hz)
    const SKALA = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 1046.50];
    let notaSayac = 0;

    function hazirla() {
      if (ctx) {
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        return true;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      ana = ctx.createGain();
      ana.gain.value = sesAcik ? 0.85 : 0.0001;
      ana.connect(ctx.destination);

      // Yumuşak salon yankısı (çift gecikmeli geri besleme)
      yankiGiris = ctx.createGain();
      yankiGiris.gain.value = 0.34;
      const d1 = ctx.createDelay(1.0); d1.delayTime.value = 0.29;
      const d2 = ctx.createDelay(1.0); d2.delayTime.value = 0.43;
      const fb1 = ctx.createGain(); fb1.gain.value = 0.36;
      const fb2 = ctx.createGain(); fb2.gain.value = 0.30;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2400;
      yankiGiris.connect(d1); d1.connect(lp); lp.connect(ana);
      lp.connect(fb1); fb1.connect(d2); d2.connect(ana);
      d2.connect(fb2); fb2.connect(d1);
      return true;
    }

    function sesDurumu(acik) {
      sesAcik = acik;
      if (ana && ctx) {
        const now = ctx.currentTime;
        ana.gain.cancelScheduledValues(now);
        ana.gain.setTargetAtTime(acik ? 0.85 : 0.0001, now, 0.06);
      }
    }

    // Yumuşak arp / celesta notası
    function nota(freq, gecikme, sure, ses, parlak) {
      if (!hazirla()) return;
      const t0 = ctx.currentTime + (gecikme || 0);
      const v = ses || 0.12;
      const d = sure || 1.6;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = "sine";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(freq, t0);
      osc2.frequency.setValueAtTime(freq * 2, t0);

      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, t0);
      g1.gain.linearRampToValueAtTime(v, t0 + 0.018);
      g1.gain.exponentialRampToValueAtTime(0.0001, t0 + d);

      g2.gain.setValueAtTime(0.0001, t0);
      g2.gain.linearRampToValueAtTime(v * (parlak || 0.18), t0 + 0.012);
      g2.gain.exponentialRampToValueAtTime(0.0001, t0 + d * 0.45);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(Math.min(5200, freq * 5), t0);
      lp.frequency.exponentialRampToValueAtTime(Math.max(600, freq * 1.4), t0 + d);

      osc1.connect(g1); g1.connect(lp);
      osc2.connect(g2); g2.connect(lp);
      lp.connect(ana);
      lp.connect(yankiGiris);

      osc1.start(t0); osc2.start(t0);
      osc1.stop(t0 + d + 0.05); osc2.stop(t0 + d + 0.05);
    }

    // Kadife geçiş esintisi (filtrelenmiş yumuşak hava)
    function esinti(sure, ses) {
      if (!hazirla()) return;
      const t0 = ctx.currentTime;
      const d = sure || 2.2;
      const len = Math.floor(ctx.sampleRate * d);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let son = 0;
      for (let i = 0; i < len; i++) {
        son = (son + (Math.random() * 2 - 1) * 0.08) * 0.96;
        data[i] = son * 3.5;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 1.8;
      bp.frequency.setValueAtTime(340, t0);
      bp.frequency.exponentialRampToValueAtTime(1450, t0 + d * 0.48);
      bp.frequency.exponentialRampToValueAtTime(520, t0 + d);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(ses || 0.075, t0 + d * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);

      src.connect(bp); bp.connect(g); g.connect(ana); g.connect(yankiGiris);
      src.start(t0);
    }

    // Altta usulca nefes alan sıcak ambient pad (Fmaj7)
    function padBaslat() {
      if (basladi || !hazirla()) return;
      basladi = true;
      const t0 = ctx.currentTime;
      padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.0001, t0);
      padGain.gain.linearRampToValueAtTime(0.042, t0 + 3.2);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 620;
      padGain.connect(lp); lp.connect(ana);

      // Yavaş nefes LFO
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoG.gain.value = 160;
      lfo.connect(lfoG); lfoG.connect(lp.frequency);
      lfo.start(t0);

      [174.61, 220.00, 261.63, 329.63].forEach((f, idx) => {
        const o = ctx.createOscillator();
        o.type = idx === 0 ? "sine" : "triangle";
        o.frequency.value = f;
        o.detune.value = (idx - 1.5) * 4;
        const g = ctx.createGain();
        g.gain.value = idx === 0 ? 0.42 : 0.22;
        o.connect(g); g.connect(padGain);
        o.start(t0);
      });
    }

    return {
      sesDurumu,
      // [ dokun ] tıklandığında sıcak kristal açılış akoru
      acilisDokunus() {
        if (!hazirla()) return;
        padBaslat();
        [349.23, 440.00, 523.25, 659.25, 783.99].forEach((f, i) => nota(f, i * 0.085, 2.2, 0.10, 0.22));
      },
      // İlk lilyum açılırken narin yükselen parıltı
      ilkCicek() {
        [523.25, 659.25, 880.00].forEach((f, i) => nota(f, i * 0.16, 1.8, 0.065, 0.20));
      },
      // Kamera geri çekilip ambalaj toplanırken
      gecisEsinti() {
        esinti(2.4, 0.065);
        [392.00, 523.25, 659.25].forEach((f, i) => nota(f, 0.25 + i * 0.18, 1.7, 0.055, 0.18));
      },
      // Kurdele bağlanırken iki parlak tını
      kurdele() {
        nota(659.25, 0, 1.4, 0.07, 0.24);
        nota(880.00, 0.14, 1.6, 0.075, 0.24);
      },
      // "Petek için" etiketi belirirken
      etiket() {
        nota(783.99, 0, 1.3, 0.065, 0.26);
        nota(1046.50, 0.13, 1.8, 0.075, 0.26);
      },
      // Her bir lale ve lilyum açılırken melodik arp notası
      cicekAcilis(idx) {
        const melodi = [349.23, 440.00, 523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 1046.50];
        const f = melodi[(idx - 1) % melodi.length];
        nota(f, 0, 1.8, 0.075, 0.22);
      },
      // Final: "Seni seviyorum.♥" tamamlanırken sıcak çözüm akoru
      finalAkor() {
        esinti(1.8, 0.045);
        [261.63, 349.23, 440.00, 523.25, 659.25, 783.99, 1046.50].forEach((f, i) =>
          nota(f, i * 0.10, 3.0, 0.085, 0.22)
        );
      },
      // Fısıltı gibi daktilo / kalimba dokunuşu
      daktilo() {
        const f = SKALA[(notaSayac++ * 2) % 6 + 5];
        nota(f * 1.5, 0, 0.18, 0.022, 0.12);
      },
      // Ekrana dokununca kristal arp parıltısı
      dokunusParilti() {
        const i = (notaSayac++ * 3 + 2) % (SKALA.length - 2);
        nota(SKALA[i], 0, 1.5, 0.085, 0.25);
        nota(SKALA[i + 2], 0.09, 1.7, 0.06, 0.25);
      },
      // Buketi çevirirken hafif rüzgâr çanı
      dondurmeTini() {
        const i = 6 + (notaSayac++ % 6);
        nota(SKALA[i], 0, 0.9, 0.032, 0.22);
      },
    };
  })();

  // ---------------------------------------------------------------
  //  Harf atlası — her nokta bir harf olarak çizilir
  // ---------------------------------------------------------------
  const MONO = '"SF Mono", ui-monospace, Menlo, Consolas, "Roboto Mono", "Courier New", monospace';
  const MSGN = Array.from(MESAJ).filter(c => c.trim());
  if (!MSGN.length) MSGN.push("s", "e", "v", "g", "i");
  const KARAKTERLER = Array.from(new Set(Array.from(
    "abcdefghijklmnopqrstuvwxyzçğıöşüABCDEFGHIJKLMNOPQRSTUVWXYZÇĞIÖŞÜ0123456789" + MESAJ + ETIKET
  ).filter(c => c.trim()))).slice(0, 255);
  const GI = { " ": 0 };                                   // 0 = yuvarlak nokta
  KARAKTERLER.forEach((c, i) => (GI[c] = i + 1));
  const ATLAS_KOL = 16, HUCRE = 64;

  function atlasOlustur() {
    const c = document.createElement("canvas");
    c.width = c.height = ATLAS_KOL * HUCRE;
    const x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.font = `800 52px ${MONO}`;
    KARAKTERLER.forEach((ch, i) => {
      const k = i + 1;
      x.fillText(ch, (k % ATLAS_KOL) * HUCRE + HUCRE / 2, Math.floor(k / ATLAS_KOL) * HUCRE + HUCRE / 2 + 2);
    });
    return c;
  }

  // ---------------------------------------------------------------
  //  Nokta tamponu:  x y z | r g b | boyut | harf | dönüş
  // ---------------------------------------------------------------
  const STR = 9, MAXP = 220000;
  const G = new Float32Array(MAXP * STR);
  let gN = 0, sid = 0;

  let A_in = 1, A_spread = 1.2, A_cx = 0, A_cy = 0, A_cz = 0, A_fade = 1;

  function P(x, y, z, r, g, b, size, glyph, seed, rot) {
    let k = A_fade;
    if (A_in < 1) {                                   // parçacıklar uçarak yerine gelir
      const d = hh(seed * 7 + 3) * 0.55;
      let p = (A_in - d) / 0.45;
      if (p <= 0) return;
      if (p > 1) p = 1;
      const e = 1 - (1 - p) * (1 - p) * (1 - p);
      const m = (1 - e) * A_spread;
      x += ((hh(seed * 13 + 1) - 0.5) * 2.2 + (x - A_cx) * 0.8) * m;
      y += ((hh(seed * 17 + 2) - 0.5) * 2.2 + (y - A_cy) * 0.45 + 0.45) * m;
      z += ((hh(seed * 19 + 5) - 0.5) * 2.2 + (z - A_cz) * 0.8) * m;
      k *= (0.35 + 0.65 * e) * (1 + 0.55 * Math.sin(p * PI));
      size *= 0.5 + 0.5 * e;
    }
    if (gN >= MAXP) return;
    const o = gN * STR;
    G[o] = x; G[o + 1] = y; G[o + 2] = z;
    G[o + 3] = r * k; G[o + 4] = g * k; G[o + 5] = b * k;
    G[o + 6] = size; G[o + 7] = glyph; G[o + 8] = rot || 0;
    gN++;
  }
  const pt = (x, y, z, r, g, b, size, glyph, rot) => P(x, y, z, r, g, b, size, glyph, sid++, rot);

  // ---------------------------------------------------------------
  //  Yerel çiçek koordinat sistemi (y = çiçeğin baktığı yön)
  // ---------------------------------------------------------------
  let Fox = 0, Foy = 0, Foz = 0, Fax = 1, Fay = 0, Faz = 0, Ffx = 0, Ffy = 1, Ffz = 0, Fbx = 0, Fby = 0, Fbz = 1, Fs = 1;
  let tx = 0, ty = 0, tz = 0;
  function setFrame(px, py, pz, dx, dy, dz, spin, s) {
    let l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    let ux = 0, uy = 1, uz = 0;
    if (Math.abs(dy) > 0.95) { uy = 0; uz = 1; }
    let ax = uy * dz - uz * dy, ay = uz * dx - ux * dz, az = ux * dy - uy * dx;
    l = Math.hypot(ax, ay, az); ax /= l; ay /= l; az /= l;
    const bx = dy * az - dz * ay, by = dz * ax - dx * az, bz = dx * ay - dy * ax;
    const c = Math.cos(spin), s2 = Math.sin(spin);
    Fax = ax * c + bx * s2; Fay = ay * c + by * s2; Faz = az * c + bz * s2;
    Fbx = -ax * s2 + bx * c; Fby = -ay * s2 + by * c; Fbz = -az * s2 + bz * c;
    Ffx = dx; Ffy = dy; Ffz = dz; Fox = px; Foy = py; Foz = pz; Fs = s;
  }
  function T(x, y, z) {
    tx = Fox + (Fax * x + Ffx * y + Fbx * z) * Fs;
    ty = Foy + (Fay * x + Ffy * y + Fby * z) * Fs;
    tz = Foz + (Faz * x + Ffz * y + Fbz * z) * Fs;
  }
  const LX = 0.28, LY = 0.72, LZ = 0.63;
  function lit(nx, ny, nz) {
    const wx = Fax * nx + Ffx * ny + Fbx * nz, wy = Fay * nx + Ffy * ny + Fby * nz, wz = Faz * nx + Ffz * ny + Fbz * nz;
    const l = Math.hypot(wx, wy, wz) || 1;
    return 0.56 + 0.44 * Math.abs((wx * LX + wy * LY + wz * LZ) / l);
  }

  // ---------------------------------------------------------------
  //  LALE  — ikonik zarif kadeh formu (3 dış + 3 iç katmanlı yaprak)
  // ---------------------------------------------------------------
  function tulProfil(u, bloom, dis) {
    const belly = Math.sin(PI * Math.pow(u, 0.72));
    const budR  = 0.055 + 0.215 * Math.pow(belly, 0.85) * (1 - 0.16 * u * u);
    const openR = 0.060 + 0.255 * Math.pow(Math.sin(PI * u * 0.78), 0.78) + (dis ? 0.105 : 0.055) * Math.pow(u, 2.3);
    const r = lerp(budR, openR, bloom) * (dis ? 1.04 : 0.88);
    const h = 0.60 * (dis ? 1.0 : 0.94) * u * (1 - 0.09 * bloom * u * u);
    return [r, h];
  }

  function lale(bloom, s, dens, gOff) {
    const NU = Math.round(32 * dens), sp = 0.56 / NU, gs = 0.044 / dens;
    for (let k = 0; k < 6; k++) {
      const dis = (k & 1) === 0, phi0 = k * PI / 3;
      for (let j = 0; j < NU; j++) {
        const u = j / (NU - 1), u2 = Math.min(1, u + 0.02);
        const prof = u < 0.62 ? (0.38 + 0.62 * Math.pow(Math.sin(PI * (0.12 + 0.88 * u / 0.62) * 0.5), 0.65))
                              : Math.pow(Math.max(0, Math.cos((u - 0.62) / 0.38 * PI / 2)), 0.58);
        const half = (dis ? 0.74 : 0.68) * prof + 1e-4;
        const [r, y]   = tulProfil(u, bloom, dis);
        const [r2, y2] = tulProfil(u2, bloom, dis);
        const drdu = (r2 - r) / 0.02, dydu = (y2 - y) / 0.02;
        const nc = Math.max(2, Math.round(Math.max(r, 0.14) * 2.35 * half / sp));
        petalGrad(0.05 + 0.95 * Math.pow(u, 0.85));
        const br = cr, bgc = cg, bb = cb;
        for (let c = 0; c < nc; c++) {
          const v = nc === 1 ? 0 : -1 + 2 * c / (nc - 1), av = Math.abs(v);
          const ang = phi0 + v * half, ca = Math.cos(ang), sa = Math.sin(ang);
          const cup = 1 + 0.13 * (1 - v * v) * Math.sin(PI * u);
          const rr = r * cup;
          const yy = y - (dis ? 0 : 0.01) - 0.022 * v * v * u;
          T(rr * ca, yy, rr * sa);
          const L = lit(dydu * ca, -drdu, dydu * sa);
          cr = br; cg = bgc; cb = bb;
          mixc(TH.cekirdek, 0.45 * (1 - av * av) * Math.sin(PI * u));
          if (u < 0.18) mixc(TH.golge, (1 - u / 0.18) * 0.55);
          const kenar = c === 0 || c === nc - 1 || j >= NU - 2;
          if (kenar) mixc(TH.uc, 0.65);
          const dim = (dis ? 1.24 : 1.08) * L;
          const ch = MSGN[(c + j * 3 + k * 7 + gOff) % MSGN.length];
          pt(tx, ty, tz, cr * dim, cg * dim, cb * dim, gs * (kenar ? 1.12 : 1.0), GI[ch], 0);
        }
      }
    }
    const vis = clamp01((bloom - 0.12) / 0.45);
    if (vis > 0) {
      for (let j = 0; j < 14; j++) for (let a = 0; a < 5; a++) {
        const an = a * TAU / 5 + j * 0.5;
        T(0.022 * Math.cos(an), 0.04 + j * 0.015, 0.022 * Math.sin(an));
        pt(tx, ty, tz, DISICIK[0] * vis * 0.85, DISICIK[1] * vis * 0.85, DISICIK[2] * vis * 0.85, 0.016, 0, 0);
      }
      for (let l = 0; l < 3; l++) for (let m = 0; m < 10; m++) {
        const an = l * TAU / 3 + (m - 4.5) * 0.09, rr = 0.018 + 0.013 * (m % 3);
        T(rr * Math.cos(an), 0.25 + 0.008 * (m % 2), rr * Math.sin(an));
        pt(tx, ty, tz, 0.96 * vis, 0.94 * vis, 0.78 * vis, 0.019, 0, 0);
      }
      for (let k = 0; k < 6; k++) {
        const an = k * PI / 3 + PI / 6, ca = Math.cos(an), sa = Math.sin(an);
        for (let j = 0; j < 9; j++) {
          const q = j / 8, rr = 0.032 + 0.036 * q;
          T(rr * ca, 0.04 + 0.16 * q, rr * sa);
          pt(tx, ty, tz, 0.65 * vis, 0.22 * vis, 0.44 * vis, 0.014, 0, 0);
        }
        for (let m = 0; m < 7; m++) {
          T(0.068 * ca, 0.19 + m * 0.012, 0.068 * sa);
          pt(tx, ty, tz, 0.35 * vis, 0.08 * vis, 0.22 * vis, 0.021, 0, 0);
        }
      }
    }
  }

  // ---------------------------------------------------------------
  //  LİLYUM (Stargazer) — 6 geniş, geriye kıvrılan yıldız yaprak
  // ---------------------------------------------------------------
  function lilyum(bloom, s, dens, gOff) {
    const L = 0.60, NU = Math.round(36 * dens), dl = L / (NU - 1), sp = L / NU, gs = 0.041 / dens;
    const budW = 0.48 + 0.52 * bloom;
    for (let k = 0; k < 6; k++) {
      const dis = (k & 1) === 0, phi = k * PI / 3, W = dis ? 0.135 : 0.175;
      const erx = Math.cos(phi), erz = Math.sin(phi), etx = -erz, etz = erx;
      const thEnd = dis ? 1.98 : 1.72;
      let rad = 0.032, ax = 0;
      for (let j = 0; j < NU; j++) {
        const u = j / (NU - 1);
        const th = lerp(0.22 - 0.32 * u, 0.28 + thEnd * Math.pow(u, 1.45), bloom);
        if (j > 0) { rad += Math.sin(th) * dl; ax += Math.cos(th) * dl; }
        const hw0 = W * Math.pow(Math.sin(PI * Math.min(1, 0.05 + u * 0.96)), 0.72) * (1 - 0.16 * u);
        const hw = hw0 * budW;
        const nc = Math.max(2, Math.round(2.45 * hw0 / sp));
        const nr = -Math.cos(th), na = Math.sin(th);
        for (let c = 0; c < nc; c++) {
          const v = nc === 1 ? 0 : -1 + 2 * c / (nc - 1), av = Math.abs(v);
          const ruffle = (dis ? 0.006 : 0.015) * Math.sin(u * 34 + k * 2) * av * av * av * bloom;
          const curl = v * v * hw * 0.42 + ruffle;
          const Rr = rad + nr * curl, Aa = ax + na * curl, Tn = v * hw;
          T(erx * Rr + etx * Tn, Aa, erz * Rr + etz * Tn);
          const Lm = lit(erx * nr - etx * v * 0.55, na, erz * nr - etz * v * 0.55);
          setc(TH.cekirdek);
          mixc(TH.orta, sst(0.12, 0.62, av));
          mixc(TH.uc, sst(0.58, 0.98, av) * 0.95);
          if (u < 0.16) mixc(TH.golge, (1 - u / 0.16) * 0.55);
          if (u > 0.84) mixc(TH.uc, (u - 0.84) / 0.16 * 0.45);
          let size = gs, glyph;
          const kenar = c === 0 || c === nc - 1 || j === NU - 1;
          if (!kenar && u > 0.14 && u < 0.58 && av < 0.58 && hh(sid * 31 + 7) < 0.085) {
            setc(TH.benek); glyph = 0; size *= 0.55;
          } else {
            glyph = GI[MSGN[(c + j * 3 + k * 7 + gOff) % MSGN.length]];
            if (kenar) size *= 1.08;
          }
          const d = Lm * (dis ? 1.05 : 1.15);
          pt(tx, ty, tz, cr * d, cg * d, cb * d, size, glyph, 0);
        }
      }
    }
    const vis = clamp01((bloom - 0.14) / 0.5);
    if (vis > 0) {
      for (let k = 0; k < 6; k++) {
        const phi = k * PI / 3 + PI / 6, ca = Math.cos(phi), sa = Math.sin(phi);
        let ex = 0, ey = 0, ez = 0;
        for (let j = 0; j < 18; j++) {
          const q = j / 17;
          const rr = 0.02 + Math.pow(q, 1.55) * 0.30 * L * bloom;
          const a = q * 0.60 * L * (0.6 + 0.4 * bloom);
          T(ca * rr, a, sa * rr);
          pt(tx, ty, tz, FILAMENT[0] * vis, FILAMENT[1] * vis, FILAMENT[2] * vis, 0.013, 0, 0);
          if (j === 17) { ex = ca * rr; ey = a; ez = sa * rr; }
        }
        for (let m = 0; m < 8; m++) {
          const o = (m - 3.5) * 0.008;
          T(ex - sa * o, ey + 0.006, ez + ca * o);
          pt(tx, ty, tz, BASAK[0] * vis, BASAK[1] * vis, BASAK[2] * vis, 0.017, 0, 0);
        }
      }
      for (let j = 0; j < 20; j++) {
        const q = j / 19;
        T(q * q * 0.045 * L, q * 0.68 * L * (0.6 + 0.4 * bloom), q * q * 0.02 * L);
        pt(tx, ty, tz, FILAMENT[0] * vis, FILAMENT[1] * vis, FILAMENT[2] * vis, 0.014, 0, 0);
      }
      for (let m = 0; m < 14; m++) {
        const an = m * 2.4, rr = 0.012 + 0.008 * (m % 2);
        T(0.045 * L + rr * Math.cos(an), 0.68 * L * (0.6 + 0.4 * bloom) + 0.008 * (m % 3), 0.02 * L + rr * Math.sin(an));
        pt(tx, ty, tz, DISICIK[0] * vis, DISICIK[1] * vis, DISICIK[2] * vis, 0.019, 0, 0);
      }
    }
  }

  // ---------------------------------------------------------------
  //  Buket yerleşimi — dolgun lale & lilyum buketi
  // ---------------------------------------------------------------
  const CICEKLER = [
    { p: [ 0.00, 1.44,  0.68], s: 1.30, t: "L" },  // merkez kahraman lilyum
    { p: [-0.72, 1.34,  0.34], s: 1.24, t: "T" },  // sol orta lale
    { p: [ 0.74, 1.30,  0.34], s: 1.24, t: "T" },  // sağ orta lale
    { p: [-0.46, 1.88, -0.02], s: 1.18, t: "L" },  // üst sol lilyum
    { p: [ 0.48, 1.90, -0.02], s: 1.18, t: "L" },  // üst sağ lilyum
    { p: [ 0.00, 2.12, -0.30], s: 1.20, t: "T" },  // taç tepe lale
    { p: [-0.48, 0.86,  0.66], s: 1.10, t: "T" },  // ön sol lale
    { p: [ 0.50, 0.84,  0.66], s: 1.10, t: "L" },  // ön sağ lilyum
    { p: [-0.98, 1.72, -0.18], s: 1.06, t: "T", gonca: true },  // sol kenar gonca lale
    { p: [ 0.98, 1.70, -0.18], s: 1.06, t: "T", gonca: true },  // sağ kenar gonca lale
  ];

  function yonHesapla(p, tip) {
    let dx = p[0] * 0.85, dy = p[1] - 0.15, dz = p[2] + 0.95;
    let l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    if (tip === "T") { dy += 0.62; dz += 0.35; }
    else             { dy += 0.12; dz += 0.72; }
    return [dx, dy, dz];
  }

  function sap(px, py, pz) {
    const nx = px * 0.08, ny = -0.5, nz = pz * 0.08;
    const cx = px * 0.30, cy = 0.30, cz = pz * 0.30;
    const len = Math.hypot(px - nx, py - ny, pz - nz);
    const n = Math.ceil(len / 0.032);
    for (let i = 0; i <= n; i++) {
      const s = i / n, a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
      const x = a * px + b * cx + c * nx, y = a * py + b * cy + c * ny, z = a * pz + b * cz + c * nz;
      pt(x - 0.007, y, z, SAP[0] * 0.75, SAP[1] * 0.75, SAP[2] * 0.75, 0.015, 0, 0);
      pt(x + 0.007, y, z, SAP[0] * 0.55, SAP[1] * 0.55, SAP[2] * 0.55, 0.015, 0, 0);
    }
    const bx = px * 0.05, by = -1.68, bz = pz * 0.05;
    for (let i = 1; i <= 34; i++) {
      const s = i / 34;
      pt(lerp(nx, bx, s), lerp(ny, by, s), lerp(nz, bz, s), SAP[0] * 0.5, SAP[1] * 0.5, SAP[2] * 0.5, 0.015, 0, 0);
    }
  }

  // ---------------------------------------------------------------
  //  Ambalaj kâğıdı, kurdele, "Petek için" hediye etiketi
  // ---------------------------------------------------------------
  function ambalaj(t) {
    const yN = -0.52;
    for (let Ly = 0; Ly < 2; Ly++) {
      const NT = Ly ? 116 : 168, NY = Ly ? 30 : 44, rsc = Ly ? 0.92 : 1, ph = Ly ? 0.9 : 0, keep = Ly ? 0.42 : 0.64;
      for (let i = 0; i < NT; i++) {
        const th = i / NT * TAU, ct = Math.cos(th), st = Math.sin(th);
        const back = (1 - st) / 2;
        const yT = (Ly ? 0.84 : 0.66) + (Ly ? 0.78 : 1.02) * Math.pow(back, 1.35) + 0.05 * Math.sin(th * 8 + ph * 3);
        for (let j = 0; j < NY; j++) {
          const sd = sid++;
          if (hh(sd * 3 + 11) > keep) continue;
          const q = j / (NY - 1), y = yN + (yT - yN) * q, dy = y - yN;
          const fold = th * 8 + ph + dy * 0.6;
          const r = (0.21 + 0.58 * Math.min(dy, 1.25) + 0.14 * Math.max(0, dy - 1.25) + 0.18 * Math.pow(q, 2.3))
                  * rsc * (1 + 0.07 * Math.sin(fold) * Math.min(1, dy * 2));
          let shd = 0.55 + 0.45 * Math.cos(fold + 1.1);
          shd *= 0.55 + 0.45 * clamp01(st * 0.7 + 0.5);
          const hs = hh(sd * 7 + 5);
          const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 2.2 + hs * 60), 16);
          setc(AMBALAJ_LO); mixc(AMBALAJ_HI, shd);
          if (Ly) mixc(TH.uc, 0.3);
          if (q > 0.96) mixc(BEYAZ, 0.55);
          const k = (0.34 + 0.32 * shd) * (0.62 + 0.38 * q) + tw * 0.85;
          P(r * ct, y, r * st, cr * k, cg * k, cb * k, 0.015 * (1 + tw * 0.7) * (0.85 + 0.35 * hs), 0, sd, 0);
        }
      }
    }
    const yB = -1.72;
    for (let i = 0; i < 118; i++) {
      const th = i / 118 * TAU, ct = Math.cos(th), st = Math.sin(th);
      for (let j = 0; j < 32; j++) {
        const sd = sid++;
        if (hh(sd * 3 + 11) > 0.66) continue;
        const q = j / 31;
        const y = yN - q * (yN - (yB + 0.06 * Math.sin(th * 5 + 1)));
        const fold = th * 10 + q;
        const r = (0.20 + 0.28 * Math.pow(q, 1.75)) * (1 + 0.12 * Math.sin(fold) * q);
        let shd = (0.55 + 0.45 * Math.cos(fold + 1.1)) * (0.55 + 0.45 * clamp01(st * 0.7 + 0.5));
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 2.0 + hh(sd * 7 + 5) * 60), 16);
        setc(AMBALAJ_LO); mixc(AMBALAJ_HI, shd);
        const k = 0.32 + 0.32 * shd + tw * 0.75;
        P(r * ct, y, r * st, cr * k, cg * k, cb * k, 0.015, 0, sd, 0);
      }
    }
  }

  const KY = -0.52, KZ = 0.27;
  function kurdeleRenk(sh, kenar, sd, t) {
    setc(KURDELE_LO); mixc(KURDELE_HI, sh);
    const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 2.6 + hh(sd * 7 + 1) * 50), 18);
    const k = (kenar ? 0.92 : 0.60) + tw * 0.65;
    cr *= k; cg *= k; cb *= k;
  }
  function seritCiz(cx, cy, cz, nx, ny, hw, sh, t, nW) {
    for (let w = 0; w < nW; w++) {
      const v = -1 + 2 * w / (nW - 1);
      const kenar = w === 0 || w === nW - 1;
      kurdeleRenk(sh, kenar, sid, t);
      pt(cx + nx * v * hw, cy + ny * v * hw, cz - 0.01 * v * v, cr, cg, cb, 0.016, 0, 0);
    }
  }
  function kurdele(t) {
    for (let i = 0; i < 104; i++) {
      const th = i / 104 * TAU;
      for (let j = 0; j < 6; j++) {
        kurdeleRenk(0.45 + 0.5 * clamp01(Math.sin(th) * 0.8 + 0.4), j === 0 || j === 5, sid, t);
        pt(0.236 * Math.cos(th), KY - 0.055 + j * 0.022, 0.236 * Math.sin(th), cr, cg, cb, 0.016, 0, 0);
      }
    }
    for (let sg = -1; sg <= 1; sg += 2) {
      const curve = s => {
        const sn = Math.sin(PI * s);
        return [sg * (0.03 + 0.44 * Math.pow(sn, 0.88)), KY + 0.14 * Math.sin(TAU * s) * (0.4 + 0.6 * sn) + 0.14 * sn, KZ - 0.1 * sn + 0.02];
      };
      for (let i = 0; i <= 104; i++) {
        const s = i / 104, a = curve(s), b = curve(Math.min(1, s + 0.01)), a0 = curve(Math.max(0, s - 0.01));
        let dx = b[0] - a0[0], dy = b[1] - a0[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
        const sn = Math.sin(PI * s);
        const hw = 0.054 * (0.48 + 0.52 * sn) * (0.65 + 0.35 * Math.abs(Math.cos(s * 5.5)));
        seritCiz(a[0], a[1], a[2], -dy, dx, hw, 0.5 + 0.5 * Math.cos(s * 9 + sg), t, 7);
      }
    }
    for (let sg = -1; sg <= 1; sg += 2) {
      const curve = s => [sg * (0.04 + 0.31 * s) + 0.035 * Math.sin(s * 6) * sg, KY - 0.05 - 0.90 * s, KZ + 0.02 - 0.05 * s];
      for (let i = 0; i <= 76; i++) {
        const s = i / 76, a = curve(s), b = curve(Math.min(1, s + 0.01)), a0 = curve(Math.max(0, s - 0.01));
        let dx = b[0] - a0[0], dy = b[1] - a0[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
        const hw = 0.050 * (1 + 0.25 * s) * (0.4 + 0.6 * Math.abs(Math.cos(s * 3.2 + sg)));
        for (let w = 0; w < 7; w++) {
          const v = -1 + 2 * w / 6;
          if (s > 1 - 0.07 * (1 - Math.abs(v))) { sid++; continue; }
          kurdeleRenk(0.5 + 0.5 * Math.cos(s * 6 + sg), w === 0 || w === 6, sid, t);
          pt(a[0] - dy * v * hw, a[1] + dx * v * hw, a[2], cr, cg, cb, 0.016, 0, 0);
        }
      }
    }
    for (let i = 0; i < 96; i++) {
      const yy = 1 - 2 * (i + 0.5) / 96, rr = Math.sqrt(1 - yy * yy), an = i * 2.39996;
      kurdeleRenk(0.5 + 0.5 * yy, false, sid, t);
      pt(0.058 * Math.cos(an) * rr, KY + 0.05 * yy, KZ + 0.03 + 0.03 * Math.abs(Math.sin(an) * rr), cr, cg, cb, 0.017, 0, 0);
    }
  }

  function etiket() {
    const cx = 0.64, cy = -1.04, cz = KZ + 0.14, ang = -0.42, W = 0.66, H = 0.23;
    const ux = Math.cos(ang), uy = Math.sin(ang), vx = -Math.sin(ang), vy = Math.cos(ang);
    const at = (a, b, dz) => [cx + ux * a + vx * b, cy + uy * a + vy * b, cz + (dz || 0)];

    for (let a = -W / 2 + 0.012; a <= W / 2 - 0.012; a += 0.016)
      for (let b = -H / 2 + 0.012; b <= H / 2 - 0.012; b += 0.016) {
        const p = at(a, b, -0.008);
        pt(p[0], p[1], p[2], 0.015, 0.006, 0.014, 0.028, 0, 0);
      }

    const rc = 0.028, hw = W / 2 - rc, hh2 = H / 2 - rc;
    const kenarNokta = (a, b) => {
      const p = at(a, b, 0);
      pt(p[0], p[1], p[2], YAZI_RENK[0] * 0.92, YAZI_RENK[1] * 0.92, YAZI_RENK[2] * 0.92, 0.014, 0, 0);
    };
    for (let i = 0; i <= 48; i++) { const a = lerp(-hw, hw, i / 48); kenarNokta(a, H / 2); kenarNokta(a, -H / 2); }
    for (let i = 0; i <= 18; i++) { const b = lerp(-hh2, hh2, i / 18); kenarNokta(W / 2, b); kenarNokta(-W / 2, b); }
    const koseler = [[hw, hh2, 0], [-hw, hh2, PI / 2], [-hw, -hh2, PI], [hw, -hh2, 1.5 * PI]];
    for (const [kx, ky, a0] of koseler)
      for (let i = 1; i < 8; i++) {
        const an = a0 + (PI / 2) * (i / 8);
        kenarNokta(kx + rc * Math.cos(an), ky + rc * Math.sin(an));
      }

    const hx = -W / 2 + 0.06;
    for (let i = 0; i < 20; i++) {
      const s = i / 20 * TAU, p = at(hx + 0.021 * Math.cos(s), 0.021 * Math.sin(s), 0.002);
      pt(p[0], p[1], p[2], 0.92, 0.92, 0.94, 0.012, 0, 0);
    }

    const chs = Array.from(ETIKET);
    const adv = Math.min(0.044, (W - 0.16) / Math.max(1, chs.length));
    const start = 0.038 - adv * (chs.length - 1) / 2;
    chs.forEach((ch, i) => {
      const p = at(start + i * adv, -0.003, 0.010);
      const g = GI[ch] !== undefined ? GI[ch] : 0;
      if (ch.trim()) pt(p[0], p[1], p[2], YAZI_RENK[0] * 1.15, YAZI_RENK[1] * 1.15, YAZI_RENK[2] * 1.15, adv * 1.75, g, ang);
      else sid++;
    });

    const h = at(hx, 0, 0.002);
    for (let i = 0; i <= 34; i++) {
      const s = i / 34;
      pt(lerp(0.02, h[0], s), lerp(KY - 0.01, h[1], s) - 0.06 * Math.sin(PI * s), lerp(KZ + 0.06, h[2], s),
        0.82, 0.80, 0.78, 0.012, 0, 0);
    }
  }

  // ---------------------------------------------------------------
  //  Yeşillik, gypsophila, ortam tozu ve dokunma kıvılcımları
  // ---------------------------------------------------------------
  const YAKA_YAPRAK = [
    [ 2.95, 1.05, 0.15, 0.42, 0.46],
    [ 2.45, 1.15, 0.14, 0.48, 0.38],
    [ 1.95, 1.18, 0.14, 0.55, 0.30],
    [ 1.55, 1.12, 0.13, 0.62, 0.25],
    [ 1.15, 1.18, 0.14, 0.55, 0.30],
    [ 0.68, 1.15, 0.14, 0.48, 0.38],
    [ 0.20, 1.05, 0.15, 0.42, 0.46],
    [-0.30, 0.92, 0.14, 0.34, 0.56],
    [-0.85, 0.82, 0.13, 0.30, 0.58],
    [-1.55, 0.76, 0.13, 0.28, 0.58],
    [-2.25, 0.82, 0.13, 0.30, 0.58],
    [-2.85, 0.92, 0.14, 0.34, 0.56],
  ];

  function yesillik() {
    for (let li = 0; li < YAKA_YAPRAK.length; li++) {
      const [a, Lf, Wf, y0, bend] = YAKA_YAPRAK[li];
      const ca = Math.cos(a), sa = Math.sin(a);
      const Bx = 0.24 * ca, By = y0, Bz = 0.24 * sa;
      const NU = 36;
      for (let j = 0; j < NU; j++) {
        const s = j / (NU - 1);
        const cx = Bx + ca * (0.48 * s + bend * s * s) * Lf;
        const cy = By + (0.86 * s - 0.24 * s * s * s) * Lf;
        const cz = Bz + sa * (0.48 * s + bend * s * s) * Lf;
        const w = Wf * Math.pow(Math.sin(PI * Math.pow(s, 0.68)), 0.82);
        const nc = Math.max(2, Math.round(2.4 * w / 0.022));
        for (let c = 0; c < nc; c++) {
          const v = nc === 1 ? 0 : -1 + 2 * c / (nc - 1);
          setc(YESIL_KOYU);
          mixc(YESIL_ACIK, Math.abs(v) < 0.18 ? 0.8 : 0.22 + 0.35 * s);
          const k = 0.85 + 0.25 * (1 - Math.abs(v));
          pt(cx - sa * v * w, cy + v * v * w * 0.35, cz + ca * v * w, cr * k, cg * k, cb * k, 0.022, 0, 0);
        }
      }
    }
    const OKAL = [
      [-1.08, 1.05, 0.20, 0.11], [ 1.10, 1.02, 0.20, 0.11],
      [-0.95, 1.52, -0.06, 0.10], [ 0.96, 1.48, -0.06, 0.10],
      [-0.78, 2.02, -0.25, 0.09], [ 0.80, 2.00, -0.25, 0.09],
      [-0.28, 2.26, -0.35, 0.09], [ 0.30, 2.26, -0.35, 0.09],
      [-0.24, 0.72,  0.68, 0.09], [ 0.26, 0.70,  0.68, 0.09],
      [-0.82, 0.72,  0.50, 0.09], [ 0.84, 0.70,  0.50, 0.09],
    ];
    for (const [bx, by, bz, br] of OKAL) {
      for (let i = 0; i < 64; i++) {
        const yy = 1 - 2 * (i + 0.5) / 64, rr = Math.sqrt(1 - yy * yy), an = i * 2.39996;
        const x = Math.cos(an) * rr, z = Math.sin(an) * rr;
        setc(YESIL_KOYU); mixc(YESIL_ACIK, clamp01(yy * 0.6 + z * 0.5 + 0.25) * 0.85);
        const k = 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(i * 1.7));
        pt(bx + x * br, by + yy * br, bz + z * br, cr * k, cg * k, cb * k, 0.022, 0, 0);
      }
    }
  }

  function gypsophila(t) {
    for (let c = 0; c < 18; c++) {
      const a = lerp(-0.2 * PI, 1.2 * PI, c / 17);
      const rad = 0.85 + 0.42 * hh(c * 11 + 1);
      const x = Math.cos(a) * rad, y = 1.25 + Math.sin(a) * rad * 0.8 + (hh(c * 11 + 2) - 0.5) * 0.3;
      const z = -0.15 + hh(c * 11 + 3) * 0.65;
      for (let i = 0; i < 20; i++) {
        const yy = 1 - 2 * (i + 0.5) / 20, rr = Math.sqrt(1 - yy * yy), an = i * 2.39996;
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 3 + c * 7 + i), 10);
        const k = 0.7 + tw * 0.7;
        pt(x + Math.cos(an) * rr * 0.055, y + yy * 0.045, z + Math.sin(an) * rr * 0.055, 0.95 * k, 0.92 * k, 0.95 * k, 0.014, 0, 0);
      }
    }
  }

  function toz(t) {
    for (let i = 0; i < 260; i++) {
      const x = (hh(i * 3 + 1) - 0.5) * 6.5, z = (hh(i * 3 + 2) - 0.5) * 5.2;
      const y = ((hh(i * 3 + 3) * 6.5 + t * 0.05) % 6.5) - 2.6;
      const k = 0.28 + 0.26 * Math.sin(t + i);
      pt(x + 0.1 * Math.sin(t * 0.3 + i), y, z, TH.orta[0] * k, TH.orta[1] * k, TH.orta[2] * k, 0.013, 0, 0);
    }
  }

  // Dokununca buketten saçılan yumuşak parıltılar
  const KIVILCIM = [];
  let dokunusNabiz = 0;
  function kivilcimSac(saat) {
    dokunusNabiz = 1;
    for (let i = 0; i < 36; i++) {
      const a = Math.random() * TAU, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u);
      const sp = 0.45 + Math.random() * 0.9;
      KIVILCIM.push({
        t0: saat,
        x: (Math.random() - 0.5) * 0.8,
        y: 1.15 + (Math.random() - 0.5) * 0.9,
        z: 0.35 + (Math.random() - 0.5) * 0.5,
        vx: Math.cos(a) * r * sp,
        vy: Math.abs(u) * sp * 0.8 + 0.25,
        vz: Math.sin(a) * r * sp,
        s: 0.018 + Math.random() * 0.022,
      });
    }
    if (KIVILCIM.length > 180) KIVILCIM.splice(0, KIVILCIM.length - 180);
  }
  function kivilcimCiz(saat) {
    for (let i = KIVILCIM.length - 1; i >= 0; i--) {
      const k = KIVILCIM[i], dt = saat - k.t0;
      if (dt > 1.8) { KIVILCIM.splice(i, 1); continue; }
      const p = dt / 1.8, fade = Math.sin(p * PI);
      const x = k.x + k.vx * dt * (1 - 0.3 * p);
      const y = k.y + k.vy * dt - 0.12 * dt * dt;
      const z = k.z + k.vz * dt * (1 - 0.3 * p);
      pt(x, y, z, TH.uc[0] * fade * 1.4, TH.uc[1] * fade * 1.4, TH.uc[2] * fade * 1.4, k.s * (0.6 + 0.6 * fade), 0, 0);
    }
  }

  // ---------------------------------------------------------------
  //  Düşen yapraklar (ayrı geçiş, yumuşak kenar + alan derinliği)
  // ---------------------------------------------------------------
  const PG = new Float32Array(80 * STR);
  let pN = 0;
  function yapraklar(t, adet, fade) {
    pN = 0;
    for (let i = 0; i < 56; i++) {
      const o = clamp01(adet - i) * fade;
      if (o <= 0) break;
      const h1 = hh(i * 7 + 1), h2 = hh(i * 7 + 2), h3 = hh(i * 7 + 3), h4 = hh(i * 7 + 4);
      const sp = 0.20 + 0.24 * h3;
      const y = 3.6 - ((t * sp + h4 * 7.2) % 7.2);
      const x = (h1 - 0.5) * 5.6 + 0.35 * Math.sin(t * 0.7 + h2 * 20);
      const z = (h2 - 0.5) * 4.6 + 0.4 + 0.25 * Math.cos(t * 0.6 + h1 * 15);
      setc(TH.yaprakA); mixc(TH.yaprakB, h3);
      const fl = 0.75 + 0.25 * Math.sin(t * 2 + h1 * 30);
      const q = pN * STR;
      PG[q] = x; PG[q + 1] = y; PG[q + 2] = z;
      PG[q + 3] = cr * fl; PG[q + 4] = cg * fl; PG[q + 5] = cb * fl;
      PG[q + 6] = 0.065 + 0.065 * h4; PG[q + 7] = o * 0.88; PG[q + 8] = h1 * 6 + t * (h2 - 0.5) * 2.5;
      pN++;
    }
  }

  // ---------------------------------------------------------------
  //  Zaman çizelgesi — TEK SEFERLİK, başa dönmez, sonda kalır!
  // ---------------------------------------------------------------
  const tetiklendi = new Set();
  function birKez(anahtar, fn) {
    if (tetiklendi.has(anahtar)) return;
    tetiklendi.add(anahtar);
    fn();
  }

  function sesOlaylari(t) {
    if (t >= 0.7) birKez("ilk", () => Ses.ilkCicek());
    if (t >= 4.5) birKez("esinti", () => Ses.gecisEsinti());
    if (t >= 6.9) birKez("kurdele", () => Ses.kurdele());
    if (t >= 7.9) birKez("etiket", () => Ses.etiket());
    for (let i = 1; i < CICEKLER.length; i++) {
      if (t >= 8.2 + (i - 1) * 0.5) birKez("cicek" + i, () => Ses.cicekAcilis(i));
    }
    if (t >= 15.8) birKez("final", () => Ses.finalAkor());
  }

  function sahneyiKur(t) {
    gN = 0;
    A_fade = 1;

    // ---- çiçekler (başa dönme yok — açılınca sonsuza dek açık kalır) ----
    CICEKLER.forEach((f, i) => {
      const tip = f.t;
      let ain, bloom, sc;
      if (i === 0) {
        ain = clamp01(t / 1.4);
        bloom = 0.04 + 0.96 * eio(sst(0.3, 4.0, t));
        sc = f.s;
      } else {
        const t0 = 8.2 + (i - 1) * 0.5;
        ain = clamp01((t - t0) / 1.0);
        bloom = sst(t0 + 0.3, t0 + 2.6, t) * (f.gonca ? 0.25 : 0.92);
        sc = f.s * (0.35 + 0.65 * eob(clamp01((t - t0) / 1.6)));
      }
      if (ain <= 0) return;
      const d = i === 0 ? [0, 0.38, 0.92] : yonHesapla(f.p, tip);
      A_in = ain; A_spread = 1.0;
      A_cx = f.p[0]; A_cy = f.p[1]; A_cz = f.p[2];
      sid = 300000 + i * 40000;
      sap(f.p[0], f.p[1], f.p[2]);
      sid = 300000 + i * 40000 + 4000;
      setFrame(f.p[0], f.p[1], f.p[2], d[0], d[1], d[2], i * 1.15, sc);
      const dens = i === 0 ? 1.35 : 0.92;
      if (tip === "L") lilyum(bloom, sc, dens, i * 5); else lale(bloom, sc, dens, i * 5);
    });

    A_cx = 0; A_cy = 0.4; A_cz = 0;

    // ---- ambalaj, yeşillik, kurdele, "Petek için" etiketi ----
    A_in = clamp01((t - 5.2) / 3.0); A_spread = 0.9;
    if (A_in > 0) { sid = 1000000; ambalaj(t); }
    A_in = clamp01((t - 6.0) / 2.6); A_spread = 0.9;
    if (A_in > 0) { sid = 2000000; yesillik(); }
    A_in = clamp01((t - 9.0) / 2.0);
    if (A_in > 0) { sid = 2500000; gypsophila(t); }
    A_in = clamp01((t - 6.8) / 1.8); A_spread = 0.85; A_cy = KY;
    if (A_in > 0) { sid = 3000000; kurdele(t); }
    A_in = clamp01((t - 7.8) / 1.6); A_spread = 0.7;
    if (A_in > 0) { sid = 3500000; etiket(); }

    // ---- ortam tozu ve dokunma kıvılcımları ----
    A_in = 1; A_fade = sst(0, 2, t);
    sid = 4000000; toz(t);
    A_fade = 1;
    sid = 4500000; kivilcimCiz(t);

    // ---- düşen yapraklar ----
    yapraklar(t, 12 + 40 * sst(8, 14, t), sst(0, 1.5, t));
  }

  // ---------------------------------------------------------------
  //  Kamera (tam ekran mobil & masaüstü uyumlu, sonda sabit kalır)
  // ---------------------------------------------------------------
  const FOV = 36 * PI / 180;
  let kullaniciYaw = 0, kullaniciPitch = 0, hizYaw = 0, suruklen = false;

  function kamera(t, aspect) {
    const tf = Math.tan(FOV / 2);
    // geniş plan — bütün buket (tam ekranda üst/alt yazılar için dengeli çerçeve)
    const Dw = Math.max(5.75 / 2 / tf, 3.65 / 2 / tf / aspect);
    const yaw = 0.22 * Math.sin((t - 7) * 0.30) + kullaniciYaw;
    const pit = 0.10 + kullaniciPitch;
    const wT = [0.02, 0.34, 0];
    const wE = [wT[0] + Math.sin(yaw) * Math.cos(pit) * Dw, wT[1] + Math.sin(pit) * Dw, wT[2] + Math.cos(yaw) * Math.cos(pit) * Dw];

    // yakın plan — kahraman lilyum (ilk 4.3 sn)
    const f = CICEKLER[0];
    const d = [0, 0.38, 0.92];
    const off = 0.14 * f.s;
    const cT = [f.p[0] + d[0] * off, f.p[1] + d[1] * off, f.p[2] + d[2] * off];
    let cd = [0, 0.52, 0.854];
    const cy = 0.22 * Math.sin(t * 0.45) + kullaniciYaw * 0.6;
    cd = [Math.sin(cy) * cd[2], cd[1] + kullaniciPitch * 0.5, Math.cos(cy) * cd[2]];
    const cl = Math.hypot(cd[0], cd[1], cd[2]);
    const Dc = 1.82 * f.s * Math.max(1, 0.68 / aspect) * (1 + 0.05 * Math.sin(t * 0.6));
    const cE = [cT[0] + cd[0] / cl * Dc, cT[1] + cd[1] / cl * Dc, cT[2] + cd[2] / cl * Dc];

    // Sadece bir kez yakın plandan geniş plana geçer ve orada kalır
    const m = eio(sst(4.3, 7.9, t));
    const E = [lerp(cE[0], wE[0], m), lerp(cE[1], wE[1], m), lerp(cE[2], wE[2], m)];
    const Tg = [lerp(cT[0], wT[0], m), lerp(cT[1], wT[1], m), lerp(cT[2], wT[2], m)];
    return { E, Tg, odak: Math.hypot(E[0] - Tg[0], E[1] - Tg[1], E[2] - Tg[2]) };
  }

  function perspektif(fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
  }
  function bak(e, c) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = zz, xy = 0, xz = -zx;
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
  }
  function carp(a, b) {
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
      o[i * 4 + j] = s;
    }
    return o;
  }

  // ---------------------------------------------------------------
  //  WebGL: gölgelendiriciler
  // ---------------------------------------------------------------
  const VS_NOKTA = `
attribute vec3 aPos; attribute vec3 aCol; attribute float aSize; attribute float aGlyph; attribute float aRot;
uniform mat4 uVP; uniform float uFocal; uniform float uMaxPt; uniform float uFocus;
varying vec3 vCol; varying float vGlyph; varying float vRot; varying float vSoft;
void main(){
  vec4 c = uVP * vec4(aPos, 1.0);
  gl_Position = c;
  float w = max(c.w, 0.02);
  float px = aSize * uFocal / w;
  float fog = clamp(1.3 - 0.3 * w / uFocus, 0.45, 1.0);
  vSoft = 0.15;
#ifdef YAPRAK
  float bl = clamp(abs(w - uFocus) / (uFocus * 0.8), 0.0, 1.0);
  vSoft = 0.18 + 0.75 * bl; px *= 1.0 + 0.8 * bl; fog = 1.0;
#endif
  gl_PointSize = clamp(px, 1.0, uMaxPt);
  vCol = aCol * fog; vGlyph = aGlyph; vRot = aRot;
}`;
  const FS_HARF = `
precision mediump float;
uniform sampler2D uAtlas; uniform float uCols;
varying vec3 vCol; varying float vGlyph; varying float vRot; varying float vSoft;
void main(){
  vec2 p = gl_PointCoord - 0.5;
  float cs = cos(vRot), sn = sin(vRot);
  p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y);
  float a;
  if (vGlyph < 0.5) {
    a = 1.0 - smoothstep(0.28, 0.5, length(p));
  } else {
    vec2 q = p + 0.5;
    if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) discard;
    float gi = vGlyph;
    vec2 cell = vec2(mod(gi, uCols), floor(gi / uCols));
    a = texture2D(uAtlas, (cell + q) / uCols).a;
  }
  if (a < 0.36) discard;
  gl_FragColor = vec4(vCol * a, 1.0);
}`;
  const FS_YAPRAK = `
precision mediump float;
varying vec3 vCol; varying float vGlyph; varying float vRot; varying float vSoft;
void main(){
  vec2 p = gl_PointCoord - 0.5;
  float cs = cos(vRot), sn = sin(vRot);
  p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y);
  float w = 0.2 + 0.16 * (p.y + 0.5);
  float d = length(vec2(p.x / w, p.y / 0.46));
  float a = (1.0 - smoothstep(1.0 - vSoft, 1.0, d)) * vGlyph;
  if (a < 0.01) discard;
  vec3 col = vCol * (0.8 + 0.4 * (0.5 - p.y)) * (1.0 - 0.15 * abs(p.x) / w);
  gl_FragColor = vec4(col, a);
}`;
  const VS_DORTGEN = `attribute vec2 aP; varying vec2 vUv; void main(){ vUv = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }`;
  const FS_PARLAK = `
precision mediump float; varying vec2 vUv; uniform sampler2D uT; uniform float uTh;
void main(){ vec3 c = texture2D(uT, vUv).rgb; float m = max(c.r, max(c.g, c.b));
  gl_FragColor = vec4(c * smoothstep(uTh, uTh + 0.35, m), 1.0); }`;
  const FS_BULANIK = `
precision mediump float; varying vec2 vUv; uniform sampler2D uT; uniform vec2 uD;
void main(){
  vec3 c = texture2D(uT, vUv).rgb * 0.227027;
  c += (texture2D(uT, vUv + uD * 1.3846).rgb + texture2D(uT, vUv - uD * 1.3846).rgb) * 0.3162162;
  c += (texture2D(uT, vUv + uD * 3.2308).rgb + texture2D(uT, vUv - uD * 3.2308).rgb) * 0.0702703;
  gl_FragColor = vec4(c, 1.0); }`;
  const FS_BIRLES = `
precision mediump float; varying vec2 vUv;
uniform sampler2D uScene; uniform sampler2D uB1; uniform sampler2D uB2;
uniform float uK1; uniform float uK2; uniform float uTime; uniform vec3 uBg; uniform vec2 uRes;
void main(){
  vec3 s = texture2D(uScene, vUv).rgb;
  vec3 b = texture2D(uB1, vUv).rgb * uK1 + texture2D(uB2, vUv).rgb * uK2;
  vec2 d = (vUv - vec2(0.5, 0.53)) * vec2(uRes.x / uRes.y, 1.0);
  float r = length(d);
  vec3 bg = uBg * (1.0 - smoothstep(0.0, 0.85, r)) + uBg * 0.18;
  vec3 c = s + b + bg;
  c *= 1.0 - 0.38 * smoothstep(0.5, 1.15, r);
  float n = fract(sin(dot(gl_FragCoord.xy + uTime * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
  c += (n - 0.5) * 0.018;
  gl_FragColor = vec4(c, 1.0);
}`;

  // ---------------------------------------------------------------
  //  WebGL kurulumu
  // ---------------------------------------------------------------
  const cv = document.getElementById("gl");
  const gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" });
  if (!gl) { document.getElementById("hata").hidden = false; return; }

  function derle(tip, kaynak) {
    const s = gl.createShader(tip);
    gl.shaderSource(s, kaynak); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, derle(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, derle(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, a = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
    return { p, u, a };
  }
  const prHarf   = program(VS_NOKTA, FS_HARF);
  const prYaprak = program("#define YAPRAK\n" + VS_NOKTA, FS_YAPRAK);
  const prParlak = program(VS_DORTGEN, FS_PARLAK);
  const prBulan  = program(VS_DORTGEN, FS_BULANIK);
  const prBirles = program(VS_DORTGEN, FS_BIRLES);

  const vboNokta = gl.createBuffer(), vboYaprak = gl.createBuffer(), vboDortgen = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vboDortgen);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const atlasTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, atlasTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasOlustur());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const maxPt = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] || 64;
  const maxAttr = gl.getParameter(gl.MAX_VERTEX_ATTRIBS);

  function hedef(w, h, derinlik) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    let rb = null;
    if (derinlik) {
      rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    }
    return { fb, tex, rb, w, h };
  }
  function hedefSil(h) { if (!h) return; gl.deleteTexture(h.tex); gl.deleteFramebuffer(h.fb); if (h.rb) gl.deleteRenderbuffer(h.rb); }

  let W = 1, H = 1, S = null, H1 = null, H2 = null, Q1 = null, Q2 = null;
  const cerceve = document.getElementById("cerceve");
  function boyutla() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = cv.getBoundingClientRect();
    const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    const refW = Math.min(cerceve.clientWidth, cerceve.clientHeight * 9 / 16);
    cerceve.style.setProperty("--fw", (Math.max(320, refW) / 100) + "px");
    if (w === W && h === H && S) return;
    W = w; H = h; cv.width = w; cv.height = h;
    [S, H1, H2, Q1, Q2].forEach(hedefSil);
    S = hedef(w, h, true);
    H1 = hedef(w >> 1, h >> 1); H2 = hedef(w >> 1, h >> 1);
    Q1 = hedef(w >> 2, h >> 2); Q2 = hedef(w >> 2, h >> 2);
  }
  window.addEventListener("resize", boyutla);

  function attrKapat() { for (let i = 0; i < maxAttr; i++) gl.disableVertexAttribArray(i); }
  function noktaBagla(pr, vbo) {
    attrKapat();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    const st = STR * 4, a = pr.a;
    const en = (loc, n, off) => { if (loc === undefined || loc < 0) return; gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, st, off); };
    en(a.aPos, 3, 0); en(a.aCol, 3, 12); en(a.aSize, 1, 24); en(a.aGlyph, 1, 28); en(a.aRot, 1, 32);
  }
  function dortgen(pr, hedefFb, w, h) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, hedefFb ? hedefFb.fb : null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(pr.p);
    attrKapat();
    gl.bindBuffer(gl.ARRAY_BUFFER, vboDortgen);
    gl.enableVertexAttribArray(pr.a.aP);
    gl.vertexAttribPointer(pr.a.aP, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function bulanik(kaynak, hedefFb, dx, dy) {
    gl.useProgram(prBulan.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, kaynak.tex);
    gl.uniform1i(prBulan.u.uT, 0);
    gl.uniform2f(prBulan.u.uD, dx / kaynak.w, dy / kaynak.h);
    dortgen(prBulan, hedefFb, hedefFb.w, hedefFb.h);
  }

  function ciz(t) {
    boyutla();
    const asp = W / H;
    const cam = kamera(t, asp);
    const VP = carp(perspektif(FOV, asp, 0.05, 60), bak(cam.E, cam.Tg));
    const focal = (H / 2) / Math.tan(FOV / 2);

    // 1) sahne
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);

    gl.useProgram(prHarf.p);
    gl.uniformMatrix4fv(prHarf.u.uVP, false, VP);
    gl.uniform1f(prHarf.u.uFocal, focal);
    gl.uniform1f(prHarf.u.uMaxPt, maxPt);
    gl.uniform1f(prHarf.u.uFocus, cam.odak);
    gl.uniform1f(prHarf.u.uCols, ATLAS_KOL);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.uniform1i(prHarf.u.uAtlas, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, vboNokta);
    gl.bufferData(gl.ARRAY_BUFFER, G.subarray(0, gN * STR), gl.DYNAMIC_DRAW);
    noktaBagla(prHarf, vboNokta);
    gl.drawArrays(gl.POINTS, 0, gN);

    if (pN > 0) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.useProgram(prYaprak.p);
      gl.uniformMatrix4fv(prYaprak.u.uVP, false, VP);
      gl.uniform1f(prYaprak.u.uFocal, focal);
      gl.uniform1f(prYaprak.u.uMaxPt, maxPt);
      gl.uniform1f(prYaprak.u.uFocus, cam.odak);
      gl.bindBuffer(gl.ARRAY_BUFFER, vboYaprak);
      gl.bufferData(gl.ARRAY_BUFFER, PG.subarray(0, pN * STR), gl.DYNAMIC_DRAW);
      noktaBagla(prYaprak, vboYaprak);
      gl.drawArrays(gl.POINTS, 0, pN);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    gl.disable(gl.DEPTH_TEST);

    // 2) parlama (bloom)
    gl.useProgram(prParlak.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.tex);
    gl.uniform1i(prParlak.u.uT, 0);
    gl.uniform1f(prParlak.u.uTh, 0.42);
    dortgen(prParlak, H1, H1.w, H1.h);
    bulanik(H1, H2, 1, 0); bulanik(H2, H1, 0, 1);
    bulanik(H1, Q1, 2, 0); bulanik(Q1, Q2, 0, 1.5);
    bulanik(Q2, Q1, 2.5, 0); bulanik(Q1, Q2, 0, 2.5);

    // 3) birleştir
    const guc = 0.9 + 0.38 * sst(14.5, 16.5, t) + 0.1 * Math.sin(t * 1.3) + dokunusNabiz * 0.45;
    gl.useProgram(prBirles.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.tex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, H1.tex);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, Q2.tex);
    gl.uniform1i(prBirles.u.uScene, 0); gl.uniform1i(prBirles.u.uB1, 1); gl.uniform1i(prBirles.u.uB2, 2);
    gl.uniform1f(prBirles.u.uK1, 0.85 * guc); gl.uniform1f(prBirles.u.uK2, 1.2 * guc);
    gl.uniform1f(prBirles.u.uTime, t);
    gl.uniform3f(prBirles.u.uBg, TH.zemin[0], TH.zemin[1], TH.zemin[2]);
    gl.uniform2f(prBirles.u.uRes, W, H);
    dortgen(prBirles, null, W, H);
    gl.activeTexture(gl.TEXTURE0);
  }

  // ---------------------------------------------------------------
  //  Daktilo yazıları (üst yazı geçişte, alt yazı sonda kalıcı!)
  // ---------------------------------------------------------------
  const ustYazi = document.getElementById("ustYazi");
  const altYazi = document.getElementById("altYazi");
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let sonUst = "", sonAlt = "", sonUstN = 0, sonAltN = 0;

  function daktilo(metin, t0, t, cps, kalp) {
    if (t < t0) return { html: "", n: 0 };
    const toplam = Array.from(metin);
    const n = Math.floor(clamp01((t - t0) * cps / toplam.length) * toplam.length);
    const bitti = n >= toplam.length;
    const imlecGoster = !bitti || (!kalp && t < t0 + toplam.length / cps + 0.8 && (t * 2 % 2) < 1.2);
    let html = esc(toplam.slice(0, n).join(""));
    if (bitti && kalp) html += '<span class="kalp">♥</span>';
    if (imlecGoster) html += '<span class="imlec">|</span>';
    return { html, n };
  }

  function yazilar(t) {
    const u = daktilo(ACILIS, 5.2, t, 17, false);
    if (u.n > sonUstN && u.n % 2 === 1) Ses.daktilo();
    sonUstN = u.n;
    if (u.html !== sonUst) { ustYazi.innerHTML = u.html; sonUst = u.html; }
    ustYazi.style.opacity = (1 - sst(13.4, 14.4, t)).toFixed(3);

    const a = daktilo(KAPANIS, 15.8, t, 13, true);
    if (a.n > sonAltN && a.n % 2 === 1) Ses.daktilo();
    sonAltN = a.n;
    if (a.html !== sonAlt) { altYazi.innerHTML = a.html; sonAlt = a.html; }
    altYazi.style.opacity = "1";
  }

  document.getElementById("imza").textContent = IMZA;

  // ---------------------------------------------------------------
  //  Ses aç/kapa düğmesi
  // ---------------------------------------------------------------
  const sesDugme = document.getElementById("sesDugme");
  function sesDugmeGuncelle() {
    sesDugme.textContent = sesAcik ? "ses açık" : "ses kapalı";
  }
  sesDugmeGuncelle();
  sesDugme.addEventListener("pointerdown", e => e.stopPropagation());
  sesDugme.addEventListener("click", e => {
    e.stopPropagation();
    Ses.sesDurumu(!sesAcik);
    if (MUZIK) muzik.muted = !sesAcik;
    sesDugmeGuncelle();
  });

  // ---------------------------------------------------------------
  //  Dokunma ile döndürme + tıklayınca ses ve parıltı
  // ---------------------------------------------------------------
  const sahne = document.getElementById("sahne");
  let sx = 0, sy = 0, sonX = 0, toplamHareket = 0, aciBirikim = 0, sonSaat = 0;

  sahne.addEventListener("pointerdown", e => {
    if (e.target === sesDugme) return;
    suruklen = true;
    sx = sonX = e.clientX;
    sy = e.clientY;
    toplamHareket = 0;
    sahne.setPointerCapture(e.pointerId);
  });

  sahne.addEventListener("pointermove", e => {
    if (!suruklen) return;
    const dx = e.clientX - sonX;
    const dy = e.clientY - sy;
    sonX = e.clientX;
    sy = e.clientY;
    toplamHareket += Math.hypot(dx, dy);
    hizYaw = dx * 0.008;
    kullaniciYaw += hizYaw;
    kullaniciPitch = Math.max(-0.35, Math.min(0.45, kullaniciPitch + dy * 0.003));
    aciBirikim += Math.abs(hizYaw);
    if (aciBirikim > 0.55) {
      aciBirikim = 0;
      Ses.dondurmeTini();
    }
  });

  const birak = () => {
    if (suruklen && toplamHareket < 12 && baslangic !== null) {
      Ses.dokunusParilti();
      kivilcimSac(sonSaat);
    }
    suruklen = false;
  };
  sahne.addEventListener("pointerup", birak);
  sahne.addEventListener("pointercancel", () => (suruklen = false));

  // ---------------------------------------------------------------
  //  Açılış ekranı + müzik + ana döngü
  // ---------------------------------------------------------------
  const giris = document.getElementById("giris");
  const girisYazi = document.getElementById("girisYazi");
  const girisDugme = document.getElementById("girisDugme");
  const sabitT = Q.has("t") ? parseFloat(Q.get("t")) : null;      // test için: ?t=18
  let baslangic = null;
  const muzik = new Audio();
  muzik.loop = true;
  muzik.preload = "auto";
  if (MUZIK) muzik.src = MUZIK;

  function basla() {
    if (baslangic !== null) return;
    baslangic = performance.now();
    giris.classList.add("gizli");
    sesDugme.classList.add("gorunur");
    Ses.acilisDokunus();
    if (MUZIK) {
      muzik.volume = 0.65;
      muzik.muted = !sesAcik;
      muzik.play().catch(() => {});
    }
  }

  if (sabitT !== null || Q.has("hemen")) {
    giris.classList.add("gizli");
    sesDugme.classList.add("gorunur");
    baslangic = performance.now();
  } else {
    const harfler = Array.from(GIRIS);
    const g0 = performance.now();
    (function girisDongu() {
      if (baslangic !== null) return;
      const e = (performance.now() - g0) / 1000;
      const n = Math.min(harfler.length, Math.floor(Math.max(0, e - 0.5) * 14));
      const bitti = n >= harfler.length;
      girisYazi.innerHTML = esc(harfler.slice(0, n).join("")) + (!bitti ? "|" : "");
      if (bitti) { girisDugme.style.opacity = ""; girisDugme.classList.add("hazir"); }
      requestAnimationFrame(girisDongu);
    })();
    giris.addEventListener("click", basla);
    giris.addEventListener("touchend", e => { e.preventDefault(); basla(); });
  }

  boyutla();
  function kare(now) {
    requestAnimationFrame(kare);
    if (baslangic === null) return;
    const t = sabitT !== null ? sabitT : (now - baslangic) / 1000;
    sonSaat = t;
    if (!suruklen) {
      kullaniciYaw += hizYaw; hizYaw *= 0.93;
      kullaniciYaw *= 0.985; kullaniciPitch *= 0.985;
    }
    dokunusNabiz *= 0.92;
    if (sabitT === null) sesOlaylari(t);
    sahneyiKur(t);
    ciz(t);
    yazilar(t);
  }
  requestAnimationFrame(kare);
})();
