/* =========================================================
   게임 설정 파일 (선생님이 숫자만 바꿔도 되는 곳)
   ========================================================= */
window.GAME_CONFIG = {
  title: '방과후 탈출',
  subtitle: '깜빡 잠든 사이, 학교에 갇혀 버렸다',

  // 처음 고르는 게임 난이도: 'easy' / 'normal' / 'hard'. 게임 설정 화면에서 바꿀 수 있어요.
  difficulty: 'easy',

  // 게임 난이도별 규칙
  //  hearts: 하트(목숨) 수 — 괴물에게 잡히면 1개씩 줄고, 0이 되면 게임 끝
  //  monsterSpeed: 괴물 속도 배율, monsterSight: 괴물 시야 배율
  //  mapMonsters: 미니맵에 가까이 있는 괴물을 보여 줄지
  difficulties: {
    easy:   { label: '순한맛', emoji: '🍼', hearts: 5, monsterSpeed: 0.8,  monsterSight: 0.8, mapMonsters: true,  desc: '하트 5개 · 괴물이 느려요 · 지도에 괴물 표시' },
    normal: { label: '보통맛', emoji: '🌶️', hearts: 3, monsterSpeed: 1.0,  monsterSight: 1.0, mapMonsters: false, desc: '하트 3개 · 보통 속도' },
    hard:   { label: '매운맛', emoji: '🔥', hearts: 1, monsterSpeed: 1.12, monsterSight: 1.2, mapMonsters: false, desc: '하트 1개 · 괴물이 빠르고 눈이 좋아요' }
  },

  // 잡혔을 때 다시 일어나는 곳에서 괴물이 바로 못 잡게 하는 시간(초)
  respawnSafeTime: 4,

  // 하트를 모두 잃은 뒤 '다시 도전': false = 처음부터 / true = 모은 준비물·연 문은 그대로
  keepProgressOnDeath: false,

  // 과목 목록과 QR 링크용 짧은 코드(새 과목을 넣으면 여기에도 추가)
  subjects: [
    { name: '수학', code: 'm', emoji: '➗' },
    { name: '사회', code: 's', emoji: '🗺️' },
    { name: '과학', code: 'c', emoji: '🔬' }
  ],

  // 플레이어
  player: {
    walkSpeed: 3.2,       // m/s
    runSpeed: 5.6,
    staminaMax: 100,
    staminaDrain: 24,     // 달릴 때 초당 감소
    staminaRegen: 16,     // 쉴 때 초당 회복
    height: 1.45,         // 눈높이(5학년 키)
    radius: 0.3,
    mouseSensitivity: 0.0022
  },

  // 괴물 기본값 (난이도 배율이 곱해짐)
  monsters: {
    teacher:    { name: '안경쌤',     walk: 1.7, chase: 3.7, sight: 15, startDelay: 10, giveUp: 5 },
    volleyball: { name: '스파이크맨', walk: 2.0, chase: 4.5, sight: 18, startDelay: 0,  giveUp: 4 }
  },
  catchDistance: 0.95,     // 이 거리 안으로 들어오면 잡힘(하트 1개 감소)

  // 미니맵(오른쪽 위). M 키 또는 지도를 눌러 크게 보기
  minimap: {
    cell: 5,               // 작은 지도에서 한 칸의 크기(px)
    bigCell: 13,           // 크게 볼 때 한 칸의 크기(px)
    revealRadius: 3,       // 걸어간 곳 주변 몇 칸까지 밝혀질지
    revealRooms: true,     // 방에 들어가면 그 방 전체가 지도에 나타남
    monsterRange: 14       // 괴물 표시 난이도일 때, 이 거리(m) 안의 괴물만 표시
  },

  // 소리 (0~1). 설정 화면·일시정지에서 바꾸면 그 컴퓨터에 기억돼요
  sound: { music: 0.6, effects: 0.8, useMp3: false },

  // 조명 연출
  lights: {
    ceiling: 0.80,        // 형광등이 주변을 밝히는 세기
    flashlight: 1.32,     // 손전등 밝기 (거리와 범위는 유지)
    poolSize: 6,           // 실제로 켜지는 전등 수(성능). 크롬북이 느리면 4로
    flickerChance: 0.12,   // 전등 하나가 초당 깜빡이기 시작할 확률
    globalFlickerEvery: [18, 35], // 학교 전체가 깜빡이는 간격(초)
    blackoutOnWrong: 2.2   // 오답 시 정전 시간(초)
  },

  // 분수 답: true = 약분까지 해야 정답(기약분수·대분수), false = 값만 같으면 정답
  fractionMustSimplify: true,

  // 공포 수위: 잡힐 때 화면 흔들림 등. 0 = 아주 순하게, 1 = 기본
  scareLevel: 1
};
