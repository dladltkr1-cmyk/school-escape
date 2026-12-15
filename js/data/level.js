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

  // 비밀번호 힌트 쪽지: 지도 글자 w, x, y, z와 순서가 같아요. 쪽지 자체가 계산 문제예요.
  hints: [
    { angle: 0, title: '과학실 상자 속 쪽지', text: '현관 비밀번호 <b>첫째</b> 자리 = {2/3} × 6' },
    { angle: Math.PI, title: '도서관 상자 속 쪽지',   text: '현관 비밀번호 <b>둘째</b> 자리 = 0.5 × 14' },
    { angle: Math.PI, title: '보건실 상자 속 쪽지',   text: '현관 비밀번호 <b>셋째</b> 자리 = 직육면체의 꼭짓점 수 ÷ 4' },
    { angle: Math.PI / 2, title: '체육관 상자 속 쪽지',      text: '현관 비밀번호 <b>넷째</b> 자리 = 3, 5, 7, 9의 평균' }
  ],

  // 위 힌트 4개를 풀면 나오는 비밀번호 (4 / 7 / 2 / 6)
  password: '4726',

  // 복도 벽 포스터 문구
  posters: ['복도에서 뛰지 않기', '바른 말 고운 말', '손을 깨끗이 씻어요', '준비물은 전날 챙기기', '뒤를 조심하세요…', '숙제 검사 매일 함', '조용히!', '배구부 신입 모집']
};
