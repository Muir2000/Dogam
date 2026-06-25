// 도감 샘플 데이터 — 유희왕 TCG / aespa 포토카드 / 원피스 피규어&굿즈

const SAMPLE_IPS = [
  {
    id: "ip-yugioh",
    name: "유희왕",
    color: "#4a9eff",
    rarities: [
      { name: "N",     color: "#94a3b8", icon: "·", weight: 1,  frame: "none",      effect: "none" },
      { name: "R",     color: "#60a5fa", icon: "◆", weight: 2,  frame: "simple",    effect: "none" },
      { name: "SR",    color: "#c084fc", icon: "★", weight: 5,  frame: "ornate",    effect: "sparkle" },
      { name: "UR",    color: "#facc15", icon: "✦", weight: 12, frame: "ornate",    effect: "holo" },
      { name: "SE",    color: "#f472b6", icon: "◈", weight: 30, frame: "legendary", effect: "holo" },
      { name: "UR홀로", color: "#fbbf24", icon: "✦", weight: 18, frame: "ornate",    effect: "holo" },
      { name: "프리즘", color: "#e879f9", icon: "❖", weight: 40, frame: "legendary", effect: "holo" },
    ],
    memo: "OCG 위주, 일본판/한국판 혼재",
  },
  {
    id: "ip-aespa",
    name: "aespa",
    color: "#f472b6",
    rarities: [
      { name: "일반",       color: "#94a3b8", icon: "·", weight: 1,  frame: "none",      effect: "none" },
      { name: "한정",       color: "#fb923c", icon: "◆", weight: 3,  frame: "simple",    effect: "none" },
      { name: "트레이딩",   color: "#60a5fa", icon: "★", weight: 4,  frame: "simple",    effect: "sparkle" },
      { name: "럭드",       color: "#c084fc", icon: "✦", weight: 10, frame: "ornate",    effect: "sparkle" },
      { name: "포카북",     color: "#fde047", icon: "◆", weight: 6,  frame: "ornate",    effect: "none" },
      { name: "폴라로이드", color: "#f472b6", icon: "◈", weight: 20, frame: "legendary", effect: "holo" },
    ],
    memo: "포토카드 + 굿즈",
  },
  {
    id: "ip-onepiece",
    name: "원피스",
    color: "#fb923c",
    rarities: [
      { name: "노멀",     color: "#94a3b8", icon: "·", weight: 1, frame: "none",      effect: "none" },
      { name: "한정",     color: "#fb923c", icon: "◆", weight: 3, frame: "simple",    effect: "none" },
      { name: "프리미엄", color: "#facc15", icon: "✦", weight: 8, frame: "legendary", effect: "holo" },
    ],
    memo: "피규어 + 굿즈 중심",
  },
  {
    id: "ip-pokemon",
    name: "포켓몬",
    color: "#facc15",
    rarities: [
      { name: "C",   color: "#94a3b8", icon: "·", weight: 1,  frame: "none",      effect: "none" },
      { name: "U",   color: "#60a5fa", icon: "◇", weight: 2,  frame: "none",      effect: "none" },
      { name: "R",   color: "#4ade80", icon: "◆", weight: 4,  frame: "simple",    effect: "none" },
      { name: "RR",  color: "#c084fc", icon: "★", weight: 8,  frame: "ornate",    effect: "sparkle" },
      { name: "SR",  color: "#facc15", icon: "✦", weight: 16, frame: "ornate",    effect: "holo" },
      { name: "HR",  color: "#f472b6", icon: "◈", weight: 40, frame: "legendary", effect: "holo" },
      { name: "AR",  color: "#e879f9", icon: "✦", weight: 22, frame: "ornate",    effect: "sparkle" },
      { name: "SAR", color: "#fb923c", icon: "◈", weight: 35, frame: "legendary", effect: "holo" },
    ],
    memo: "스칼렛&바이올렛",
  },
];

const SAMPLE_SERIES = [
  {
    id: "sr-lede",
    ipId: "ip-yugioh",
    name: "레전더리 듀얼리스트 - 매지컬 히어로",
    releaseDate: "2024-05-18",
    numberPattern: { prefix: "LEDE-JP", digits: 3, suffix: "" },
    rarities: ["N", "R", "SR", "UR", "SE", "UR홀로", "프리즘"],
  },
  {
    id: "sr-pp24",
    ipId: "ip-yugioh",
    name: "프리미엄 팩 2024",
    releaseDate: "2024-11-23",
    numberPattern: { prefix: "PP24-JP", digits: 3, suffix: "" },
    rarities: ["N", "R", "SR", "UR", "SE"],
  },
  {
    id: "sr-drama",
    ipId: "ip-aespa",
    name: "Drama (4th Mini Album)",
    releaseDate: "2023-11-10",
    numberPattern: { prefix: "DR-PC", digits: 2, suffix: "" },
    rarities: ["일반", "한정", "트레이딩", "럭드", "포카북"],
  },
  {
    id: "sr-armageddon",
    ipId: "ip-aespa",
    name: "Armageddon (1st Full Album)",
    releaseDate: "2024-05-27",
    numberPattern: { prefix: "AG-PC", digits: 2, suffix: "" },
    rarities: ["일반", "한정", "트레이딩", "폴라로이드"],
  },
  {
    id: "sr-fz",
    ipId: "ip-onepiece",
    name: "Figuarts ZERO",
    releaseDate: "2024-03-01",
    numberPattern: { prefix: "FZ-", digits: 3, suffix: "" },
    rarities: ["노멀", "한정", "프리미엄"],
  },
  {
    id: "sr-sv4",
    ipId: "ip-pokemon",
    name: "SV4a 샤이니 트레저ex",
    releaseDate: "2023-12-01",
    numberPattern: { prefix: "SV4a-", digits: 3, suffix: "" },
    rarities: ["C", "U", "R", "RR", "SR", "HR", "AR", "SAR"],
  },
];

// 캐릭터/멤버 풀
const CHAR_YGO = ["다크 매지션", "블랙 매지션 걸", "엘리멘틀 히어로", "사이버 드래곤", "푸른 눈의 백룡", "레드 아이즈 블랙 드래곤"];
const CHAR_AESPA = ["카리나", "지젤", "윈터", "닝닝"];
const CHAR_OP = ["루피", "조로", "나미", "상디", "쵸파", "로빈"];
const CHAR_PKM = ["피카츄", "이상해씨", "리자몽", "거북왕", "뮤츠", "이브이"];

let id = 0;
const nid = (p) => `${p}-${++id}`;

const mk = (ipId, seriesId, type, name, character, rarity, sequence, owned, extra={}) => ({
  id: nid("it"),
  ipId, seriesId, type, name, character, rarity, sequence,
  owned: !!owned,
  quantity: owned ? (extra.quantity ?? 1) : 0,
  acquiredDate: owned ? (extra.acquiredDate ?? "2024-08-12") : null,
  condition: owned ? (extra.condition ?? "미개봉") : "",
  version: extra.version || "",
  manufacturer: extra.manufacturer || "",
  goodsType: extra.goodsType || "",
  source: extra.source || "",
  memo: extra.memo || "",
  image: extra.image || null,
});

// 레전더리 듀얼리스트 (25종 카드 — 25개 중 보유 17)
const ITEMS_LEDE = (() => {
  const arr = [];
  const data = [
    ["다크 매지션 어드벤트", "다크 매지션", "UR", true],
    ["블랙 매지션 걸 어드벤트", "블랙 매지션 걸", "SE", true],
    ["매지션즈 발키리아", "블랙 매지션 걸", "SR", true],
    ["매지컬 익스플로전", "다크 매지션", "SR", false],
    ["고대 카드 매지션", "다크 매지션", "R", true],
    ["매직 갤러리", "다크 매지션", "N", true],
    ["엘리멘틀 히어로 네오스", "엘리멘틀 히어로", "UR홀로", true],
    ["엘리멘틀 히어로 페더맨", "엘리멘틀 히어로", "R", true],
    ["엘리멘틀 히어로 스파크맨", "엘리멘틀 히어로", "R", true],
    ["엘리멘틀 히어로 버블맨", "엘리멘틀 히어로", "N", false],
    ["엘리멘틀 히어로 와일드맨", "엘리멘틀 히어로", "N", true],
    ["엘리멘틀 히어로 클레이맨", "엘리멘틀 히어로", "N", true],
    ["사이버 드래곤", "사이버 드래곤", "UR", true],
    ["사이버 드래곤 노바", "사이버 드래곤", "SR", false],
    ["사이버 트윈 드래곤", "사이버 드래곤", "SR", true],
    ["사이버틱 와이번", "사이버 드래곤", "R", true],
    ["사이버 베리어 드래곤", "사이버 드래곤", "R", false],
    ["퓨전", "엘리멘틀 히어로", "N", true],
    ["사이버넷 코덱", "사이버 드래곤", "N", false],
    ["오버로드 퓨전", "엘리멘틀 히어로", "프리즘", true],
    ["미라클 퓨전", "엘리멘틀 히어로", "SR", true],
    ["다크 매직 어택", "다크 매지션", "N", false],
    ["블랙 매직 리츄얼", "다크 매지션", "N", false],
    ["매지션의 신성한 봉인", "다크 매지션", "R", true],
    ["사이버 드래곤 인피니티", "사이버 드래곤", "UR홀로", false],
  ];
  data.forEach((d, i) => arr.push(mk("ip-yugioh", "sr-lede", "카드", d[0], d[1], d[2], i+1, d[3])));
  return arr;
})();

// 프리미엄 팩 2024 (12종, 8 보유)
const ITEMS_PP24 = (() => {
  const arr = [];
  const data = [
    ["푸른 눈의 카오스 MAX 드래곤", "푸른 눈의 백룡", "SE", true],
    ["붉은 눈의 카오스 드래곤 LV8", "레드 아이즈 블랙 드래곤", "SE", true],
    ["혼돈의 흑마술사", "다크 매지션", "UR", true],
    ["혼돈의 백마술사", "블랙 매지션 걸", "UR", false],
    ["카오스 임페리얼 드래곤", "푸른 눈의 백룡", "SR", true],
    ["카오스 어드벤스", "푸른 눈의 백룡", "SR", false],
    ["혼돈의 의식", "다크 매지션", "R", true],
    ["빛과 어둠의 용", "푸른 눈의 백룡", "R", true],
    ["혼돈의 마전사", "다크 매지션", "R", false],
    ["혼돈의 흑마도", "다크 매지션", "N", true],
    ["혼돈의 결계", "푸른 눈의 백룡", "N", false],
    ["혼돈의 부활", "레드 아이즈 블랙 드래곤", "N", true],
  ];
  data.forEach((d, i) => arr.push(mk("ip-yugioh", "sr-pp24", "카드", d[0], d[1], d[2], i+1, d[3])));
  return arr;
})();

// aespa Drama 포카 (16종, 9 보유)
const ITEMS_DRAMA = (() => {
  const arr = [];
  const members = CHAR_AESPA;
  const versions = ["Drama", "Press"];
  let seq = 1;
  members.forEach(m => {
    versions.forEach((v, vi) => {
      arr.push(mk("ip-aespa", "sr-drama", "카드", `${m} ${v} ver. #${vi+1}`, m, "일반", seq, seq % 2 === 0,
        { version: v, source: "앨범 봉입" }));
      seq++;
    });
  });
  // 럭드 4종
  members.forEach(m => {
    arr.push(mk("ip-aespa", "sr-drama", "카드", `${m} 럭드 카드`, m, "럭드", seq, seq === 9 || seq === 11,
      { version: "럭드", source: "행운 추첨" }));
    seq++;
  });
  // 포카북 4종
  members.forEach(m => {
    arr.push(mk("ip-aespa", "sr-drama", "카드", `${m} 포카북`, m, "포카북", seq, seq < 14,
      { version: "포카북", source: "예약구매 특전" }));
    seq++;
  });
  return arr;
})();

// aespa Armageddon (8종, 3 보유)
const ITEMS_ARMA = (() => {
  const arr = [];
  CHAR_AESPA.forEach((m, i) => {
    arr.push(mk("ip-aespa", "sr-armageddon", "카드", `${m} Armageddon ver.A`, m, "일반", i*2+1, i < 2));
    arr.push(mk("ip-aespa", "sr-armageddon", "카드", `${m} Armageddon ver.B`, m, "폴라로이드", i*2+2, i === 0));
  });
  return arr;
})();

// 원피스 Figuarts ZERO (6종, 4 보유)
const ITEMS_FZ = (() => {
  const arr = [];
  const data = [
    ["몽키 D. 루피 기어 5", "루피", "프리미엄", true, "반다이"],
    ["로로노아 조로 삼도류", "조로", "한정", true, "반다이"],
    ["나미 클리마 택트", "나미", "노멀", true, "반다이"],
    ["빈스모크 상디 디아블 잠브", "상디", "한정", false, "반다이"],
    ["니코 로빈 시 데보라", "로빈", "노멀", true, "반다이"],
    ["토니토니 쵸파 몬스터 포인트", "쵸파", "프리미엄", false, "반다이"],
  ];
  data.forEach((d, i) => arr.push(mk("ip-onepiece", "sr-fz", "피규어", d[0], d[1], d[2], i+1, d[3],
    { manufacturer: d[4], condition: "미개봉" })));
  return arr;
})();

// 원피스 시리즈 없는 굿즈 (직속, 5종 4보유)
const ITEMS_OP_LOOSE = (() => {
  const data = [
    ["루피 아크릴 스탠드", "루피", "굿즈", "아크릴 스탠드", "한정", true, "원피스 전시회 2024"],
    ["조로 키링", "조로", "굿즈", "키링", "노멀", true, "도쿄 원피스 타워"],
    ["나미 마그넷", "나미", "굿즈", "마그넷", "노멀", false, "이치반쿠지 G상"],
    ["밀짚모자 해적단 배지 세트", "루피", "굿즈", "배지", "한정", true, "콜라보 카페"],
    ["원피스 25주년 스티커북", "루피", "굿즈", "스티커", "프리미엄", true, "정식 발매"],
  ];
  return data.map((d, i) => ({
    ...mk("ip-onepiece", null, d[2], d[0], d[1], d[4], i+1, d[5], { goodsType: d[3], source: d[6] }),
  }));
})();

// 포켓몬 SV4a (10종, 0 보유 — 새로 시작한 시리즈 느낌)
const ITEMS_SV4 = (() => {
  const arr = [];
  const data = [
    ["피카츄 ex", "피카츄", "RR", false],
    ["리자몽 ex", "리자몽", "SAR", false],
    ["거북왕 ex", "거북왕", "SR", false],
    ["이상해꽃 ex", "이상해씨", "SR", false],
    ["뮤츠 ex", "뮤츠", "RR", false],
    ["이브이 AR", "이브이", "AR", false],
    ["피카츄 AR", "피카츄", "AR", false],
    ["리자몽 R", "리자몽", "R", false],
    ["피카츄 C", "피카츄", "C", false],
    ["이브이 C", "이브이", "C", false],
  ];
  data.forEach((d, i) => arr.push(mk("ip-pokemon", "sr-sv4", "카드", d[0], d[1], d[2], i+1, d[3])));
  return arr;
})();

const SAMPLE_ITEMS = [
  ...ITEMS_LEDE, ...ITEMS_PP24,
  ...ITEMS_DRAMA, ...ITEMS_ARMA,
  ...ITEMS_FZ, ...ITEMS_OP_LOOSE,
  ...ITEMS_SV4,
];

// 앨범
const SAMPLE_ALBUMS = [
  {
    id: "al-fav",
    name: "최애 BEST",
    coverImage: null,
    description: "가장 아끼는 것들만",
  },
  {
    id: "al-gift",
    name: "생일선물 받은 것들",
    coverImage: null,
    description: "2024 생일 위시 컴플리트",
  },
  {
    id: "al-trade",
    name: "교환 가능",
    coverImage: null,
    description: "양도 OK 리스트",
  },
];

// 임의 참조 — 앨범에 아이템 담기
const SAMPLE_ALBUM_REFS = (() => {
  const refs = [];
  let rid = 0;
  // 최애 BEST
  SAMPLE_ITEMS.filter(i => i.rarity === "SE" || i.rarity === "UR홀로" || i.rarity === "프리미엄")
    .slice(0, 7)
    .forEach(i => refs.push({ id: `ar-${++rid}`, albumId: "al-fav", itemId: i.id }));
  // 생일선물
  SAMPLE_ITEMS.filter(i => i.owned).slice(0, 8).forEach(i => refs.push({ id: `ar-${++rid}`, albumId: "al-gift", itemId: i.id }));
  // 교환 가능
  SAMPLE_ITEMS.filter(i => i.quantity > 1 || (i.owned && i.rarity === "N")).slice(0, 6)
    .forEach(i => refs.push({ id: `ar-${++rid}`, albumId: "al-trade", itemId: i.id }));
  return refs;
})();

// 서버 연동 후 API에서 데이터를 가져오므로 빈 상태로 초기화
// (샘플 데이터는 위에 정의되어 있으며 필요 시 참고용으로 활용)
const INITIAL_DB = {
  ips: [],
  series: [],
  items: [],
  albums: [],
  albumRefs: [],
  sleeves: [],
  sleeveKits: [],
  cardStandards: [],
  sets: [],
  sleeveBrands: [],
  sleeveMaterials: ["PP","CPP","OPP","PET","PVC","아크릴","가죽","종이","패브릭","기타"],
};

window.INITIAL_DB = INITIAL_DB;
