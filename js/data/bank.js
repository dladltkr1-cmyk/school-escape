/* =========================================================
   문제 은행 공통 틀 (고칠 필요 없음)
   ---------------------------------------------------------
   과목·단원별 파일(math_u1.js, social.js …)이 QBANK.add(…)로 문제를 넣습니다.
   새 과목 파일을 만들면 index.html에 <script src="js/data/파일이름.js"></script> 한 줄만 추가하세요.

   ■ 문제 하나의 모양
     객관식: { no:'9', q:'문제', options:['①','②',…], answer:5, explain:'풀이' }
             answer는 정답 번호(①=1). 정답이 여러 개면 answer:[1,4]
     주관식: { no:'10', q:'문제', answer:'2.71', suffix:'cm', explain:'풀이' }
             answer에 '/'가 있으면(예: '6 3/4', '1/24') 분수 입력 칸이 나옵니다.
             여러 답을 인정하려면 answer:['정호','정호이']
     그림:   img:'u1b1_1.png'  (assets/questions/ 폴더 안 파일)
             문장·보기 안에 그림을 넣으려면 [img:파일이름.png]
     분수:   {3/4}  대분수 {2 1/6}
   ========================================================= */
window.QBANK = {
  list: [],
  // meta: { subject:'수학', unit:'1. 수의 범위와 어림하기', set:'기본1' }
  add: function (meta, items) {
    const lv = /기초/.test(meta.set) ? '기초' : /심화/.test(meta.set) ? '심화' : '기본';
    items.forEach(it => {
      const q = Object.assign({}, it, { subject: meta.subject, unit: meta.unit, set: meta.set, level: meta.level || lv });
      q.id = `${q.subject}|${q.unit}|${q.set}|${q.no}`;
      q.type = q.options ? 'choice' : 'input';
      this.list.push(q);
    });
  },
  // 표 만들기: QBANK.table([['이름','주영'],['기록','136']], '제목')
  table: function (rows, caption) {
    return '<table class="qt">' + (caption ? `<caption>${caption}</caption>` : '') +
      rows.map((r, i) => '<tr>' + r.map((c, j) => (i === 0 || j === 0) ? `<th>${c}</th>` : `<td>${c}</td>`).join('') + '</tr>').join('') + '</table>';
  },
  // 보기 상자(㉠ ㉡ …): QBANK.box('㉠ …', '㉡ …')
  box: function () { return '<div class="qbox">' + Array.from(arguments).join('<br>') + '</div>'; }
};
