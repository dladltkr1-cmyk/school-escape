/* =========================================================
   게임 본체: 플레이어 조작, 게임 흐름, 화면 그리기
   ========================================================= */
(async function () {
  await window.classReady;
  const CFG = window.GAME_CONFIG, LEVEL = window.LEVEL, BANK = window.QBANK.list;
  const $ = UI.$;
  const rand = (a, b) => a + Math.random() * (b - a);

  const G = window.G = {
    cfg: CFG, level: LEVEL, state: 'title', day:false, difficulty: CFG.difficulty,
    time: 0, clock: 0, inventory: new Set(), hintsFound: new Set(), usedQ: new Set(),
    answered: 0, correct: 0, deaths: 0, wrong: [], pool: BANK.slice(), blackout: 0, globalFlicker: 0, nextGlobal: rand(...CFG.lights.globalFlickerEvery),
    noise: 0, noisePulse: 0, flashOn: true, roomName: '', touch: false, noLock: false,
    hearts: 3, maxHearts: 3, safeT: 0
  };
  const diffOf = () => CFG.difficulties[G.difficulty] || CFG.difficulties.normal;

  /* ---------- 렌더러 / 장면 ---------- */
  const canvas = $('game');
  // 학교 기기에서 가속이 차단된 경우에도 같은 장면을 저해상도로 그린다.
  const opts = { antialias: true, powerPreference: 'high-performance' };
  const gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts);
  const renderer = gl ? new THREE.WebGLRenderer({ canvas, context: gl, ...opts }) : new SchoolSoftwareRenderer(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050607);
  scene.fog = new THREE.Fog(0x050607, 3, 22);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 70);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  const hemi = new THREE.HemisphereLight(0x8d97ab, 0x221d16, 0.24); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffefd6,.44);
  sun.position.set(-5,7,-3); sun.visible=false; scene.add(sun);
  const flashlight = new THREE.SpotLight(0xfff3dc, CFG.lights.flashlight, 17, 0.45, 0.55, 1.3);
  flashlight.position.set(0.2, -0.15, 0.1); camera.add(flashlight); camera.add(flashlight.target); flashlight.target.position.set(0, -0.3, -4);
  function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  /* ---------- 학교 ---------- */
  const world = WORLD.build(scene, LEVEL, CFG);
  G.world = world;
  MINIMAP.init(world, LEVEL, CFG);

  // 준비물 / 힌트 상자
  function glowRing(x, z, color) {
    const r = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, depthWrite: false }));
    r.rotation.x = -Math.PI / 2; r.position.set(x, 0.02, z); scene.add(r); return r;
  }
  const itemObjs = world.items.map(it => {
    const def = LEVEL.items[it.n], p = world.cellCenter(it.x, it.y);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.emojiSprite(def.emoji), transparent: true, depthWrite: false }));
    sp.scale.set(0.95, 0.95, 1); sp.position.set(p.x, 1.0, p.z); scene.add(sp);
    TEX.load(def.icon).then(t => { if (t) { sp.material.map = t; sp.material.needsUpdate = true; sp.scale.set(0.8, 0.8, 1); } });
    return { def, x: p.x, z: p.z, sprite: sp, ring: glowRing(p.x, p.z, 0xffe27a), taken: false };
  });
  const noteTex = TEX.note();
  const hintObjs = world.hints.map(h => {
    const def = LEVEL.hints[h.n], p = world.cellCenter(h.x, h.y);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex, transparent: true, depthWrite: false }));
    sp.scale.set(.86, .86, 1); sp.position.set(p.x, .78, p.z); sp.visible = false; scene.add(sp);
    const chest = WORLD.makeChest(scene, p, def.angle);
    return { def, chest, solved: 0, n: h.n, x: p.x, z: p.z, sprite: sp, ring: glowRing(p.x, p.z, 0x8fe3ff), taken: false };
  });

  // 괴물
  const monsters = G.monsterList = [];
  ['teacher', 'volleyball'].forEach(type => {
    if (!world.spawns[type]) return;
    const m = new Monster(type, scene, world, CFG); monsters.push(m);
  });

  // GPT가 만든 텍스처가 있으면 교체
  [['assets/textures/wall.png', world.mats.wall],
   ['assets/textures/ceiling.png', world.mats.ceil, world.W, world.H],
   ['assets/textures/door.png', world.mats.doorLocked],
   ['assets/textures/floor_corridor.png', world.floorMats.corridor],
   ['assets/textures/floor_classroom.png', world.floorMats.wood],
   ['assets/textures/floor_gym.png', world.floorMats.gym]
  ].forEach(([url, mat, rx, ry]) => TEX.load(url).then(t => {
    if (!t) return;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rx) t.repeat.set(rx, ry);
    // 늦게 도착한 밤 벽지가 낮의 벽을 덮지 않게 한다.
    if(mat===world.mats.wall && world.day)world.nightWall=t;
    else mat.map=t;
    mat.needsUpdate = true;
    if(mat===world.floorMats.corridor)previewDirty=true;
  }));

  UI.buildSlots(LEVEL.items);
  $('game-title').textContent = CFG.title; $('game-subtitle').textContent = CFG.subtitle; document.title = CFG.title;

  // 분위기는 이 기기에서 학생이 결정한다. QR의 출제 범위 및 두 난이도와 독립적이다.
  const modeKey='school-escape-mode-v1';
  const pickers=['title','setup','pause'];
  let previewDirty=true;
  function chooseMode(day){
    G.day=day;
    document.body.classList.toggle('day',day);
    for(const where of pickers){
      $(where+'-day').setAttribute('aria-pressed',String(day));
      $(where+'-night').setAttribute('aria-pressed',String(!day));
    }
    $('game-subtitle').textContent=day?'햇살 가득한 학교에서 술래를 피해 탈출하자!':CFG.subtitle;
    $('danger').textContent=day?'술래가 가까이 있어요!':'무언가 가까이 있다…';
    world.setDay(day);
    for(const m of monsters)m.setDay(day);
    hemi.color.setHex(day?0xfff9f1:0x8d97ab);
    hemi.groundColor.setHex(day?0xc1d7ef:0x221d16);
    sun.visible=day;
    scene.background.setHex(day?0xe2f5ee:0x050607);
    scene.fog.color.copy(scene.background);
    scene.fog.near=day?8:3;scene.fog.far=day?36:22;
    G.globalFlicker=G.blackout=0;
    G.nextGlobal=rand(...CFG.lights.globalFlickerEvery);
    SFX.setDay(day);
    previewDirty=true;
  }
  for(const where of pickers)for(const mode of ['day','night']){
    $(where+'-'+mode).onclick=()=>{
      if(G.day===(mode==='day'))return;
      chooseMode(mode==='day');
      try{localStorage.setItem(modeKey,mode);}catch(e){}
    };
  }
  let savedMode;
  try{savedMode=localStorage.getItem(modeKey);}catch(e){}
  chooseMode(savedMode==='day');
  addEventListener('resize',()=>{previewDirty=true;});

  /* ---------- 플레이어 ---------- */
  const P = G.player = { x: 0, z: 0, yaw: Math.PI, pitch: 0, stamina: CFG.player.staminaMax, tired: false, bob: 0, stepAcc: 0 };
  function spawnPlayer() {
    const p = world.cellCenter(world.spawns.player[0], world.spawns.player[1]);
    P.x = p.x; P.z = p.z; P.yaw = Math.PI; P.pitch = 0; P.stamina = CFG.player.staminaMax; P.tired = false;
  }
  spawnPlayer();

  /* ---------- 입력 ---------- */
  const keys = {};
  G.touch = ('ontouchstart' in window) && matchMedia('(pointer: coarse)').matches;
  if (G.touch) document.body.classList.add('touch');

  let expectUnlock = false, dragging = false;
  function lockPointer() {
    if (G.touch || G.noLock) return;
    try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { G.noLock = true; }
  }
  function unlockPointer() { if (document.pointerLockElement) { expectUnlock = true; document.exitPointerLock(); } }
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && G.state === 'play' && !expectUnlock) pause();
    expectUnlock = false;
  });
  document.addEventListener('pointerlockerror', () => { G.lockFailed = (G.lockFailed || 0) + 1; if (G.lockFailed > 2) G.noLock = true; });

  function look(dx, dy, s) {
    s = s || CFG.player.mouseSensitivity;
    P.yaw -= dx * s; P.pitch = Math.max(-1.25, Math.min(1.25, P.pitch - dy * s));
  }
  document.addEventListener('mousemove', e => {
    if (G.state !== 'play') return;
    if (document.pointerLockElement === canvas || dragging) look(e.movementX, e.movementY);
  });
  canvas.addEventListener('mousedown', () => {
    if (G.state !== 'play') return;
    if (!document.pointerLockElement) lockPointer();
    dragging = true;
  });
  document.addEventListener('mouseup', () => { dragging = false; });

  document.addEventListener('keydown', e => {
    if (G.state === 'tutorial') {
      if (e.code === 'Escape') $('guide-skip').click();
      if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
        e.preventDefault();
        if (!e.repeat) $(e.code === 'ArrowRight' ? 'guide-next' : 'guide-back').click();
      }
      return;
    }
    keys[e.code] = true;
    if (e.code === 'Tab') e.preventDefault();
    if (G.state === 'play') {
      if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); if (!e.repeat) interact(); }
      if (e.code === 'KeyF' && !G.day) { G.flashOn = !G.flashOn; SFX.tone(1400, 0.04, 'square', 0.05); }
      if (e.code === 'Tab') openNotebook();
      if (e.code === 'KeyM') MINIMAP.toggle();
      if (e.code === 'Escape') { if (MINIMAP.big) MINIMAP.toggle(false); else pause(); }
    } else if (e.code === 'Escape' || (e.code === 'Tab' && G.state === 'notebook')) {
      const map = { notebook: 'scr-notebook', hint: 'scr-hint', keypad: 'scr-keypad' };
      if (map[G.state]) $(map[G.state]).querySelector('.btn-close').click();
      else if (G.state === 'pause') resume();
    }
  });
  document.addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  // 터치: 왼쪽 조이스틱 / 오른쪽 화면 밀어서 둘러보기
  const joy = { id: null, x: 0, y: 0, cx: 0, cy: 0 };
  const lookT = { id: null, x: 0, y: 0 };
  $('joy').addEventListener('touchstart', e => {
    const t = e.changedTouches[0], r = $('joy').getBoundingClientRect();
    joy.id = t.identifier; joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2; e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchstart', e => {
    for (const t of e.changedTouches) if (lookT.id === null) { lookT.id = t.identifier; lookT.x = t.clientX; lookT.y = t.clientY; }
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joy.id) {
        let dx = t.clientX - joy.cx, dy = t.clientY - joy.cy; const d = Math.hypot(dx, dy), max = 55;
        if (d > max) { dx = dx / d * max; dy = dy / d * max; }
        joy.x = dx / max; joy.y = dy / max;
        $('joy-knob').style.transform = `translate(${dx}px,${dy}px)`;
      } else if (t.identifier === lookT.id && G.state === 'play') {
        look(t.clientX - lookT.x, t.clientY - lookT.y, 0.0055); lookT.x = t.clientX; lookT.y = t.clientY;
      }
    }
  }, { passive: true });
  document.addEventListener('touchend', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joy-knob').style.transform = ''; }
      if (t.identifier === lookT.id) lookT.id = null;
    }
  });
  $('t-use').addEventListener('touchstart', e => { e.preventDefault(); if (G.state === 'play') interact(); }, { passive: false });
  $('t-run').addEventListener('touchstart', e => { e.preventDefault(); G.touchRun = !G.touchRun; $('t-run').classList.toggle('on', G.touchRun); }, { passive: false });
  $('btn-notebook').addEventListener('click', () => { if (G.state === 'play') openNotebook(); });
  $('btn-map').addEventListener('click', () => MINIMAP.toggle());
  $('btn-pause').addEventListener('click', () => { if (G.state === 'play') pause(); });

  /* ---------- 상호작용 ---------- */
  function findTarget() {
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    let best = null, bd = 2.7;
    world.doors.forEach(d => {
      const dx = d.cx - P.x, dz = d.cz - P.z, dist = Math.hypot(dx, dz);
      if (d.open) {
        const depth = -dx*d.inX - dz*d.inZ;
        if (depth > .05 && depth <= 3.8 && Math.abs(dx*d.inZ - dz*d.inX) <= 1.8 &&
            (depth < world.CS/2 || world.cellRoom[world.idx(...world.toCell(P.x,P.z))] === d.roomIndex))
          best = { type:'door', door:d };
      } else if (dist < bd && (dx * fx + dz * fz) > dist * .3) {
        bd = dist; best = { type:'door', door:d };
      }
    });
    hintObjs.forEach(box => {
      if (box.taken) return;
      const dx = box.x - P.x, dz = box.z - P.z, dist = Math.hypot(dx, dz);
      if (dist < bd && dx * fx + dz * fz > .3 * dist && world.lineOfSight(P.x, P.z, box.x, box.z)) {
        bd = dist; best = { type: 'chest', box };
      }
    });
    if (world.exit) {
      const dx = world.exit.x - P.x, dz = world.exit.z - P.z, dist = Math.hypot(dx, dz);
      if (dist < Math.min(bd, 2.8) && (dx * fx + dz * fz) / dist > 0.3) best = { type: 'exit' };
    }
    return best;
  }
  const keyName = () => G.touch ? '조사' : 'E';
  function promptFor(t) {
    if (!t) return '';
    if (t.type === 'door') {
      const d = t.door, action = d.locked ? '문제 풀어 열기' : d.open ? '문 닫기' : '문 다시 열기';
      return `<b>[${keyName()}]</b> ${d.room} · ${action}`;
    }
    if (t.type === 'chest') return `<b>[${keyName()}]</b> 🔒 힌트 상자 · 정답 ${t.box.solved}/2`;
    if (G.inventory.size < LEVEL.items.length || G.hintsFound.size < hintObjs.length) {
      return `<b>[${keyName()}]</b> 현관 · 준비물 ${G.inventory.size}/5 · 힌트 ${G.hintsFound.size}/4`;
    }
    return `<b>[${keyName()}]</b> 비밀번호 누르기`;
  }

  function interact() {
    const t = findTarget(); if (!t) return;
    if (t.type === 'door') {
      const d = t.door;
      if (d.locked) return openQuiz(d);
      if (d.open) {
        world.closeDoor(d, P, monsters);
        const inside=monsters.some(m => world.closedRoom(m.pos) === d.roomIndex);
        UI.toast(G.day ? (inside?'방 안에 술래가 있어요!':'문을 닫았어요! 밖에 있는 술래는 못 들어와요.')
          : (inside?'조심해! 방 안에 괴물이 있어!':'문을 닫았다! 밖에 있는 괴물은 못 들어와.'),2100);
      } else world.openDoor(d);
      SFX.door();
    }
    else if (t.type === 'chest') openQuiz(t.box);
    else if (t.type === 'exit') {
      const missing = LEVEL.items.filter(it => !G.inventory.has(it.id)).map(it => it.name);
      if (missing.length) { SFX.locked(); UI.toast(`아직 못 챙긴 준비물: <b>${missing.join(', ')}</b>`, 3200); return; }
      if (G.hintsFound.size < hintObjs.length) {
        SFX.locked(); UI.toast(`파란 힌트 상자를 <b>${hintObjs.length - G.hintsFound.size}개</b> 더 열어야 해!`); return;
      }
      G.state = 'keypad'; unlockPointer();
      UI.keypad(LEVEL.password.length, code => {
        const ok = code === LEVEL.password; if (ok) SFX.correct(); else SFX.wrong(); return ok;
      }, ok => { if (ok) win(); else backToPlay(); });
    }
  }

  function pickQuestion(target) {
    if (target.q) return target.q;
    const pool = G.pool.length ? G.pool : BANK;
    let left = pool.filter(q => !G.usedQ.has(q.id));
    if (!left.length) {
      G.usedQ.clear();
      left = pool.length > 1 ? pool.filter(q => q.id !== target.lastId) : pool;
    }
    const q = left[(Math.random() * left.length) | 0];
    G.usedQ.add(q.id); target.q = q;
    return q;
  }

  /* ---------- 게임 설정: 과목·단원·문제 난이도·게임 난이도 (이 컴퓨터에 기억 / 선생님 QR 링크) ---------- */
  const CAT = SETTINGS.catalog(BANK);
  const linkSel = SETTINGS.fromQuery(location.search, BANK);
  const sel = G.settings = linkSel || SETTINGS.load(BANK);
  function applySel() { G.pool = SETTINGS.pool(BANK, sel); G.difficulty = sel.difficulty; }
  applySel();
  function describeSel() {
    const parts = [];
    CAT.forEach(sub => {
      const nos = sub.units.filter(u => sel.subjects.includes(sub.name) && sel.units.includes(u.key)).map(u => u.no);
      if (nos.length) parts.push(`${sub.name} ${nos.join('·')}단원`);
    });
    return `${parts.join(', ')} · ${sel.chooseLevels ? '문제 난이도 자유 선택' : sel.levels.join('·')} · ${sel.chooseGame ? '게임 난이도 자유 선택' : diffOf().label}`;
  }
  if (linkSel) {
    $('title-preset').innerHTML = `${linkSel.locked ? '🔒' : '👩‍🏫'} 선생님이 정한 범위<br><b>${describeSel()}</b> (${sel.chooseLevels ? '처음 선택 ' : ''}${G.pool.length}문제)`;
    $('title-preset').classList.remove('hidden');
  }
  function openSetup() {
    UI.setup(CAT, sel, {
      count: s => SETTINGS.pool(BANK, s).length,
      back: () => {},
      go: () => { SETTINGS.save(sel); applySel(); startIntro(); }
    });
  }

  function openQuiz(target) {
    G.state = 'quiz'; unlockPointer();
    const q = pickQuestion(target);
    const box = target.chest;
    const title = box ? `🔒 힌트 상자 · ${target.solved + 1}/2` : `🔒 ${target.room || ''} 문`;
    const next = box ? (target.solved ? '상자 열기' : '다음 문제') : '문 열기';
    UI.quiz(q, title, (result, given) => {
      if (result === 'cancel') return backToPlay();
      G.answered++; target.q = null; target.lastId = q.id;
      if (result === 'wrong') {
        G.wrong.push({ q, given }); penalty();
        return backToPlay();
      }
      G.correct++;
      if (box) {
        box.setProgress(++target.solved);
        if (target.solved < 2) return openQuiz(target);
        G.state = 'unlocking';
        opening = { target, time: 0 };
        SFX.tone(690, .09, 'triangle', .14);
        SFX.tone(990, .12, 'triangle', .1, .1);
        return;
      }
      world.openDoor(target); SFX.door(); UI.toast(`${target.room || ''} 문이 열렸다!`);
      backToPlay();
    }, next);
  }

  // 상자를 여는 동안에는 추격과 게임 시간을 잠시 멈춘다.
  let opening = null;
  function updateOpening(dt) {
    const o = opening.target, t = Math.min(1, opening.time += dt);
    o.chest.open(t);
    const dx = o.x - P.x, dz = o.z - P.z;
    const diff = Math.atan2(-dx, -dz) - P.yaw;
    const k = Math.min(1, t * 4);
    camera.rotation.set(P.pitch + (-.27 - P.pitch) * k,
      P.yaw + Math.atan2(Math.sin(diff), Math.cos(diff)) * k, 0);
    o.sprite.visible = t > .42;
    o.sprite.position.y = .76 + Math.min(.74, Math.max(0, t - .42) * 1.8);
    if (t < 1) return;
    o.taken = true; o.ring.visible = o.sprite.visible = false;
    G.hintsFound.add(o.n);
    opening = null; G.state = 'hint'; SFX.note();
    UI.updateHud(G); UI.hint(o.def, backToPlay);
  }

  function penalty() {
    if(!G.day){ G.blackout = CFG.lights.blackoutOnWrong; SFX.blackout(); }
    G.noisePulse = 0.4; // 괴물들이 소리를 듣고 옴
    UI.toast(G.day?'앗! 술래가 소리를 들었어요. 자리를 옮겨요!':'앗! 불이 꺼졌다… 괴물이 소리를 들었다!', 2800);
  }

  function openNotebook() {
    G.state = 'notebook'; unlockPointer();
    UI.notebook(G, backToPlay);
  }

  function backToPlay() {
    G.state = 'play'; UI.hideAll(); lockPointer();
  }

  function pause() {
    if (G.state !== 'play') return;
    G.state = 'pause'; unlockPointer(); UI.show('scr-pause'); SFX.setIntensity(0); MINIMAP.toggle(false);
  }
  function resume() { UI.hide('scr-pause'); backToPlay(); }
  $('btn-resume').onclick = resume;
  $('btn-restart').onclick = () => { UI.hide('scr-pause'); resetGame(true); backToPlay(); };

  /* ---------- 줍기 ---------- */
  function checkPickups() {
    itemObjs.forEach(o => {
      if (o.taken || Math.hypot(o.x - P.x, o.z - P.z) > 1.15) return;
      o.taken = true; o.sprite.visible = false; o.ring.visible = false;
      G.inventory.add(o.def.id); SFX.pickup();
      const all = G.inventory.size === LEVEL.items.length && G.hintsFound.size === hintObjs.length;
      UI.toast(o.def.msg + (all ? '<br><b>준비물을 모두 챙겼다! 중앙 현관으로 가자!</b>' : ''), o.def.id === 'notebook' ? 6000 : 3000);
    });
  }

  /* ---------- 잡힘 / 탈출 / 다시 하기 ---------- */
  const DEAD = {
    teacher: '안경쌤에게 붙잡혔다!<br>남아서 수학익힘책을 처음부터 다 풀게 되었다…',
    volleyball: '스파이크맨에게 붙잡혔다!<br>배구부에 강제로 들어가 서브 연습 100개를 하게 되었다…'
  };
  const TIPS = ['괴물에게 들키면 달려서 모퉁이를 돌아 시야에서 벗어나세요.', '달리는 소리는 괴물이 들어요. 가까이 있을 땐 살금살금 걸으세요.',
    '문제를 틀리면 괴물이 몰려와요. 천천히 정확하게 계산하세요!', '전등이 마구 깜빡이면 근처에 괴물이 있다는 뜻이에요.', '쫓기는 중엔 문제를 열지 말고 먼저 도망치세요.'];

  const STAMP = { teacher: '📏 딱 걸렸다!', volleyball: '🏐 스파이크!' };
  const RS_MSG = {
    teacher: '안경쌤이 출석부로 콩! 정신을 차려 보니 교실이다.',
    volleyball: '스파이크맨의 공에 맞고 기절! 정신을 차려 보니 교실이다.'
  };
  function caught(m) {
    if (G.state !== 'play') return;
    G.state = 'dying'; G.dyingT = 0; G.killer = m; G.deaths++;
    G.hearts = Math.max(0, G.hearts - 1);
    UI.hearts(G.hearts, G.maxHearts, G.hearts); SFX.heartLost();
    UI.caughtFx(true, G.day?'터치!':STAMP[m.type], G.day || CFG.scareLevel === 0);
    MINIMAP.toggle(false); SFX.setIntensity(0);
    unlockPointer(); UI.prompt(''); $('toast').classList.remove('on');
    if(G.day)return;
    // 괴물 얼굴이 화면에 꽉 차도록 살짝 뒤로 세우기
    const dx = m.pos.x - P.x, dz = m.pos.z - P.z, d = Math.hypot(dx, dz) || 1;
    m.pos.x = P.x + dx / d * 1.55; m.pos.z = P.z + dz / d * 1.55;
    m.yaw = Math.atan2(-dx, -dz); m.state = 'chase';
    m.root.position.set(m.pos.x, 0, m.pos.z); m.root.rotation.y = m.yaw;
    SFX.caught(); UI.flash('#a00', 700);
  }
  function scareCamera(dt) {
    const m = G.killer, dx = m.pos.x - P.x, dz = m.pos.z - P.z;
    const wantYaw = Math.atan2(-dx, -dz);
    let d = wantYaw - P.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    P.yaw += d * Math.min(1, dt * 10); P.pitch += ((m.type === 'teacher' ? 0.36 : 0.62) - P.pitch) * Math.min(1, dt * 6);
    m.animate(dt, 0, 1);
    const shake = CFG.scareLevel * Math.max(0, 0.7 - G.dyingT) * 0.1;
    camera.position.set(P.x + rand(-shake, shake), CFG.player.height + rand(-shake, shake), P.z);
    camera.rotation.set(P.pitch, P.yaw, rand(-shake, shake) * 2);
    const zoom = Math.min(1, G.dyingT / 0.5);                       // 얼굴 쪽으로 확 당겨지는 느낌
    if (CFG.scareLevel > 0) { camera.fov = 72 - 18 * zoom; camera.updateProjectionMatrix(); }
  }
  function updateDying(dt) {
    G.dyingT += dt;
    const m = G.killer;
    if(!G.day)scareCamera(dt);
    if (G.dyingT > (G.day ? 1.2 : 1.6)) {
      $('hud').classList.add('hidden');
      const tip = G.day ? '💡 방에 들어가 문을 닫으면 바깥 술래가 잠시 후 떠나요.' : '💡 ' + TIPS[(Math.random() * TIPS.length) | 0];
      if (G.hearts > 0) {
        G.state = 'respawn';
        $('rs-title').textContent = (CFG.monsters[m.type] || {}).name + (G.day?'의 터치!':'에게 잡혔다!');
        UI.bigHearts('rs-hearts', G.hearts, G.maxHearts);
        $('rs-msg').innerHTML = `${G.day?'교실에서 다시 출발해요.':RS_MSG[m.type]}<br>하트 <b>${G.hearts}개</b>가 남았어요. 모은 준비물과 연 문은 그대로예요.`;
        $('rs-tip').textContent = tip;
        UI.show('scr-respawn');
      } else {
        G.state = 'dead'; SFX.playBgm(false);
        $('dead-msg').innerHTML = G.day?'술래에게 마지막 하트를 내줬어요. 다시 도전해 볼까요?':DEAD[m.type];
        $('dead-tip').textContent = tip;
        UI.show('scr-dead');
      }
    }
  }
  function endCaughtFx() { UI.caughtFx(false); camera.fov = 72; camera.updateProjectionMatrix(); }
  $('btn-respawn').onclick = () => {
    UI.hide('scr-respawn'); endCaughtFx();
    resetGame(false); G.safeT = CFG.respawnSafeTime || 0;
    UI.hearts(G.hearts, G.maxHearts); $('hud').classList.remove('hidden'); backToPlay(); SFX.respawn();
    UI.toast(`${'❤️'.repeat(G.hearts)} 남았어요. 조심해서 움직이자!`, 3000);
  };
  $('btn-retry').onclick = () => {
    UI.hide('scr-dead'); endCaughtFx(); resetGame(!CFG.keepProgressOnDeath);
    G.hearts = G.maxHearts; UI.hearts(G.hearts, G.maxHearts); SFX.playBgm(true);
    $('hud').classList.remove('hidden'); backToPlay();
  };

  function win() {
    G.state = 'win'; unlockPointer(); SFX.win(); SFX.playBgm(false); MINIMAP.toggle(false);
    const s = Math.floor(G.time), rate = G.answered ? Math.round(G.correct / G.answered * 100) : 100;
    $('win-stats').innerHTML = `
      <tr><td>걸린 시간</td><td>${Math.floor(s / 60)}분 ${s % 60}초</td></tr>
      <tr><td>푼 문제</td><td>${G.answered}문제</td></tr>
      <tr><td>맞힌 문제</td><td>${G.correct}문제 (정답률 ${rate}%)</td></tr>
      <tr><td>남은 하트</td><td>${'❤️'.repeat(G.hearts)}${'🖤'.repeat(G.maxHearts - G.hearts)}</td></tr>
      <tr><td>게임 모드</td><td>${G.day?'탈출 모드 · 낮':'공포 모드 · 밤'}</td></tr>
      <tr><td>게임 난이도</td><td>${diffOf().emoji} ${diffOf().label}</td></tr>`;
    $('win-review').innerHTML = G.wrong.length
      ? '<h3>📌 다시 볼 문제</h3><ul>' + G.wrong.map(w => `<li><b>${UI.qLabel(w.q)}</b> — ${UI.fmt(w.q.q).replace(/<table[\s\S]*?<\/table>|<div class="qbox">[\s\S]*?<\/div>/g, ' … ')}</li>`).join('') + '</ul>'
      : '<p>틀린 문제 없이 탈출! 👏</p>';
    $('hud').classList.add('hidden'); UI.show('scr-win');
  }
  $('btn-again').onclick = () => { UI.hide('scr-win'); G.deaths = 0; G.state = 'title'; previewDirty=true; UI.show('scr-title'); openSetup(); };

  function resetGame(full) {
    spawnPlayer();
    G.blackout = 0; G.globalFlicker = 0; G.noisePulse = 0; G.safeT = 0;
    if (full) {
      G.maxHearts = diffOf().hearts; G.hearts = G.maxHearts; UI.hearts(G.hearts, G.maxHearts);
      MINIMAP.reset();
      LEVEL.newClues();
      G.inventory.clear(); G.hintsFound.clear(); G.usedQ.clear();
      G.time = 0; G.answered = 0; G.correct = 0; G.wrong = [];
      itemObjs.forEach(o => { o.taken = false; o.sprite.visible = true; o.ring.visible = true; });
      hintObjs.forEach(o => {
        o.taken = o.sprite.visible = false; o.ring.visible = true;
        o.solved = 0; o.q = null; o.lastId = null; o.chest.open(0); o.chest.setProgress(0);
      });
      world.resetDoors(); world.doors.forEach(d => { d.q = null; d.lastId = null; });
    }
    Monster.placeAll(monsters, world, P);
  }

  /* ---------- 소리 설정 (이 컴퓨터에 기억) ---------- */
  const SOUND_KEY = 'school-escape-sound-v1';
  const snd = Object.assign({ music: CFG.sound.music, effects: CFG.sound.effects, muted: false }, (() => { try { return JSON.parse(localStorage.getItem(SOUND_KEY) || '{}'); } catch (e) { return {}; } })());
  function applySound() {
    SFX.setVolume('music', snd.music); SFX.setVolume('sfx', snd.effects); SFX.setMuted(snd.muted);
    $('btn-sound').textContent = snd.muted ? '🔇' : '🔊';
    $('btn-sound-title').textContent = snd.muted ? '🔇 소리 끔' : '🔊 소리 켬';
    $('vol-music').value = Math.round(snd.music * 100); $('vol-sfx').value = Math.round(snd.effects * 100);
    try { localStorage.setItem(SOUND_KEY, JSON.stringify(snd)); } catch (e) {}
  }
  applySound();
  $('btn-sound').onclick = $('btn-sound-title').onclick = () => { snd.muted = !snd.muted; applySound(); };
  $('vol-music').oninput = () => { snd.music = $('vol-music').value / 100; applySound(); };
  $('vol-sfx').oninput = () => { snd.effects = $('vol-sfx').value / 100; applySound(); };

  let howtoFrom = null;
  $('btn-howto').onclick = () => { howtoFrom = 'title'; UI.show('scr-howto'); };
  $('btn-howto2').onclick = () => { howtoFrom = 'pause'; UI.show('scr-howto'); };
  $('scr-howto').querySelector('.btn-close').onclick = () => UI.hide('scr-howto');

  const STORY = ['5교시 수학 시간… 너무 졸려서 잠깐 엎드렸을 뿐인데.', '눈을 떠 보니 교실은 캄캄하고, 복도 형광등만 깜빡이고 있다.',
    '현관 문은 비밀번호 자물쇠로 잠겨 있다고 했지…', '내일 준비물도 챙겨야 하는데, 저 멀리서 발소리가 들린다.', '<b>들키면 끝이다.</b>'];
  const DAY_STORY = ['딩동댕동! 오늘 수업이 끝났다.', '칠판에 커다란 글씨가 보인다. “방과후 술래잡기!”',
    '술래는 안경쌤과 스파이크맨. 잡히면 하트가 하나씩 줄어든다.',
    '준비물 5개를 챙기고 파란 상자 4개에서 비밀번호를 찾자.', '<b>중앙 현관까지 가면 성공!</b>'];
  function startIntro() {
    UI.hideAll(); G.state = 'intro';
    $('story').innerHTML = (G.day?DAY_STORY:STORY).map((s, i) => `<p style="animation-delay:${i * 1.1}s">${s}</p>`).join('');
    UI.show('scr-intro');
  }
  $('btn-start').onclick = () => { SFX.init(); openSetup(); };
  let introduced = false;
  function guide(replay) {
    G.state = 'tutorial';
    MINIMAP.toggle(false);
    G.roomName = world.roomNameAt(P.x,P.z);
    UI.updateHud(G);
    UI.tutorial(G, () => {
      if (replay) { G.state = 'pause'; UI.show('scr-pause'); }
      else beginRun();
    }, replay);
  }
  function beginRun() {
    backToPlay();
    UI.toast('잠긴 문은 <b>1문제</b>, 파란 상자는 <b>2문제</b>!<br>준비물 5개와 힌트 4개를 모두 모으자.', 4500);
  }
  $('btn-guide').onclick = () => {
    UI.hide('scr-pause'); guide(true);
  };
  $('scr-intro').addEventListener('click', () => {
    if (G.state !== 'intro') return;
    SFX.init(); SFX.playBgm(true);
    UI.hide('scr-intro'); $('hud').classList.remove('hidden');
    resetGame(true); MINIMAP.reveal(P.x, P.z);
    camera.position.set(P.x, CFG.player.height, P.z);
    camera.rotation.set(P.pitch,P.yaw,0);
    if (introduced) return beginRun();
    introduced = true; guide(false);
  });

  /* ---------- 매 프레임 ---------- */
  let heartT = 0, hudT = 0;
  function update(dt) {
    G.time += dt;
    G.blackout = Math.max(0, G.blackout - dt);
    G.globalFlicker = Math.max(0, G.globalFlicker - dt);
    if(!G.day)G.nextGlobal -= dt;
    if (!G.day && G.nextGlobal <= 0) { G.globalFlicker = 1.3; SFX.zap(); G.nextGlobal = rand(...CFG.lights.globalFlickerEvery); }

    // 이동
    let ix = 0, iz = 0;
    if (keys.KeyW || keys.ArrowUp) iz += 1;
    if (keys.KeyS || keys.ArrowDown) iz -= 1;
    if (keys.KeyA || keys.ArrowLeft) ix -= 1;
    if (keys.KeyD || keys.ArrowRight) ix += 1;
    ix += joy.x; iz -= joy.y;
    const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    const moving = il > 0.1;
    const wantRun = (keys.ShiftLeft || keys.ShiftRight || G.touchRun) && moving;
    const pc = CFG.player;
    let running = false;
    if (wantRun && !P.tired) { running = true; P.stamina -= pc.staminaDrain * dt; if (P.stamina <= 0) { P.stamina = 0; P.tired = true; } }
    else { P.stamina = Math.min(pc.staminaMax, P.stamina + pc.staminaRegen * dt); if (P.tired && P.stamina > pc.staminaMax * 0.35) P.tired = false; }
    const speed = running ? pc.runSpeed : pc.walkSpeed;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    const ox = P.x, oz = P.z;
    P.x += (fx * iz + rx * ix) * speed * dt; P.z += (fz * iz + rz * ix) * speed * dt;
    world.collide(P, pc.radius);
    const moved = Math.hypot(P.x - ox, P.z - oz);
    P.bob += moved * (running ? 2.6 : 3.2);
    P.stepAcc += moved;
    if (P.stepAcc > (running ? 0.9 : 0.75)) { P.stepAcc = 0; SFX.step(running); }

    // 소리(괴물이 듣는 거리)
    G.noisePulse = Math.max(0, G.noisePulse - dt);
    G.noise = G.noisePulse > 0 ? 32 : (moved > 0.001 ? (running ? 12 : 3) : 0);

    camera.position.set(P.x, pc.height + Math.sin(P.bob) * 0.035, P.z);
    camera.rotation.set(P.pitch, P.yaw, 0);

    MINIMAP.reveal(P.x, P.z);
    checkPickups();
    if (G.state !== 'play') return;
    UI.prompt(promptFor(findTarget()));
    G.safeT = Math.max(0, G.safeT - dt);

    // 괴물
    let nearest = 99;
    for (const m of monsters) {
      const d = m.update(dt, G);
      if (d === undefined) continue;
      nearest = Math.min(nearest, d);
      if (d < CFG.catchDistance && G.safeT <= 0) { caught(m); return; }
    }
    const danger = Math.max(0, Math.min(1, (10 - nearest) / 7));
    UI.danger(danger);
    SFX.setIntensity(monsters.some(m => m.state === 'chase') ? 1 : danger * 0.35);
    heartT -= dt;
    if (!G.day && nearest < 11 && heartT <= 0) { SFX.heartbeat(0.4 + danger * 0.6); heartT = 0.45 + nearest * 0.09; }

    G.roomName = world.roomNameAt(P.x, P.z);
    hudT -= dt; if (hudT <= 0) { hudT = 0.1; UI.updateHud(G); }
  }

  // 시작 화면에서는 실제 낮 모델을 복도에 세워 보여 준다. 플레이 좌표와 AI는 건드리지 않는다.
  function preview(dt){
    const wide=Math.min(2,camera.aspect);
    if(wide<=1){
      camera.position.set(34.6-Math.max(0,.65-wide)*7,1.48,20.76);
      camera.rotation.set(-.31,-Math.PI/2-.343,0);
    }else{
      camera.position.set(36.18-Math.max(0,1.5-wide)*1.2,1.26,20.76);
      camera.rotation.set(-.04,-Math.PI/2+(wide-1.75)*.28,0);
    }
    monsters.forEach((m,i)=>{
      m.root.position.set(38.61+i*.42,0,21.55+i*1.47);
      m.root.rotation.y=-Math.PI/2-(i ? .72 : .18);
      m.bubble.visible=false;
      Monster.pose(m.model,dt,0,4,false);
    });
  }

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    G.clock += dt;
    if (G.state === 'play') update(dt);
    else if (G.state === 'dying') updateDying(dt);
    else if (G.state === 'unlocking') updateOpening(dt);
    else if (G.state === 'title' || G.state === 'intro') {
      if(G.day){
        if(!gl&&!previewDirty)return;
        previewDirty=false; preview(dt);
      }else{
        P.yaw += dt * 0.08;
        camera.position.set(P.x, CFG.player.height, P.z); camera.rotation.set(0, P.yaw, 0);
      }
    }
    if (G.state !== 'play') { UI.danger(0); if (G.state !== 'dying') UI.prompt(''); }

    world.updateDoors(dt);
    if (G.state !== 'title' && G.state !== 'intro') MINIMAP.draw(G, dt, itemObjs, hintObjs, monsters);
    itemObjs.concat(hintObjs).forEach((o, i) => {
      if (o.taken) return;
      if (!o.chest) o.sprite.position.y = 1.0 + Math.sin(G.clock * 2.2 + i) * 0.08;
      o.ring.material.opacity = 0.18 + Math.sin(G.clock * 3 + i) * 0.1;
    });
    world.updateLights(dt, { time: G.clock, cfg: CFG, monsterPos: monsters.map(m => m.pos), globalFlicker: G.globalFlicker, blackout: G.blackout, player: P });
    const dark = G.blackout > 0 ? 0.12 : (G.globalFlicker > 0 && Math.sin(G.clock * 37) < 0.2 ? 0.45 : 1);
    hemi.intensity = G.day ? .94 : 0.24 * dark;
    SFX.setHum(dark);
    flashlight.intensity = !G.day && G.flashOn ? CFG.lights.flashlight * (G.blackout > 0 && Math.random() < 0.12 ? 0.25 : 1) : 0;

    const tip = G.state === 'play' && !G.touch && !G.noLock && !document.pointerLockElement;
    $('resume-tip').classList.toggle('hidden', !tip);

    if(!gl && G.state==='pause' && !previewDirty)return;
    if(G.state==='pause')previewDirty=false;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
})();
