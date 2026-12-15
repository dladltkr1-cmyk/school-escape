// 반별 문제는 학생 기기에서만 읽는다. 같은 브라우저에서 다음 접속 때도 쓸 수 있게 보관한다.
window.classReady = (async function () {
  const digest = 'e57a5f8c893017c55bd11c692546dd696648170f0bba55037e2f9f5346187138';
  const $ = id => document.getElementById(id);
  const required = new URLSearchParams(location.search).get('class') === '1';
  const input = $('class-file'), button = $('class-open'), status = $('class-status');
  const dialog = $('class-dialog');
  const report = msg => { status.textContent = msg; };
  const db = await new Promise(resolve => {
    try {
      const req = indexedDB.open('school-escape-class-v1', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('packs');
      req.onerror = req.onblocked = () => resolve(null);
      req.onsuccess = () => resolve(req.result);
    } catch (_) { resolve(null); }
  });
  function storage(mode, data) {
    return new Promise((resolve,reject) => {
      if (!db) return reject(new Error('storage'));
      const tx = db.transaction('packs',mode === 'get' ? 'readonly' : 'readwrite');
      const op = tx.objectStore('packs');
      const req = mode === 'put' ? op.put(data,digest) : op[mode](digest);
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(new Error('storage'));
    });
  }
  async function parse(data) {
    const bytes = await crypto.subtle.digest('SHA-256',data);
    if (Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2,'0')).join('') !== digest) throw new Error('file');
    return JSON.parse(new TextDecoder().decode(data));
  }
  const base = QBANK.list.slice();
  function apply(pack){
    QBANK.list.splice(0,QBANK.list.length,...(pack ? pack.list : base));
    QBANK.images = pack ? pack.images : null;
    button.textContent = pack ? '우리 반 · 724문항' : '우리 반 문제 불러오기';
    $('class-remove').hidden = !pack;
    if ($('class-note')) $('class-note').textContent = pack ?
      '우리 반 모드 · 학생 기기에서도 처음 한 번은 같은 문제 파일이 필요해요.' :
      '연습 모드 · 단원평가용 QR은 우리 반 문제를 불러온 뒤 만들어 주세요.';
  }
  let current = null;
  try { const saved = await storage('get'); if (saved) current = await parse(saved); } catch (_) {}
  apply(current);
  let release;
  const waiting = new Promise(resolve => {release = resolve;});
  const locked = required && !current;
  button.disabled = false;
  button.onclick = () => {
    report(current ? '이 브라우저에 우리 반 문제가 준비되어 있어요.' : '선생님이 나눠 준 class-724.json 파일을 선택해 주세요.');
    dialog.showModal();
  };
  $('class-close').onclick = () => dialog.close();
  $('class-remove').onclick = async () => {
    try { await storage('delete'); } catch (_) {}
    location.reload();
  };
  input.onchange = async () => {
    const f = input.files[0];
    if (!f) return;
    input.value = '';
    let data, pack;
    try {
      if (f.size > 10000000) throw new Error('size');
      data = await f.arrayBuffer(); pack = await parse(data);
    } catch (_) { report('파일을 확인해 주세요. 선생님이 나눠 준 class-724.json 원본이 필요해요.'); return; }
    let saved = true;
    try { await storage('put',data); } catch (_) { saved = false; }
    if (locked && !current) { current = pack; apply(pack); $("class-close").hidden = false; dialog.oncancel = null; dialog.close(); release(); }
    else if (saved) location.reload();
    else report('브라우저 저장 공간을 사용할 수 없어요. 일반 창에서 열거나 수업용 QR로 접속해 주세요.');
  };
  if (locked) {
    $('class-close').hidden = true;
    dialog.oncancel = e => e.preventDefault();
    button.click();
    await waiting;
  }
})();
