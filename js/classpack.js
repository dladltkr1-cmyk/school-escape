// 출제 범위는 게임과 교사용 QR에 내장된 동일한 문제은행으로 계산한다.
// 예전 QR에 class=1이 있어도 기기의 저장 자료를 읽거나 파일 선택을 요구하지 않는다.
(function () {
  const $ = id => document.getElementById(id);
  const bank = QBANK.list;
  const catalog = SETTINGS.catalog(bank).filter(s => s.count);
  const open = $('class-open'), dialog = $('class-dialog');
  open.textContent = '출제 범위 · ' + bank.length + '문제';
  $('class-status').textContent = '5학년 2학기 · ' + bank.length + '문제';
  $('class-file').innerHTML = catalog.map(s =>
    '<p><b>' + s.name + ' · ' + s.count + '문제</b><br>' +
    s.units.map(u => u.no + '단원 ' + u.count + '문제').join('　') + '</p>'
  ).join('');
  open.disabled = false;
  open.onclick = () => dialog.showModal();
  $('class-close').onclick = () => dialog.close();
  window.classReady = Promise.resolve();
})();
