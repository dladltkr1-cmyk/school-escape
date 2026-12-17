/* =========================================================
   화면(UI): 문제 카드, 쪽지, 수첩, 비밀번호, HUD
   ========================================================= */
(function () {
  const $ = id => document.getElementById(id);
  const UI = {};
  const questionImage = f => QBANK.images ? QBANK.images[f] : 'assets/questions/' + f;

  // {3/4} → 분수, {1 2/3} → 대분수, [img:파일.png] → 그림
  const F = '[^{}\\s/]+';
  const reMixed = new RegExp('\\{(' + F + ')\\s+(' + F + ')\\/(' + F + ')\\}', 'g');
  const reFrac = new RegExp('\\{(' + F + ')\\/(' + F + ')\\}', 'g');
  UI.fmt = function (s) {
    return String(s)
      .replace(/\[img:([^\]]+)\]/g, (_, f) => `<img class="qimg-in" src="${questionImage(f)}" alt="그림">`)
      .replace(reMixed, '<span class="mixed">$1</span><span class="frac"><span>$2</span><span>$3</span></span>')
      .replace(reFrac, '<span class="frac"><span>$1</span><span>$2</span></span>');
  };
  const plain = s => String(s).replace(/<[^>]+>/g, '').replace(reMixed, '$1 $2/$3').replace(reFrac, '$1/$2');

  // '6 3/4' · '27/4' · '2.5' · '3' → [분자, 분모] (값 비교용)
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
  UI.rational = function (str) {
    str = String(str).trim().replace(/과|와/g, ' ').replace(/\s+/g, ' ');
    let m;
    if ((m = str.match(/^(\d+) (\d+)\/(\d+)$/))) { const d = +m[3]; return d ? [(+m[1]) * d + (+m[2]), d] : null; }
    if ((m = str.match(/^(\d+)\/(\d+)$/))) { return +m[2] ? [+m[1], +m[2]] : null; }
    if ((m = str.match(/^-?\d+(\.\d+)?$/))) {
      const dec = (m[1] || '').length - 1, d = dec > 0 ? Math.pow(10, dec) : 1;
      return [Math.round(parseFloat(str) * d), d];
    }
    return null;
  };
  UI.sameValue = function (a, b) {
    const x = UI.rational(a), y = UI.rational(b);
    return !!(x && y && x[0] * y[1] === y[0] * x[1]);
  };
  UI.simplify = function (str) { const r = UI.rational(str); if (!r) return str; const g = gcd(r[0], r[1]); return [r[0] / g, r[1] / g]; };

  UI.show = function (id) { $(id).classList.add('on'); };
  UI.hide = function (id) { $(id).classList.remove('on'); };
  UI.hideAll = function () { document.querySelectorAll('.screen').forEach(s => s.classList.remove('on')); };

  /* ---------- 토스트 ---------- */
  let toastT = null;
  UI.toast = function (html, ms) {
    const t = $('toast'); t.innerHTML = UI.fmt(html); t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 2600);
  };

  /* ---------- HUD ---------- */
  UI.buildSlots = function (items) {
    const box = $('hud-items'); box.innerHTML = '';
    items.forEach(it => {
      const d = document.createElement('div'); d.className = 'slot'; d.id = 'slot-' + it.id; d.title = it.name;
      d.textContent = it.emoji;
      const img = new Image();
      img.alt = it.name;
      img.onload = () => { d.textContent = ''; d.appendChild(img); };
      img.src = it.icon;
      box.appendChild(d);
    });
  };
  UI.updateHud = function (G) {
    $('hud-room').textContent = G.roomName;
    const s = Math.floor(G.time), mm = String(Math.floor(s / 60)).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
    $('hud-time').textContent = `${mm}:${ss}`;
    G.level.items.forEach(it => $('slot-' + it.id).classList.toggle('got', G.inventory.has(it.id)));
    $('hud-hints').textContent = `📝 힌트 ${G.hintsFound.size} / ${G.level.hints.length}`;
    $('stamina-bar').style.width = (G.player.stamina / G.cfg.player.staminaMax * 100) + '%';
    $('stamina-bar').style.background = G.player.tired ? '#e0a04c' : '#9be37a';
  };
  UI.prompt = function (html) {
    const p = $('prompt');
    if (!html) { p.classList.remove('on'); return; }
    p.innerHTML = html; p.classList.add('on');
  };
  UI.danger = function (level) {
    $('danger').style.opacity = level > 0.35 ? Math.min(1, level) : 0;
    $('vignette').classList.toggle('danger', level > 0.35);
  };
  UI.flash = function (color, ms) {
    const f = $('flash'); f.style.background = color || '#fff'; f.style.transition = 'none'; f.style.opacity = 0.8;
    requestAnimationFrame(() => { f.style.transition = `opacity ${ms || 400}ms`; f.style.opacity = 0; });
  };

  /* ---------- 문제 ---------- */
  const circled = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];
  UI.qLabel = function (q) {
    const u = (q.unit || '').replace(/^(\d+)\..*/, '$1단원');
    return [q.subject, u, q.set ? `${q.set} ${q.no}번` : ''].filter(Boolean).join(' · ');
  };
  UI.quiz = function (q, info, done, nextLabel = '문 열기') {
    UI.show('scr-quiz');
    $('scr-quiz').querySelector('.quiz').scrollTop = 0;
    $('q-topic').textContent = UI.qLabel(q) || '문제';
    $('q-door').textContent = info || '';
    $('q-text').innerHTML = UI.fmt(q.q);
    const imgs = q.img ? (Array.isArray(q.img) ? q.img : [q.img]) : [];
    $('q-img').innerHTML = imgs.map(f => `<img src="${questionImage(f)}" alt="문제 그림">`).join('');
    $('q-img').classList.toggle('multi', imgs.length > 1);
    $('q-result').innerHTML = '';
    $('q-next').style.display = 'none';
    $('q-cancel').style.display = '';
    const opts = $('q-options'); opts.innerHTML = '';
    ['q-input-row', 'q-frac-row', 'q-multi-row'].forEach(id => { $(id).style.display = 'none'; });
    let answered = false;
    const multi = Array.isArray(q.answer) && q.type === 'choice';
    const answers = q.type === 'choice' ? (multi ? q.answer : [q.answer]) : (Array.isArray(q.answer) ? q.answer : [q.answer]);
    const isFrac = q.type === 'input' && answers.some(a => String(a).includes('/'));
    const sfx = q.suffix || q.unitLabel || '';

    function rightText() {
      if (q.type === 'choice') return answers.map(n => `${circled[n - 1]} ${UI.fmt(q.options[n - 1])}`).join(', ');
      const a = String(answers[0]);
      return (a.includes('/') ? UI.fmt('{' + a + '}') : a) + sfx;
    }
    function finish(correct, given, note) {
      if (answered) return; answered = true;
      if (window.SFX) { if (correct) SFX.correct(); else SFX.wrong(); }
      $('q-result').innerHTML = correct
        ? `<div class="ok">정답! 🎉</div><div>${UI.fmt(q.explain || '')}</div>`
        : `<div class="no">땡! 틀렸어요</div>${note ? `<div><b>${note}</b></div>` : ''}<div>정답: <b>${rightText()}</b></div><div>${UI.fmt(q.explain || '')}</div><div class="small">${window.G?.day?'술래가 소리를 들었어요!':'불이 꺼지고 괴물이 소리를 들었어요!'} 다음엔 다른 문제가 나와요.</div>`;
      $('q-next').style.display = ''; $('q-cancel').style.display = 'none';
      $('q-next').textContent = correct ? nextLabel : '계속 (조심!)';
      ['q-input-row', 'q-frac-row', 'q-multi-row'].forEach(id => { $(id).style.display = 'none'; });
      $('q-next').onclick = () => { $('q-next').onclick = null; UI.hide('scr-quiz'); done(correct ? 'right' : 'wrong', given); };
      setTimeout(() => $('q-next').focus(), 50);
    }

    if (q.type === 'choice') {
      const picked = new Set();
      q.options.forEach((o, i) => {
        const b = document.createElement('button');
        b.innerHTML = `<span class="no">${circled[i]}</span><span class="ot">${UI.fmt(o)}</span>`;
        if (/\[img:/.test(o)) b.classList.add('has-img');
        b.onclick = () => {
          if (answered) return;
          if (multi) { picked.has(i + 1) ? picked.delete(i + 1) : picked.add(i + 1); b.classList.toggle('picked', picked.has(i + 1)); return; }
          const ok = (i + 1) === answers[0];
          b.classList.add(ok ? 'right' : 'wrong');
          if (!ok && opts.children[answers[0] - 1]) opts.children[answers[0] - 1].classList.add('right');
          finish(ok, circled[i]);
        };
        opts.appendChild(b);
      });
      opts.classList.toggle('img-grid', q.options.some(o => /\[img:/.test(o)));
      if (multi) {
        $('q-multi-row').style.display = 'flex';
        $('q-text').innerHTML += ' <span class="tag">정답 여러 개</span>';
        $('q-multi-submit').onclick = () => {
          if (answered || !picked.size) return;
          const ok = picked.size === answers.length && answers.every(n => picked.has(n));
          Array.from(opts.children).forEach((b, i) => {
            b.classList.remove('picked');
            if (answers.includes(i + 1)) b.classList.add('right'); else if (picked.has(i + 1)) b.classList.add('wrong');
          });
          finish(ok, Array.from(picked).sort().map(n => circled[n - 1]).join(','));
        };
      }
    } else if (isFrac) {
      $('q-frac-row').style.display = 'flex';
      ['q-fw', 'q-fn', 'q-fd'].forEach(id => { $(id).value = ''; });
      $('q-funit').textContent = sfx;
      const submit = () => {
        if (answered) return;
        const w = $('q-fw').value.trim(), n = $('q-fn').value.trim(), d = $('q-fd').value.trim();
        if (!w && !n) return;
        if (n && !d) { $('q-fd').focus(); return; }
        const given = n ? (w ? `${w} ${n}/${d}` : `${n}/${d}`) : w;
        const same = answers.some(a => UI.sameValue(a, given));
        // 값은 같아도 약분이 덜 된 답은 (설정에 따라) 오답 처리
        const reduced = !n || (gcd(+n, +d) === 1 && (!w || +n < +d));
        const strict = !window.GAME_CONFIG || GAME_CONFIG.fractionMustSimplify !== false;
        finish(same && (reduced || !strict), given, same && !reduced && strict ? '값은 같지만 약분이 덜 됐어요. 기약분수(또는 대분수)로 나타내야 해요.' : '');
      };
      $('q-fsubmit').onclick = submit;
      ['q-fw', 'q-fn', 'q-fd'].forEach(id => {
        $(id).onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') submit(); if (e.key === 'Escape') $('q-cancel').click(); };
      });
      setTimeout(() => $('q-fw').focus(), 80);
    } else {
      $('q-input-row').style.display = 'flex';
      const inp = $('q-input'); inp.value = '';
      inp.inputMode = q.subject === '사회' ? 'text' : 'decimal';
      $('q-unit').textContent = sfx;
      const norm = s => plain(s).replace(/\s+/g, '').replace(/,/g, '').toLowerCase();
      const submit = () => {
        if (answered || !inp.value.trim()) return;
        let v = norm(inp.value);
        if (sfx && v.endsWith(norm(sfx))) v = v.slice(0, -norm(sfx).length);
        const ok = answers.some(a => norm(a) === v || UI.sameValue(norm(a), v));
        finish(ok, inp.value.trim());
      };
      $('q-submit').onclick = submit;
      inp.onkeydown = e => { e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return; if (e.key === 'Enter') submit(); if (e.key === 'Escape') $('q-cancel').click(); };
      if (q.subject !== '사회') setTimeout(() => inp.focus(), 80);
    }
    $('q-cancel').onclick = () => { if (answered) return; UI.hide('scr-quiz'); done('cancel'); };
    UI._quizKeys = e => {
      if (!$('scr-quiz').classList.contains('on')) return;
      if (!answered && q.type === 'choice' && /^[1-9]$/.test(e.key)) { const b = opts.children[+e.key - 1]; if (b) b.click(); }
      else if (!answered && multi && e.key === 'Enter') { e.preventDefault(); $('q-multi-submit').click(); }
      else if (answered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if ($('q-next').onclick) $('q-next').click(); }
      else if (!answered && e.key === 'Escape') $('q-cancel').click();
    };
  };

  /* ---------- 게임 설정: 과목 · 단원 · 문제 난이도 · 게임 난이도 ---------- */
  // cat: SETTINGS.catalog(bank), sel: 설정 객체(직접 바뀜), opt: { count(sel) → 문제 수, back(), go() }
  UI.setup = function (cat, sel, opt) {
    const CFG = window.GAME_CONFIG, LEVELS = ['기초', '기본', '심화'];
    const locked = !!sel.locked;
    const levelsLocked = locked && !sel.chooseLevels;
    const gameLocked = locked && !sel.chooseGame;
    const toggle = (arr, v, on) => { const i = arr.indexOf(v); if (on && i < 0) arr.push(v); if (!on && i >= 0) arr.splice(i, 1); };
    const dis = locked ? 'disabled' : '';
    function render() {
      $('setup-lock').classList.toggle('hidden', !locked);
      $('setup-lock').textContent = sel.chooseLevels && sel.chooseGame
        ? '🔒 과목과 단원은 정해져 있어요. 문제 난이도는 하나 이상, 게임 난이도는 하나를 골라요.'
        : sel.chooseLevels ? '🔒 문제 난이도를 바꿀 수 있어요. 기초·기본·심화 중 하나 이상 골라요.'
        : sel.chooseGame
        ? '🔒 선생님이 출제 범위를 정했어요. 게임 난이도를 골라 보세요.'
        : '🔒 선생님이 출제 범위와 게임 난이도를 정했어요.';
      // 1. 과목
      $('setup-subjects').innerHTML = cat.map(sub => {
        const empty = !sub.count, on = sel.subjects.includes(sub.name);
        return `<button class="chip subj ${on ? 'on' : ''} ${empty ? 'empty' : ''}" data-subj="${sub.name}" ${empty || locked ? 'disabled' : ''}>
          <span class="em">${sub.emoji}</span> ${sub.name}<span class="cnt">${empty ? '준비 중' : sub.count + '문제'}</span></button>`;
      }).join('');
      // 2. 단원 (고른 과목만)
      const subs = cat.filter(s => sel.subjects.includes(s.name) && s.count);
      $('setup-units').innerHTML = subs.length ? subs.map(sub => `<div class="unit-group">${subs.length > 1 ? `<div class="ug-title">${sub.emoji} ${sub.name}</div>` : ''}<div class="units">` +
        sub.units.map(u => {
          const n = LEVELS.reduce((a, l) => a + (sel.levels.includes(l) ? (u.levels[l] || 0) : 0), 0);
          return `<label class="unit ${sel.units.includes(u.key) ? 'on' : ''}"><input type="checkbox" data-unit="${u.key}" ${sel.units.includes(u.key) ? 'checked' : ''} ${dis}> ${u.name} <span class="cnt">${n}문제</span></label>`;
        }).join('') + '</div></div>').join('') : '<p class="small">먼저 과목을 골라 주세요.</p>';
      // 3. 문제 난이도
      const units = subs.reduce((a, s) => a.concat(s.units.filter(u => sel.units.includes(u.key))), []);
      $('setup-levels').innerHTML = LEVELS.map(l => {
        const n = units.reduce((a, u) => a + (u.levels[l] || 0), 0);
        return `<label class="chip lv ${sel.levels.includes(l) ? 'on' : ''}"><input type="checkbox" data-lv="${l}" ${sel.levels.includes(l) ? 'checked' : ''} ${levelsLocked ? 'disabled' : ''}> ${l}<span class="cnt">${n}</span></label>`;
      }).join('');
      // 4. 게임 난이도
      $('setup-diff').innerHTML = Object.keys(CFG.difficulties).map(k => {
        const d = CFG.difficulties[k];
        return `<button class="diff-card ${sel.difficulty === k ? 'on' : ''}" data-diff="${k}" aria-pressed="${sel.difficulty === k}" ${gameLocked ? 'disabled' : ''}>
          <div class="dc-name">${d.emoji} ${d.label}</div><div class="dc-hearts">${'❤️'.repeat(d.hearts)}</div><div class="dc-desc">${d.desc.replace(/괴물이/g,'술래가').replace(/괴물/g,'술래')}</div></button>`;
      }).join('');
      const n = opt.count(sel);
      $('setup-count').innerHTML = n ? `<b>${n}</b>문제 중에서 나와요` : !sel.levels.length
        ? '<b class="warn">문제 난이도를 하나 이상 골라 주세요.</b>' : '<b class="warn">고른 범위에 문제가 없어요</b>';
      $('setup-go').disabled = !n;
      // 이벤트
      document.querySelectorAll('#setup-subjects [data-subj]').forEach(b => b.onclick = () => { toggle(sel.subjects, b.dataset.subj, !sel.subjects.includes(b.dataset.subj)); render(); });
      document.querySelectorAll('#setup-units [data-unit]').forEach(i => i.onchange = () => { toggle(sel.units, i.dataset.unit, i.checked); render(); });
      if (!levelsLocked) document.querySelectorAll('#setup-levels [data-lv]').forEach(i => i.onchange = () => { toggle(sel.levels, i.dataset.lv, i.checked); render(); });
      if (!gameLocked) document.querySelectorAll('#setup-diff [data-diff]').forEach(b => b.onclick = () => { sel.difficulty = b.dataset.diff; render(); });
    }
    $('setup-all').disabled = $('setup-none').disabled = locked;
    $('setup-all').onclick = () => { cat.forEach(s => { if (sel.subjects.includes(s.name)) s.units.forEach(u => toggle(sel.units, u.key, true)); }); render(); };
    $('setup-none').onclick = () => { cat.forEach(s => { if (sel.subjects.includes(s.name)) s.units.forEach(u => toggle(sel.units, u.key, false)); }); render(); };
    $('setup-back').onclick = () => { UI.hide('scr-setup'); opt.back(); };
    $('setup-go').onclick = () => { if (!opt.count(sel)) return; UI.hide('scr-setup'); opt.go(); };
    render();
    $('scr-setup').querySelector('.setup').scrollTop=0;
    UI.show('scr-setup');
  };

  // 수업 중에는 새로 연 화면마다 한 번만 자동 안내하고, 일시정지에서 다시 볼 수 있다.
  UI.tutorial = function (G, done, replay) {
    const use = G.touch ? '조사 버튼' : 'E 키';
    const steps = [
      ['hud-hearts', '하트는 내 목숨이에요',
        '술래에게 잡히면 하트가 하나 줄어요. 하트가 남아 있으면 교실에서 다시 시작하고, 모은 물건과 맞힌 문제는 그대로예요.'],
      ['stamina', '초록 막대는 달리기 체력이에요',
        (G.touch ? '왼쪽 조이스틱으로 움직이고 오른쪽 화면을 밀어 둘러봐요. 달리기 버튼을 눌러 뛰거나 걸어요.' :
        'WASD나 방향키로 움직이고 마우스로 둘러봐요. Shift를 누른 채 움직이면 달려요.') +
        ' <b>걸으면 체력이 다시 차요.</b> 뛰는 소리는 술래가 들을 수 있어요.'],
      ['hud-items', '준비물 5개를 모아요',
        '물건 가까이 가면 자동으로 챙겨요. 오른쪽 그림이 컬러로 바뀌면 찾은 거예요.',
        '<div class="guide-items">' + G.level.items.map(it => `<img src="${it.icon}" alt="${it.name}">`).join('') + '</div>'],
      ['hud-hints', '파란 상자 4개를 열어요',
        `상자 앞에서 <b>${use}</b>를 누르고 2문제를 맞히면 힌트가 나와요. 쪽지 4장의 문제를 풀고 답을 순서대로 놓으면 <b>현관 비밀번호</b>가 돼요. 수첩에서 다시 볼 수 있어요.`],
      ['minimap-box', '지도에서 길을 찾아요',
        '흰 화살표가 나예요. 지나간 곳만 밝혀져요. ' + (G.touch ? '지도를 누르면 커져요.' : 'M 키로 크게 볼 수 있어요.') +
        (G.cfg.difficulties[G.difficulty].mapMonsters ? ' 순한맛에서는 가까운 술래가 빨간 점으로 보여요.' : ''),
        '<div class="guide-key"><span>🟥 잠긴 문</span><span>🟩 열린 문</span><span>🟪 닫은 문</span><span>🟡 준비물</span><span>🔵 힌트 상자</span><span><b>▬</b> 현관 출구</span></div>'],
      ['guide-demo', '쫓기면 문을 닫아요',
        `잠긴 문은 1문제를 맞히면 열려요. 방에 들어서자마자 <b>${use}</b>를 누르면 뒤돌지 않아도 문이 닫혀요. 바깥 술래가 떠나면 문을 보고 다시 열어요. <b>준비물과 힌트를 다 모으면 중앙 현관으로!</b>`]
    ];
    let index = 0;
    const root = $('scr-guide'), spot = $('guide-spot'), next = $('guide-next');
    function locate() {
      const rect = $(steps[index][0]).getBoundingClientRect();
      Object.assign(spot.style, { left:rect.left-5+'px', top:rect.top-5+'px',
        width:rect.width+10+'px', height:rect.height+10+'px' });
    }
    function show() {
      const [id,title,body,extra] = steps[index];
      root.classList.toggle('side', index >= 2 && id !== 'guide-demo');
      $('guide-demo').classList.toggle('hidden', id !== 'guide-demo');
      $('guide-demo').textContent = G.touch ? '[조사]  5학년 1반 · 문 닫기' : '[E]  5학년 1반 · 문 닫기';
      $('guide-step').textContent = (index+1) + ' / ' + steps.length;
      $('guide-progress').style.width = ((index+1)/steps.length*100)+'%';
      $('guide-title').textContent = title;
      $('guide-text').innerHTML = body + (extra || '');
      $('guide-back').disabled = index === 0;
      next.textContent = index < steps.length-1 ? '다음 →' : replay ? '닫기' : '출발!';
      $('guide-card').scrollTop = 0;
      locate();
    }
    function finish() {
      if (G.state !== 'tutorial') return;
      removeEventListener('resize', locate);
      document.body.classList.remove('guiding');
      $('guide-demo').classList.add('hidden');
      $('hud').inert = false;
      UI.hide('scr-guide'); done();
    }
    $('guide-back').onclick = () => { if (index) { index--; show(); } };
    next.onclick = () => { if (index < steps.length-1) { index++; show(); } else finish(); };
    $('guide-skip').onclick = finish;
    $('hud').inert = true;
    document.body.classList.add('guiding');
    UI.show('scr-guide'); show();
    addEventListener('resize', locate);
    next.focus();
  };

  /* ---------- 하트 ---------- */
  UI.hearts = function (cur, max, breakIndex) {
    $('hud-hearts').innerHTML = Array.from({ length: max }, (_, i) =>
      `<span class="h ${i < cur ? 'on' : 'off'} ${i === breakIndex ? 'break' : ''}">${i < cur ? '❤️' : '🖤'}</span>`).join('');
  };
  UI.bigHearts = function (id, cur, max) {
    $(id).innerHTML = Array.from({ length: max }, (_, i) => `<span class="${i < cur ? 'on' : 'off'}">${i < cur ? '❤️' : '🖤'}</span>`).join('');
  };

  /* ---------- 잡혔을 때 효과 ---------- */
  UI.caughtFx = function (on, stamp, soft) {
    const fx = $('caught-fx');
    if (!on) { fx.className = ''; document.body.classList.remove('caught'); return; }
    $('caught-stamp').textContent = stamp || '잡혔다!';
    fx.className = 'on' + (soft ? ' soft' : '');
    document.body.classList.add('caught');
  };

  /* ---------- 쪽지 ---------- */
  UI.hint = function (h, done) {
    $('h-title').textContent = h.title; $('h-text').innerHTML = UI.fmt(h.text);
    UI.show('scr-hint');
    $('scr-hint').querySelector('.btn-close').onclick = () => { UI.hide('scr-hint'); done(); };
  };

  /* ---------- 수첩 ---------- */
  UI.notebook = function (G, done) {
    $('nb-items').innerHTML = G.level.items.map(it => `<li class="${G.inventory.has(it.id) ? 'got' : 'miss'}"><img src="${it.icon}" alt="${G.inventory.has(it.id) ? '챙김' : '미발견'}"><span>${G.inventory.has(it.id) ? '✓ ' : ''}${it.name}</span></li>`).join('');
    $('nb-hints').innerHTML = G.level.hints.map((h, i) => G.hintsFound.has(i)
      ? `<li class="got"><b>${i + 1}번째 자리</b> · ${UI.fmt(h.question)}</li>` : `<li class="miss">${i + 1}. ??? (아직 못 찾음)</li>`).join('');
    UI.show('scr-notebook');
    $('scr-notebook').querySelector('.btn-close').onclick = () => { UI.hide('scr-notebook'); done(); };
  };

  /* ---------- 비밀번호 ---------- */
  UI.keypad = function (len, check, done) {
    let code = '';
    const disp = () => { $('kp-display').textContent = code.padEnd(len, '_'); };
    $('kp-msg').textContent = '네 자리 비밀번호를 누르세요';
    const keys = $('kp-keys'); keys.innerHTML = '';
    const press = k => {
      if (k === '←') code = code.slice(0, -1);
      else if (k === '확인') {
        if (code.length < len) { $('kp-msg').textContent = '숫자를 다 누르세요'; return; }
        const ok = check(code);
        if (ok) { $('kp-msg').textContent = '철컥! 문이 열렸다!'; setTimeout(() => { UI.hide('scr-keypad'); done(true); }, 700); }
        else { $('kp-msg').textContent = '삐빅! 틀린 비밀번호'; code = ''; }
      } else if (code.length < len) code += k;
      disp();
    };
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '←', '0', '확인'].forEach(k => {
      const b = document.createElement('button'); b.textContent = k; b.onclick = () => press(k); keys.appendChild(b);
    });
    disp(); UI.show('scr-keypad');
    UI._kpKeys = e => {
      if (!$('scr-keypad').classList.contains('on')) return;
      if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('←'); else if (e.key === 'Enter') press('확인');
    };
    $('scr-keypad').querySelector('.btn-close').onclick = () => { UI.hide('scr-keypad'); done(false); };
  };

  document.addEventListener('keydown', e => { UI._quizKeys && UI._quizKeys(e); UI._kpKeys && UI._kpKeys(e); });

  UI.$ = $;
  window.UI = UI;
})();
