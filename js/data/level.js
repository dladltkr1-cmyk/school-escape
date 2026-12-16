/* =========================================================
   학교 지도 · 준비물 · 힌트 · 비밀번호
   ---------------------------------------------------------
   한 칸 = 2m. 글자 하나가 바닥 한 칸이에요. 줄 길이는 모두 같아야 해요.

   #  벽            .  복도           D  잠긴 문(문제를 풀어야 열림)
   d  열린 문       E  중앙 현관 출구  S  시작 위치
   c  교실 바닥     s  과학실         m  음악실       t  교무실
   l  도서관        g  체육관         h  보건실       e  현관
   n  배구 네트(못 지나감)
   T  안경쌤 출발   V  스파이크맨 출발
   1~5 준비물       w x y z 비밀번호 힌트 상자(순서대로 1~4번)
   ========================================================= */
window.LEVEL = {
  map: [
    '############################################',
    '#cccccccccc#cccccccccc#ssssssssss#mmmmmmmmm#',
    '#ccccccc1cc#cccccccccc#ssssssswss#mmmmmmmmm#',
    '#ccSccccccc#ccc2cccccc#ssssssssss#mmmmmmmmm#',
    '#cccccccccc#cccccccccc#ssssssssss#mmmmmm3mm#',
    '#cccccccccc#cccccccccc#ssssssssss#mmmmmmmmm#',
    '#cccccccccc#cccccccccc#ssssssssss#mmmmmmmmm#',
    '#cccccccccc#cccccccccc#ssssssssss#mmmmmmmmm#',
    '#cccccccccc#cccccccccc#ssssssssss#mmmmmmmmm#',
    '########d##########D#####D##########D#######',
    '#..........................................#',
    '#..........................................#',
    '####d#####..#####D##############D###########',
    '#tttttttt#..#lllllllll#gggggggggggggggggggg#',
    '#tttttTtt#..#lllllllll#gggggggggggggggggggg#',
    '#tttttttt#..#lllllllll#gggggggggggggggggggg#',
    '#tttttttt#..#lllllllll#gggggggggggggggggggg#',
    '#tttttttt#..#lllllllll#ggggggggggVggggggggg#',
    '#t5tttttt#..#llllllxll#gggggggggggggggggggg#',
    '#tttttttt#..#lllllllll#gggggggggggggggggggg#',
    '#tttttttt#..#lllllllll#gggnnnnnnnnnnnnnnggg#',
    '##########..###########gggggggggggggggggggg#',
    '#.....................#gggggggggggggggggggg#',
    '#.....................#gggggggggggggggggggg#',
    '###....##########D#####gggggggggggggggggggg#',
    '#eeeeeeee####hhhhhhhhh#gggggggggggggggggggg#',
    '#eeeeeeee####hhhhhhyhh#ggggggggggggggggg4gg#',
    '#eeeeeeee####hhhhhhhhh#ggzggggggggggggggggg#',
    '#eeeeeeee####hhhhhhhhh#gggggggggggggggggggg#',
    '####EE######################################'
  ],

  // 방 이름 (at = 그 방 안의 아무 칸 [x, y])
  rooms: [
    { name: '5학년 1반', at: [3, 3],   kind: 'classroom', board: '숙제 안 한 사람은... 남아라' },
    { name: '5학년 2반', at: [15, 3],  kind: 'classroom', board: '내일 준비물 꼭 챙기기!' },
    { name: '과학실',    at: [28, 4],  kind: 'science',   board: '실험 중 뛰지 마시오' },
    { name: '음악실',    at: [38, 4],  kind: 'music',     board: '♪ 리코더 시험 다음 주 ♪' },
    { name: '교무실',    at: [4, 16],  kind: 'office' },
    { name: '도서관',    at: [16, 16], kind: 'library' },
    { name: '체육관',    at: [30, 15], kind: 'gym' },
    { name: '보건실',    at: [16, 26], kind: 'nurse' },
    { name: '중앙 현관', at: [4, 26],  kind: 'entrance' }
  ],

  // 준비물: 지도 숫자 1~5와 순서가 같아요. icon 그림이 있으면 그걸 쓰고, 없으면 emoji로 보여요.
  items: [
    { id: 'notebook',   name: '알림장',        emoji: '📒', icon: 'assets/items/notebook.png',
      msg: '알림장을 찾았다! <br>“내일 준비물: 필통, 리코더, 체육복, 실내화 주머니.<br>현관 비밀번호는 파란 상자 네 곳에 숨겨 두었다.”' },
    { id: 'pencilcase', name: '필통',          emoji: '✏️', icon: 'assets/items/pencilcase.png', msg: '필통을 챙겼다!' },
    { id: 'recorder',   name: '리코더',        emoji: '🎵', icon: 'assets/items/recorder.png',   msg: '리코더를 챙겼다!' },
    { id: 'gymsuit',    name: '체육복',        emoji: '👕', icon: 'assets/items/gymsuit.png',    msg: '체육복을 챙겼다! 땀 냄새가 난다…' },
    { id: 'shoebag',    name: '실내화 주머니', emoji: '👟', icon: 'assets/items/shoebag.png',    msg: '압수당했던 실내화 주머니를 되찾았다!' }
  ],

  // 지도 순서대로 네 상자의 위치와 방향만 고정한다.
  hints: [
    { angle: 0, title: '과학실 상자 속 쪽지' },
    { angle: Math.PI, title: '도서관 상자 속 쪽지' },
    { angle: Math.PI, title: '보건실 상자 속 쪽지' },
    { angle: Math.PI / 2, title: '체육관 상자 속 쪽지' }
  ],

  // 배열의 줄 번호(0~9)가 답이다. 모든 문제는 한 자리 숫자로 답한다.
  facts: [
    ['뱀 한 마리의 다리는 몇 개일까요?', '원의 꼭짓점은 몇 개일까요?', '공을 모두 꺼낸 상자에 남은 공은 몇 개일까요?', '0부터 9까지의 숫자 중 가장 작은 수는 무엇일까요?'],
    ['일각수 유니콘의 이마에 난 뿔은 몇 개일까요?', '한글 ‘가’는 몇 글자일까요?', '외발자전거의 바퀴는 몇 개일까요?', '열두 달은 몇 년일까요?'],
    ['토끼 한 마리의 귀는 몇 개일까요?', '자전거 한 대의 페달은 몇 개일까요?', '한 켤레의 운동화는 모두 몇 짝일까요?', '참새 한 마리의 날개는 몇 개일까요?'],
    ['세발자전거의 바퀴는 몇 개일까요?', '삼각형의 변은 몇 개일까요?', '가위바위보에서 낼 수 있는 손 모양은 몇 가지일까요?', '‘무지개’는 한글로 몇 글자일까요?'],
    ['호랑이 한 마리의 다리는 몇 개일까요?', '우리나라의 계절은 몇 가지일까요?', '정사각형의 꼭짓점은 몇 개일까요?', '태극기의 모서리에 있는 괘는 모두 몇 개일까요?'],
    ['보통 사람의 한 손에는 손가락이 몇 개일까요?', '올림픽 오륜기의 고리는 몇 개일까요?', '오각형의 변은 몇 개일까요?', '‘방과후탈출’은 한글로 몇 글자일까요?'],
    ['개미 한 마리의 다리는 몇 개일까요?', '정육면체의 면은 몇 개일까요?', '초등학교는 몇 학년까지 있을까요?', '벌 한 마리의 다리는 몇 개일까요?'],
    ['일주일은 며칠일까요?', '동화 속 백설공주와 함께 사는 난쟁이는 몇 명일까요?', '북두칠성을 이루는 별은 몇 개일까요?', '도, 레, 미, 파, 솔, 라, 시는 모두 몇 음일까요?'],
    ['문어 한 마리의 다리는 몇 개일까요?', '거미 한 마리의 다리는 몇 개일까요?', '팔각형의 변은 몇 개일까요?', '정육면체의 꼭짓점은 몇 개일까요?'],
    ['한 자리 자연수 중 가장 큰 수는 무엇일까요?', '3줄에 3칸씩 있는 빙고판은 모두 몇 칸일까요?', '달력에서 10월 바로 앞은 몇 월일까요?', '야구에서 수비하는 한 팀의 선수는 몇 명일까요?']
  ],

  password: '',
  newClues() {
    const key = 'school-escape-last-code';
    let previous = this.password;
    if (!previous) {
      try { previous = localStorage.getItem(key) || ''; } catch (e) {}
    }
    const random = n => Math.floor(Math.random() * n);
    const pick = list => list[random(list.length)];
    // 이전 번호를 제외한 네 자리에서 고른다. 맨 앞의 0도 유지한다.
    const skip = /^[0-9]{4}$/.test(previous) ? Number(previous) : -1;
    let number = random(skip < 0 ? 10000 : 9999);
    if (skip >= 0 && number >= skip) number++;
    this.password = String(number).padStart(4, '0');
    try { localStorage.setItem(key, this.password); } catch (e) {}

    const previousQuestions = this.hints.map(h => h.question);
    const used = new Set();
    const positions = ['첫째', '둘째', '셋째', '넷째'];
    const slots = [0, 1, 2, 3];
    const factSlots = new Set();
    while (factSlots.size < 2) factSlots.add(slots.splice(random(slots.length), 1)[0]);
    this.hints.forEach((hint, i) => {
      const digit = Number(this.password[i]);
      const options = [];
      if (factSlots.has(i)) {
        options.push(...this.facts[digit]);
      } else {
        // 뺄셈은 0 이상, 나눗셈은 나머지가 없도록 만든다.
        for (let n = 2; n <= 9; n++) {
          options.push(`${digit+n} − ${n} = ?`);
          if (digit > 0) options.push(`${digit*n} ÷ ${n} = ?`);
          if (digit > n) options.push(`${n} + ${digit-n} = ?`);
        }
      }
      const fresh = options.filter(q => !used.has(q) && !previousQuestions.includes(q));
      hint.question = pick(fresh.length ? fresh : options.filter(q => !used.has(q)));
      used.add(hint.question);
      hint.text = `현관 비밀번호 <b>${positions[i]} 자리</b><br>${hint.question}`;
    });
  },

  // 복도 벽 포스터 문구
  posters: ['복도에서 뛰지 않기', '바른 말 고운 말', '손을 깨끗이 씻어요', '준비물은 전날 챙기기', '뒤를 조심하세요…', '숙제 검사 매일 함', '조용히!', '배구부 신입 모집']
};
