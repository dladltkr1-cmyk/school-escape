/* =========================================================
   텍스처: 그림 파일(assets/)이 있으면 그걸 쓰고,
   없으면 코드로 그린 임시 그림을 씁니다.
   ========================================================= */
(function () {
  const T = {};
  const rand = (a, b) => a + Math.random() * (b - a);

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function toTex(c, repeat) {
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return t;
  }
  function noise(ctx, w, h, amt, alpha) {
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * amt;
      d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.9;
      if (alpha) d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  T.makeCanvas = makeCanvas;
  T.toTex = toTex;

  /* ---------- 벽 ---------- */
  T.wall = function (top, bottom, sunny=false) {
    const c = makeCanvas(256, 384), x = c.getContext('2d');
    x.fillStyle = top || '#d9d2b8'; x.fillRect(0, 0, 256, 384);
    // 아래쪽 걸레받이/징두리 판
    x.fillStyle = bottom || '#5e7f63'; x.fillRect(0, 250, 256, 134);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 246, 256, 6);
    x.fillStyle = '#3a3a32'; x.fillRect(0, 366, 256, 18);
    if(sunny){
      x.fillStyle='#edc182'; x.fillRect(0,240,256,7);
      x.fillStyle='#fff7d3'; x.fillRect(0,239,256,2);
      x.fillStyle='#397478'; x.fillRect(0,368,256,16);
      x.fillStyle='#35797946';
      for(let u=0;u<256;u+=32)x.fillRect(u,251,1,115);
      const g=x.createLinearGradient(0,0,0,384);
      g.addColorStop(0,'#30648325'); g.addColorStop(.23,'#30648300');
      g.addColorStop(.8,'#30648300');g.addColorStop(1,'#13486145');
      x.fillStyle=g;x.fillRect(0,0,256,384);
    } else for (let i = 0; i < 10; i++) {
      x.fillStyle = `rgba(80,60,20,${rand(0.02, 0.07)})`;
      x.beginPath(); x.ellipse(rand(0, 256), rand(0, 240), rand(10, 50), rand(8, 40), 0, 0, 7); x.fill();
    }
    noise(x, 256, 384, 18);
    return toTex(c, true);
  };

  /* ---------- 바닥 ---------- */
  T.floor = function (kind) {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    if (kind === 'wood' || kind === 'gym') {
      const base = kind === 'gym' ? [214, 170, 110] : [150, 105, 62];
      for (let i = 0; i < 8; i++) {
        const v = rand(-18, 18);
        x.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v * 0.7})`;
        x.fillRect(0, i * 32, 256, 32);
        x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, i * 32, 256, 2);
        x.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32);
      }
    } else if (kind === 'lab' || kind === 'nurse') {
      const a = kind === 'lab' ? ['#c9cdc6', '#8b948e'] : ['#e8ecea', '#cfd8d6'];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        x.fillStyle = (i + j) % 2 ? a[0] : a[1]; x.fillRect(i * 64, j * 64, 64, 64);
      }
    } else if (kind === 'carpet') {
      x.fillStyle = '#3b4f78'; x.fillRect(0, 0, 256, 256);
    } else if (kind === 'carpetRed') {
      x.fillStyle = '#7a3440'; x.fillRect(0, 0, 256, 256);
    } else if (kind === 'office') {
      x.fillStyle = '#5b5e62'; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.strokeRect(1, 1, 254, 254);
    } else if (kind === 'stone') {
      x.fillStyle = '#8c8a84'; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${rand(0, 255) | 0},${rand(0, 255) | 0},${rand(0, 255) | 0},.15)`; x.fillRect(rand(0, 256), rand(0, 256), 3, 3); }
      x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; x.strokeRect(0, 0, 256, 256);
    } else { // 복도: 테라초(인조석)
      x.fillStyle = '#b7b4a8'; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) {
        const g = rand(60, 230) | 0;
        x.fillStyle = `rgba(${g},${g - 10},${g - 20},.5)`; x.fillRect(rand(0, 256), rand(0, 256), rand(1, 4), rand(1, 4));
      }
      x.fillStyle = 'rgba(40,40,30,.5)'; x.fillRect(0, 0, 256, 3); x.fillRect(0, 0, 3, 256);
    }
    noise(x, 256, 256, kind === 'carpet' || kind === 'carpetRed' ? 30 : 14);
    return toTex(c, true);
  };

  T.ceiling = function () {
    const c = makeCanvas(128, 128), x = c.getContext('2d');
    x.fillStyle = '#cfccc2'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(60,60,50,.25)'; x.fillRect(rand(0, 128), rand(0, 128), 1.5, 1.5); }
    x.strokeStyle = '#8f8b80'; x.lineWidth = 3; x.strokeRect(0, 0, 128, 128);
    noise(x, 128, 128, 10);
    return toTex(c, true);
  };

  /* ---------- 문 (미닫이) ---------- */
  T.door = function (locked) {
    const c = makeCanvas(128, 256), x = c.getContext('2d');
    x.fillStyle = '#8a6440'; x.fillRect(0, 0, 128, 256);
    x.fillStyle = '#6d4c2f'; x.fillRect(6, 6, 116, 244);
    x.fillStyle = '#8a6440'; x.fillRect(12, 12, 104, 232);
    // 유리창
    x.fillStyle = '#1b2228'; x.fillRect(22, 26, 84, 70);
    x.strokeStyle = '#c9c2a8'; x.lineWidth = 3; x.strokeRect(22, 26, 84, 70);
    x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(26, 30, 30, 62);
    // 손잡이
    x.fillStyle = '#444'; x.fillRect(96, 130, 10, 30);
    if (locked) {
      x.fillStyle = '#f2e6b0'; x.fillRect(24, 150, 58, 44);
      x.fillStyle = '#b02020'; x.font = 'bold 18px sans-serif'; x.textAlign = 'center';
      x.fillText('🔒', 53, 172); x.font = 'bold 13px sans-serif'; x.fillText('문제 풀기', 53, 189);
    }
    noise(x, 128, 256, 14);
    return toTex(c);
  };

  T.glassDoor = function () {
    const c = makeCanvas(128, 256), x = c.getContext('2d');
    x.fillStyle = '#2a3a40'; x.fillRect(0, 0, 128, 256);
    x.fillStyle = 'rgba(140,190,210,.35)'; x.fillRect(10, 10, 108, 236);
    x.fillStyle = 'rgba(255,255,255,.15)'; x.fillRect(16, 14, 20, 230);
    x.fillStyle = '#ccc'; x.fillRect(100, 110, 8, 50);
    x.fillStyle = '#ffeb7a'; x.font = 'bold 15px sans-serif'; x.textAlign = 'center';
    x.fillText('🔢 비밀번호', 64, 210);
    return toTex(c);
  };

  /* ---------- 글씨가 들어간 판 ---------- */
  T.textPlate = function (text, opt) {
    opt = opt || {};
    const w = opt.w || 256, h = opt.h || 64;
    const c = makeCanvas(w, h), x = c.getContext('2d');
    x.fillStyle = opt.bg || '#f4f1e4'; x.fillRect(0, 0, w, h);
    if (opt.border !== false) { x.strokeStyle = opt.borderColor || '#33352f'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); }
    x.fillStyle = opt.color || '#1e2a1e';
    x.font = `bold ${opt.size || 30}px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const lines = String(text).split('\n');
    lines.forEach((ln, i) => x.fillText(ln, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (opt.size || 30) * 1.2));
    if (opt.noise !== false) noise(x, w, h, 10);
    return toTex(c);
  };

  T.blackboard = function (text) {
    const c = makeCanvas(512, 200), x = c.getContext('2d');
    x.fillStyle = '#6b4a2e'; x.fillRect(0, 0, 512, 200);
    x.fillStyle = '#23443a'; x.fillRect(10, 10, 492, 170);
    for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(255,255,255,.04)'; x.fillRect(rand(10, 480), rand(10, 160), rand(30, 120), rand(4, 20)); }
    x.fillStyle = 'rgba(245,245,235,.9)';
    x.font = 'bold 40px "Malgun Gothic","Apple SD Gothic Neo",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text || '', 256, 95, 470);
    x.fillStyle = '#bba'; x.fillRect(10, 180, 492, 10);
    return toTex(c);
  };

  T.poster = function (text) {
    const hues = ['#f7d35c', '#8fd3f4', '#f4a08f', '#a6e3a1', '#d7b8f3'];
    const c = makeCanvas(160, 220), x = c.getContext('2d');
    x.fillStyle = hues[(Math.random() * hues.length) | 0]; x.fillRect(0, 0, 160, 220);
    x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(10, 10, 140, 200);
    x.fillStyle = '#222'; x.font = 'bold 21px "Malgun Gothic",sans-serif'; x.textAlign = 'center';
    const words = text.split(' '); let line = '', y = 60; const lines = [];
    words.forEach(w => { if ((line + w).length > 6) { lines.push(line); line = w + ' '; } else line += w + ' '; });
    lines.push(line);
    lines.forEach((l, i) => x.fillText(l.trim(), 80, y + i * 30));
    x.font = '40px sans-serif'; x.fillText(['📢', '⭐', '🏫', '❗', '😊'][(Math.random() * 5) | 0], 80, 185);
    noise(x, 160, 220, 16);
    return toTex(c);
  };

  T.exitSign = function () {
    const c = makeCanvas(256, 96), x = c.getContext('2d');
    x.fillStyle = '#12a150'; x.fillRect(0, 0, 256, 96);
    x.fillStyle = '#fff'; x.font = 'bold 44px "Malgun Gothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('🏃 비상구', 128, 50);
    return toTex(c);
  };

  T.books = function () {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    x.fillStyle = '#5a3d24'; x.fillRect(0, 0, 256, 256);
    for (let s = 0; s < 4; s++) {
      let px = 6;
      while (px < 250) {
        const bw = rand(8, 18), bh = rand(40, 56);
        x.fillStyle = `hsl(${rand(0, 360) | 0},${rand(30, 60) | 0}%,${rand(25, 50) | 0}%)`;
        x.fillRect(px, s * 64 + 62 - bh, bw - 1, bh);
        px += bw;
      }
      x.fillStyle = '#3b2716'; x.fillRect(0, s * 64 + 58, 256, 6);
    }
    noise(x, 256, 256, 12);
    return toTex(c);
  };

  /* ---------- 괴물용 ---------- */
  T.face = function (type) {
    const c = makeCanvas(128, 128), x = c.getContext('2d');
    const skin = type === 'teacher' ? '#e9c29a' : '#d9a67a';
    x.fillStyle = skin; x.fillRect(0, 0, 128, 128);
    x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, 100, 128, 28);
    // 눈 (안경쌤은 렌즈 뒤 작은 눈, 배구부는 부릅뜬 눈)
    if (type === 'teacher') {
      x.fillStyle = '#fff'; [40, 88].forEach(ex => { x.beginPath(); x.arc(ex, 56, 9, 0, 7); x.fill(); });
      x.fillStyle = '#111'; [40, 88].forEach(ex => { x.beginPath(); x.arc(ex + 2, 57, 4.5, 0, 7); x.fill(); });
      x.strokeStyle = '#3a2a1a'; x.lineWidth = 5; // 화난 눈썹
      x.beginPath(); x.moveTo(24, 34); x.lineTo(52, 42); x.stroke();
      x.beginPath(); x.moveTo(104, 34); x.lineTo(76, 42); x.stroke();
      // 입: 비뚤어진 미소
      x.strokeStyle = '#5a1e1e'; x.lineWidth = 5; x.beginPath(); x.moveTo(38, 96); x.quadraticCurveTo(64, 112, 92, 92); x.stroke();
    } else {
      x.fillStyle = '#fff'; [40, 88].forEach(ex => { x.beginPath(); x.ellipse(ex, 56, 13, 10, 0, 0, 7); x.fill(); });
      x.fillStyle = '#1a1a1a'; [40, 88].forEach(ex => { x.beginPath(); x.arc(ex, 56, 5, 0, 7); x.fill(); });
      x.strokeStyle = '#2a1a0a'; x.lineWidth = 6;
      x.beginPath(); x.moveTo(22, 36); x.lineTo(54, 44); x.stroke();
      x.beginPath(); x.moveTo(106, 36); x.lineTo(74, 44); x.stroke();
      // 이 드러낸 씨익 웃음
      x.fillStyle = '#5a1e1e'; x.beginPath(); x.moveTo(30, 88); x.quadraticCurveTo(64, 122, 98, 88); x.closePath(); x.fill();
      x.fillStyle = '#fff'; x.fillRect(38, 88, 52, 8);
      // 땀방울
      x.fillStyle = '#9fd8ff'; x.beginPath(); x.ellipse(110, 70, 5, 8, 0, 0, 7); x.fill();
    }
    return toTex(c);
  };

  T.jersey = function () {
    const c = makeCanvas(128, 128), x = c.getContext('2d');
    x.fillStyle = '#c8202a'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 10);
    x.font = 'bold 64px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('1', 64, 72);
    x.font = 'bold 15px "Malgun Gothic",sans-serif'; x.fillText('배구부', 64, 24);
    noise(x, 128, 128, 12);
    return toTex(c);
  };

  T.volleyball = function () {
    const c = makeCanvas(128, 64), x = c.getContext('2d');
    const cols = ['#f5d020', '#2a5bd7', '#ffffff'];
    for (let i = 0; i < 6; i++) { x.fillStyle = cols[i % 3]; x.fillRect(i * 22, 0, 22, 64); }
    return toTex(c, true);
  };

  T.speech = function (text, danger) {
    const c = makeCanvas(512, 128), x = c.getContext('2d');
    x.font = 'bold 40px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    const tw = Math.min(480, x.measureText(text).width + 50);
    const x0 = 256 - tw / 2;
    x.fillStyle = danger ? 'rgba(255,230,220,.95)' : 'rgba(255,255,245,.92)';
    x.strokeStyle = danger ? '#c22' : '#333'; x.lineWidth = 5;
    x.beginPath(); x.roundRect ? x.roundRect(x0, 10, tw, 80, 24) : x.rect(x0, 10, tw, 80); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(240, 88); x.lineTo(256, 118); x.lineTo(272, 88); x.fill();
    x.fillStyle = danger ? '#a00' : '#222'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, 256, 52);
    return toTex(c);
  };

  T.emojiSprite = function (emoji) {
    const c = makeCanvas(128, 128), x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,240,150,.9)'); g.addColorStop(1, 'rgba(255,240,150,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.font = '72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 64, 70);
    return toTex(c);
  };

  T.note = function () {
    const c = makeCanvas(128, 128), x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0, 'rgba(150,230,255,.85)'); g.addColorStop(1, 'rgba(150,230,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.save(); x.translate(64, 64); x.rotate(-0.15);
    x.fillStyle = '#fffbe0'; x.fillRect(-30, -36, 60, 72);
    x.strokeStyle = '#99a'; x.lineWidth = 2;
    for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(-22, -20 + i * 12); x.lineTo(22, -20 + i * 12); x.stroke(); }
    x.fillStyle = '#d33'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.fillText('?', 0, 10);
    x.restore();
    return toTex(c);
  };

  /* ---------- 그림 파일 불러오기 (없으면 null) ---------- */
  T.canLoadFiles = location.protocol !== 'file:';
  T.load = function (url) {
    return new Promise(resolve => {
      if (!T.canLoadFiles || !url) return resolve(null);
      new THREE.TextureLoader().load(url, tex => resolve(tex), undefined, () => resolve(null));
    });
  };

  window.TEX = T;
})();
