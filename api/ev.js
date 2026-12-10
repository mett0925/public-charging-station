import process from "node:process";

// Vercel 서버리스 함수: 개발 서버의 /ev-api 프록시(vite.config.js)와 같은 역할. 인증키를 브라우저에 노출하지 않음
const UPSTREAM = "https://apis.data.go.kr/B552584/EvCharger/";
const ALLOWED_OPS = new Set(["getChargerInfo"]);
const ALLOWED_PARAMS = ["pageNo", "numOfRows", "zcode", "dataType"];

export async function GET(request) {
  const key = process.env.EV_API_KEY;
  if (!key) return Response.json({ error: "서버에 EV_API_KEY 환경변수가 없어요" }, { status: 500 });

  const incoming = new URL(request.url).searchParams;
  const op = incoming.get("op");
  if (!ALLOWED_OPS.has(op)) return Response.json({ error: "지원하지 않는 요청이에요" }, { status: 404 });

  const params = new URLSearchParams({ serviceKey: key });
  for (const name of ALLOWED_PARAMS) {
    if (incoming.has(name)) params.set(name, incoming.get(name));
  }

  try {
    const res = await fetch(`${UPSTREAM}${op}?${params}`);
    return new Response(await res.text(), {
      status: res.status,
      headers: {
        "content-type": res.headers.get("content-type") ?? "application/json",
        // 충전 상태는 자주 바뀌니 짧게만 캐시
        "cache-control": "public, s-maxage=60",
      },
    });
  } catch (e) {
    console.error("EV API 호출 실패", e);
    return Response.json({ error: "공공데이터 API에 연결하지 못했어요" }, { status: 502 });
  }
}
