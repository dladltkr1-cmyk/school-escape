/* =========================================================
   게임 설정(과목·단원·문제 난이도·게임 난이도) 저장과 QR 링크
   - 게임(index.html)과 선생님 페이지(teacher.html)가 함께 씀
   - 링크 예: index.html?u=m5.m6&lv=bs&d=normal&lock=1
       u   = 단원(과목 코드 + 단원 번호). m=수학, s=사회, c=과학 (config.js의 subjects)
       lv  = 문제 난이도 c=기초 b=기본 s=심화
       d   = 게임 난이도 easy / normal / hard
       lock=1이면 과목과 단원을 잠금. qlv=1은 문제 난이도, choose=1은 게임 난이도를 학생이 선택
   ========================================================= */
(function () {
  const CFG = window.GAME_CONFIG;
  const KEY = 'school-escape-settings-v2', OLD_KEY = 'school-escape-range-v1';
  const LEVELS = ['기초', '기본', '심화'], LV_CODE = { '기초': 'c', '기본': 'b', '심화': 's' };
  const S = { LEVELS };

  S.unitKey = q => q.subject + '|' + q.unit;
  S.unitNo = unit => { const m = String(unit).match(/^(\d+)/); return m ? m[1] : unit; };
  const subjInfo = name => CFG.subjects.find(s => s.name === name) || { name, code: name, emoji: '📘' };

  // 과목 → 단원 목록 (문제가 없는 과목도 '준비 중'으로 보여 주려고 config의 과목을 모두 넣음)
  S.catalog = function (bank) {
    const map = new Map();
    CFG.subjects.forEach(s => map.set(s.name, Object.assign({}, s, { units: [], count: 0 })));
    bank.forEach(q => {
      if (!map.has(q.subject)) map.set(q.subject, Object.assign({}, subjInfo(q.subject), { units: [], count: 0 }));
      const sub = map.get(q.subject); sub.count++;
      let u = sub.units.find(x => x.name === q.unit);
      if (!u) { u = { key: S.unitKey(q), name: q.unit, no: S.unitNo(q.unit), count: 0, levels: {} }; sub.units.push(u); }
      u.count++; u.levels[q.level] = (u.levels[q.level] || 0) + 1;
    });
    const list = Array.from(map.values());
    list.forEach(s => s.units.sort((a, b) => (parseInt(a.no) || 0) - (parseInt(b.no) || 0)));
    return list;
  };
  const allUnitKeys = bank => Array.from(new Set(bank.map(S.unitKey)));

  S.defaults = function (bank) {
    return {
      subjects: Array.from(new Set(bank.map(q => q.subject))),
      units: allUnitKeys(bank), levels: LEVELS.slice(), difficulty: CFG.difficulty, known: allUnitKeys(bank)
    };
  };

  S.load = function (bank) {
    const all = allUnitKeys(bank);
    let sel = S.defaults(bank);
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      const old = JSON.parse(localStorage.getItem(OLD_KEY) || 'null');
      if (saved && saved.units) sel = Object.assign(sel, saved);
      else if (old && old.units) sel = Object.assign(sel, { units: old.units, levels: old.levels || LEVELS.slice(), known: old.units.slice() });
    } catch (e) {}
    // 나중에 새로 들어온 단원은 자동으로 켜 둠
    const known = sel.known || [];
    all.forEach(k => { if (!known.includes(k) && !sel.units.includes(k)) sel.units.push(k); });
    sel.known = all;
    sel.units = sel.units.filter(k => all.includes(k));
    if (!CFG.difficulties[sel.difficulty]) sel.difficulty = CFG.difficulty;
    return sel;
  };
  S.save = function (sel) {
    if (sel.locked) return; // 선생님 링크로 들어온 설정은 이 컴퓨터에 저장하지 않음
    try { localStorage.setItem(KEY, JSON.stringify({ subjects: sel.subjects, units: sel.units, levels: sel.levels, difficulty: sel.difficulty, known: sel.known })); } catch (e) {}
  };

  S.pool = function (bank, sel) {
    return bank.filter(q => sel.subjects.includes(q.subject) && sel.units.includes(S.unitKey(q)) && sel.levels.includes(q.level));
  };

  // ---- 링크(QR)용 ----
  S.toQuery = function (bank, sel, lock, chooseGame = false, chooseLevels = false) {
    const cat = S.catalog(bank), units = [];
    cat.forEach(sub => {
      if (!sel.subjects.includes(sub.name)) return;
      sub.units.forEach(u => { if (sel.units.includes(u.key)) units.push(sub.code + u.no); });
    });
    const p = new URLSearchParams();
    p.set('u', units.join('.'));
    p.set('lv', sel.levels.map(l => LV_CODE[l]).join(''));
    p.set('d', sel.difficulty);
    if (lock) p.set('lock', '1');
    if (lock && chooseLevels) p.set('qlv', '1');
    if (lock && chooseGame) p.set('choose', '1');
    return p.toString();
  };
  S.fromQuery = function (search, bank) {
    const p = new URLSearchParams(search || '');
    if (!p.has('u')) return null;
    const cat = S.catalog(bank), sel = { subjects: [], units: [], levels: [], difficulty: CFG.difficulty, known: allUnitKeys(bank) };
    p.get('u').split('.').filter(Boolean).forEach(tok => {
      const m = tok.match(/^([a-z]+)(\d+)$/i); if (!m) return;
      const sub = cat.find(s => s.code === m[1]); if (!sub) return;
      const u = sub.units.find(x => x.no === m[2]); if (!u) return;
      if (!sel.subjects.includes(sub.name)) sel.subjects.push(sub.name);
      sel.units.push(u.key);
    });
    const lv = p.get('lv') || 'cbs';
    LEVELS.forEach(l => { if (lv.includes(LV_CODE[l])) sel.levels.push(l); });
    if (!sel.levels.length) sel.levels = LEVELS.slice();
    if (CFG.difficulties[p.get('d')]) sel.difficulty = p.get('d');
    sel.locked = p.get('lock') === '1';
    sel.chooseLevels = sel.locked && p.get('qlv') === '1';
    sel.chooseGame = sel.locked && p.get('choose') === '1';
    sel.fromLink = true;
    return sel.units.length ? sel : null;
  };

  window.SETTINGS = S;
})();
