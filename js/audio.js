/* =========================================================
   소리: 파일 없이 코드로 만든 효과음 + 배경음악(오르골풍)
   - assets/sounds/bgm.mp3 를 설정하면 그 파일을 배경음악으로 씀
   - 괴물에게 쫓기면 음악이 빨라지고 북소리가 더해짐 (SFX.setIntensity)
   - 음량: SFX.setVolume('music'|'sfx', 0~1), 음소거: SFX.setMuted(true)
   ========================================================= */
(function () {
  const A = { ctx: null, master: null, sfx: null, musicBus: null, ready: false, humGain: null, droneGain: null, bgm: null,
    vol: { music: 0.6, sfx: 0.8, muted: false }, intensity: 0 };

  A.setDay = function (day) {
    A.day=day;
    if(A.ready)A.droneGain.gain.setTargetAtTime(day?0:.035,A.ctx.currentTime,.06);
  };
  A.init = function () {
    if (A.ready) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    A.ctx = new AC();
    A.master = A.ctx.createGain(); A.master.gain.value = A.vol.muted ? 0 : 1; A.master.connect(A.ctx.destination);
    A.sfx = A.ctx.createGain(); A.sfx.gain.value = A.vol.sfx; A.sfx.connect(A.master);
    A.musicBus = A.ctx.createGain(); A.musicBus.gain.value = A.vol.music * 0.9; A.musicBus.connect(A.master);
    A.ready = true;
    setupMusic();
    // 형광등 웅웅 소리
    const hum = A.ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 120;
    const lp = A.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
    A.humGain = A.ctx.createGain(); A.humGain.gain.value = A.day ? 0 : 0.018;
    hum.connect(lp); lp.connect(A.humGain); A.humGain.connect(A.sfx); hum.start();
    // 낮게 깔리는 으스스한 소리
    A.droneGain = A.ctx.createGain(); A.droneGain.gain.value = A.day ? 0 : 0.035; A.droneGain.connect(A.sfx);
    [55, 82.4, 110.6].forEach((f, i) => {
      const o = A.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = A.ctx.createGain(); g.gain.value = i === 2 ? 0.25 : 0.5;
      const lfo = A.ctx.createOscillator(); lfo.frequency.value = 0.07 + i * 0.05;
      const lg = A.ctx.createGain(); lg.gain.value = 0.3; lfo.connect(lg); lg.connect(g.gain); lfo.start();
      o.connect(g); g.connect(A.droneGain); o.start();
    });
    // 배경음악 파일(선택)
    if (location.protocol !== 'file:' && GAME_CONFIG.sound.useMp3) {
      const bgm = new Audio('assets/sounds/bgm.mp3'); bgm.loop = true; bgm.volume = A.vol.muted ? 0 : 0.5 * A.vol.music;
      bgm.addEventListener('canplaythrough', () => { A.bgm = bgm; A.music.stop(); if (A.bgmWanted) bgm.play().catch(() => {}); }, { once: true });
      bgm.addEventListener('error', () => {});
      bgm.load();
    }
  };
  A.playBgm = function (on) {
    A.bgmWanted = on;
    if (A.bgm) { if (on) A.bgm.play().catch(() => {}); else A.bgm.pause(); return; }
    if (on) A.music.start(); else A.music.stop();
  };

  /* ---------- 음량 ---------- */
  A.setVolume = function (kind, v) {
    A.vol[kind] = v;
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    if (kind === 'music') { A.musicBus.gain.setTargetAtTime(v * 0.9, t, 0.05); if (A.bgm) A.bgm.volume = A.vol.muted ? 0 : 0.5 * v; }
    else A.sfx.gain.setTargetAtTime(v, t, 0.05);
  };
  A.setMuted = function (m) {
    A.vol.muted = m;
    if (!A.ready) return;
    A.master.gain.setTargetAtTime(m ? 0 : 1, A.ctx.currentTime, 0.05);
    if (A.bgm) A.bgm.volume = m ? 0 : 0.5 * A.vol.music;
  };
  // 0 = 평소, 1 = 괴물에게 쫓기는 중
  A.setIntensity = function (x) { A.intensity = Math.max(0, Math.min(1, x)); };

  /* ---------- 배경음악: 오르골 아르페지오 (가단조, 무섭지만 귀엽게) ---------- */
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
  const CHORDS = [[69, 72, 76, 81], [65, 69, 72, 77], [62, 65, 69, 74], [64, 68, 71, 76]]; // Am F Dm E
  const SUNNY = [[60,64,67,74],[65,69,72,76],[64,67,72,76],[55,62,67,71]];
  const SKIP = [[2,3,-1,2,1,-1,0,1],[2,-1,1,2,3,-1,2,-1]];
  const ARP = [0, 1, 2, 3, 2, 1, 2, 1];
  // 교실 종소리를 닮은 응답 구절. 추격 중에는 원래의 빠른 음형으로 이어진다.
  const REPLY = [2, 1, 3, -1, 2, 0, 1, -1];
  const TWINKLE = [[81], [79], [77], [76], [74], [72], [71], [68]]; // 가끔 위에서 들리는 멜로디
  let delayIn = null, timer = null, step = 0, nextT = 0, chaseLvl = 0;
  function setupMusic() {
    // 메아리(딜레이)로 넓은 복도 느낌
    delayIn = A.ctx.createGain(); delayIn.gain.value = 0.32;
    const d = A.ctx.createDelay(1); d.delayTime.value = 0.37;
    const fb = A.ctx.createGain(); fb.gain.value = 0.3;
    const lp = A.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    delayIn.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(A.musicBus);
  }
  function mVoice(freq, t, dur, vol, type, wet) {
    const o = A.ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    const g = A.ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(A.musicBus); if (wet) g.connect(delayIn);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function musicBox(n, t, vol) {
    const f = mtof(n);
    mVoice(f, t, 1.5, vol, 'sine', true);
    mVoice(f * 2.004, t, 0.7, vol * 0.22, 'triangle', true);   // 오르골 쇳소리
    mVoice(f * 3.01, t, 0.25, vol * 0.06, 'sine', false);
  }
  function scheduleStep(t, dur) {
    const bar = Math.floor(step / 8) % 4, k = step % 8, ch = CHORDS[bar];
    chaseLvl += (A.intensity - chaseLvl) * 0.25;
    if(A.day){
      // 통통 튀는 장조 가락과 짧은 반주. 쫓길 때도 북소리는 넣지 않는다.
      const chord=SUNNY[bar], n=SKIP[bar%2][k];
      if(n>=0)mVoice(mtof(chord[n]),t,.58,.088,'triangle',false);
      if(k%4===0)mVoice(mtof(chord[0]-12),t,.62,.068,'sine',false);
      if(k%4===2)musicBox(chord[1]+12,t,.033);
      return;
    }
    const voice = (step % 64 >= 32 && chaseLvl < 0.2 ? REPLY : ARP)[k];
    if (voice >= 0) musicBox(ch[voice], t, (k % 4 ? 0.058 : 0.078) * (1 - chaseLvl * 0.35));
    if (k === 0) mVoice(mtof(ch[0] - 24), t, dur * 7.5, 0.07, 'sine', false);            // 낮은 베이스
    if ((k === 0 || k === 4) && Math.random() < 0.3) musicBox(TWINKLE[(bar * 2 + (k ? 1 : 0)) % TWINKLE.length][0], t + dur * 0.5, 0.04);
    if (chaseLvl > 0.05) {                                                                 // 쫓길 때: 둥둥 북 + 칙칙
      const v = chaseLvl;
      mVoice(mtof(ch[0] - 24), t, dur * 0.8, 0.11 * v, 'triangle', false);
      if (k % 2 === 0) { const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32 * v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        o.connect(g); g.connect(A.musicBus); o.start(t); o.stop(t + 0.3); }
      const s = A.ctx.createBufferSource(); s.buffer = noiseBuf(); const f = A.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
      const g2 = A.ctx.createGain(); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.05 * v, t + 0.003); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      s.connect(f); f.connect(g2); g2.connect(A.musicBus); s.start(t, Math.random() * 0.5); s.stop(t + 0.08);
    }
  }
  A.music = {
    playing: false,
    start() {
      if (!A.ready || this.playing || A.bgm) return;
      this.playing = true; step = 0; nextT = A.ctx.currentTime + 0.1;
      timer = setInterval(() => {
        if (A.ctx.state !== 'running') return;
        while (nextT < A.ctx.currentTime + 0.15) {
          const bpm = A.day ? 100 + 16 * chaseLvl : 74 + 40 * chaseLvl, dur = 60 / bpm / 2;
          scheduleStep(nextT, dur); nextT += dur; step++;
        }
        if (nextT < A.ctx.currentTime) nextT = A.ctx.currentTime + 0.05; // 탭을 다녀오면 밀린 음은 건너뜀
      }, 30);
    },
    stop() { this.playing = false; clearInterval(timer); timer = null; }
  };

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  A.tone = function (freq, dur, type, vol, when, slideTo) {
    if (!A.ready) return;
    const t = A.ctx.currentTime + (when || 0);
    const o = A.ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = A.ctx.createGain(); env(g, t, 0.01, vol || 0.2, dur);
    o.connect(g); g.connect(A.sfx); o.start(t); o.stop(t + dur + 0.05);
  };
  function noiseBuf() {
    if (A._nb) return A._nb;
    const len = A.ctx.sampleRate * 1.0, b = A.ctx.createBuffer(1, len, A.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return (A._nb = b);
  }
  A.noise = function (dur, filterType, freq, vol, when, q) {
    if (!A.ready) return;
    const t = A.ctx.currentTime + (when || 0);
    const s = A.ctx.createBufferSource(); s.buffer = noiseBuf();
    const f = A.ctx.createBiquadFilter(); f.type = filterType || 'lowpass'; f.frequency.value = freq || 800; if (q) f.Q.value = q;
    const g = A.ctx.createGain(); env(g, t, 0.005, vol || 0.2, dur);
    s.connect(f); f.connect(g); g.connect(A.sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  };

  A.step = run => A.noise(run ? 0.09 : 0.07, 'lowpass', run ? 700 : 450, run ? 0.16 : 0.09);
  A.monsterStep = vol => { A.tone(70, 0.16, 'sine', 0.35 * vol); A.noise(0.08, 'lowpass', 300, 0.2 * vol); };
  A.heartbeat = vol => { A.tone(55, 0.12, 'sine', 0.5 * vol); A.tone(50, 0.14, 'sine', 0.4 * vol, 0.18); };
  A.zap = () => { for (let i = 0; i < 4; i++) A.noise(0.03, 'bandpass', 2600 + Math.random() * 1500, 0.07, i * 0.05, 3); };
  A.pickup = () => [523, 659, 784, 1046].forEach((f, i) => A.tone(f, 0.18, 'triangle', 0.16, i * 0.07));
  A.note = () => [880, 1175].forEach((f, i) => A.tone(f, 0.2, 'sine', 0.14, i * 0.09));
  A.correct = () => { A.tone(660, 0.15, 'triangle', 0.2); A.tone(990, 0.25, 'triangle', 0.2, 0.12); };
  A.tag = () => { A.tone(523,.17,'sine',.12); A.tone(784,.28,'sine',.11,.12); };
  A.wrong = () => {
    if(A.day){ A.tone(392,.16,'triangle',.13); A.tone(294,.24,'triangle',.11,.13); return; }
    A.tone(220, 0.4, 'sawtooth', 0.12, 0, 110); A.tone(233, 0.4, 'square', 0.06, 0, 116); };
  A.door = () => { A.noise(0.5, 'bandpass', 500, 0.18, 0, 1.2); A.tone(140, 0.1, 'square', 0.05, 0.45); };
  A.locked = () => { A.tone(180, 0.08, 'square', 0.1); A.tone(150, 0.1, 'square', 0.1, 0.1); };
  A.whistle = () => { A.tone(1740, 0.28, 'sine', 0.075); A.tone(1790, 0.24, 'sine', 0.032); }; // 배구부 호루라기
  A.chime = () => [784, 659, 523, 392].forEach((f, i) => A.tone(f * 0.94, 0.45, 'sine', 0.16, i * 0.32)); // 학교 종 (살짝 음이 나간)
  A.caught = () => { [196, 233, 277].forEach(f => A.tone(f, 0.78, 'triangle', 0.07)); A.noise(0.4, 'lowpass', 720, 0.14); A.tone(90, 0.5, 'sine', 0.24, 0, 45); };
  A.heartLost = () => { A.tone(660, 0.18, 'triangle', 0.16); A.tone(494, 0.22, 'triangle', 0.16, 0.16); A.tone(330, 0.5, 'triangle', 0.16, 0.34); };
  A.respawn = () => [392, 523, 659].forEach((f, i) => A.tone(f, 0.25, 'sine', 0.13, i * 0.1));
  A.win = () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => A.tone(f, 0.3, 'triangle', 0.18, i * 0.14));
  A.blackout = () => { A.tone(90, 0.6, 'sawtooth', 0.1, 0, 40); A.zap(); };

  A.setHum = level => { if (A.ready) A.humGain.gain.setTargetAtTime(A.day ? 0 : 0.02 * level, A.ctx.currentTime, 0.03); };

  window.SFX = A;
})();
