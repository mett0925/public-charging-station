// 한국환경공단 전기자동차 충전소 정보 API (data.go.kr 15076352)
export const regionList = [
  { zcode: "11", name: "서울" },
  { zcode: "26", name: "부산" },
  { zcode: "27", name: "대구" },
  { zcode: "28", name: "인천" },
  { zcode: "29", name: "광주" },
  { zcode: "30", name: "대전" },
  { zcode: "31", name: "울산" },
  { zcode: "36", name: "세종" },
  { zcode: "41", name: "경기" },
  { zcode: "42", name: "강원" },
  { zcode: "43", name: "충북" },
  { zcode: "44", name: "충남" },
  { zcode: "45", name: "전북" },
  { zcode: "46", name: "전남" },
  { zcode: "47", name: "경북" },
  { zcode: "48", name: "경남" },
  { zcode: "50", name: "제주" },
];

export const chargerTypeName = {
  "01": "DC차데모",
  "02": "AC완속",
  "03": "DC차데모+AC3상",
  "04": "DC콤보",
  "05": "DC차데모+DC콤보",
  "06": "DC차데모+AC3상+DC콤보",
  "07": "AC3상",
  "08": "DC콤보(완속)",
};

export const chargerStatName = {
  1: "통신이상",
  2: "충전대기",
  3: "충전중",
  4: "운영중지",
  5: "점검중",
  9: "상태미확인",
};

const SLOW_TYPES = ["02", "08"];
export const isFast = (chgerType) => !SLOW_TYPES.includes(chgerType);
export const isAvailable = (stat) => String(stat) === "2";

// API는 충전기 1대가 1행 → 충전소(statId) 단위로 묶음
export const parseStations = (json) => {
  // 인증키 오류는 게이트웨이가 다른 모양으로 응답함
  const authError = json.OpenAPI_ServiceResponse?.cmmMsgHeader;
  if (authError) {
    throw new Error(`API 인증 오류: ${authError.errMsg || authError.returnAuthMsg} (.env의 EV_API_KEY 확인)`);
  }
  if (json.resultCode && json.resultCode !== "00") {
    throw new Error(json.resultMsg || `API 오류 (${json.resultCode})`);
  }
  const raw = json.items?.item ?? [];
  const items = Array.isArray(raw) ? raw : [raw];
  const byId = new Map();

  for (const it of items) {
    if (it.delYn === "Y") continue;
    const station = byId.get(it.statId) ?? {
      statId: it.statId,
      statNm: it.statNm,
      addr: it.addr,
      lat: Number(it.lat),
      lng: Number(it.lng),
      useTime: it.useTime,
      busiNm: it.busiNm,
      busiCall: it.busiCall,
      parkingFree: it.parkingFree === "Y",
      chargers: [],
    };
    station.chargers.push({
      chgerId: it.chgerId,
      chgerType: it.chgerType,
      stat: String(it.stat),
      output: it.output,
    });
    byId.set(it.statId, station);
  }

  return {
    totalCount: Number(json.totalCount) || items.length,
    stations: [...byId.values()],
  };
};

// shortcut: 첫 페이지 9999대(API 최대)만 받음, 서울·경기처럼 큰 지역은 일부만 보임 → 필요하면 페이지 반복 조회
const NUM_OF_ROWS = 9999;

export const fetchStations = async (zcode, signal) => {
  const params = new URLSearchParams({
    pageNo: "1",
    numOfRows: String(NUM_OF_ROWS),
    zcode,
    dataType: "JSON",
  });
  const res = await fetch(`/ev-api/getChargerInfo?${params}`, { signal });
  const text = await res.text();
  // 인증키 오류 등은 dataType과 상관없이 XML로 옴
  const authMsg = text.match(/<returnAuthMsg>(.*?)<\/returnAuthMsg>/)?.[1];
  if (authMsg) throw new Error(`API 인증 오류: ${authMsg}`);
  if (!res.ok) throw new Error(`API 서버 오류 (HTTP ${res.status})`);
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("API 응답 형식이 올바르지 않아요");
  }
  return parseStations(json);
};
