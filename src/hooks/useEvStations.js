import { useCallback, useEffect, useState } from "react";
import { fetchStations } from "../api/evCharger";

// 지역별 결과를 컴포넌트 밖(모듈)에 저장 → 다른 탭에 갔다 와서 MapPages가 새로 그려져도 남아 있음
// 충전 상태(충전대기/충전중)는 계속 바뀌니까 5분이 지나면 새로 받음
const CACHE_TTL = 5 * 60 * 1000;
const cache = new Map(); // zcode -> { stations, totalCount, savedAt }

const useEvStations = (zcode) => {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ key: null, stations: [], totalCount: 0, error: null });
  // 결과를 요청 키(zcode+시도 횟수)와 함께 저장해서, 지역 변경·재시도 중인지 구분
  const key = `${zcode}:${attempt}`;

  useEffect(() => {
    const hit = cache.get(zcode);
    if (hit && Date.now() - hit.savedAt < CACHE_TTL) return; // 캐시가 아직 신선하면 요청 안 함

    const controller = new AbortController();
    fetchStations(zcode, controller.signal)
      .then((data) => {
        cache.set(zcode, { ...data, savedAt: Date.now() });
        setResult({ key, ...data, error: null });
      })
      .catch((e) => {
        if (e.name === "AbortError") return;
        // 오래된 캐시라도 있으면 그걸 계속 보여줌 (목록이 오류 화면으로 바뀌지 않게)
        if (cache.has(zcode)) return;
        setResult({ key, stations: [], totalCount: 0, error: e });
      });
    return () => controller.abort();
  }, [zcode, key]);

  // 다시 시도는 캐시를 버리고 무조건 새로 받음
  const retry = useCallback(() => {
    cache.delete(zcode);
    setAttempt((n) => n + 1);
  }, [zcode]);

  // 1) 이번 요청의 결과가 도착했으면 그것을 사용
  if (result.key === key) return { ...result, loading: false, retry };

  // 2) 아직이면 캐시를 바로 보여줌 (5분이 지났어도 일단 보여주고, 새 데이터는 뒤에서 받아서 교체)
  const hit = cache.get(zcode);
  if (hit) return { stations: hit.stations, totalCount: hit.totalCount, error: null, loading: false, retry };

  // 3) 캐시도 없으면 로딩
  return { stations: [], totalCount: 0, error: null, loading: true, retry };
};

export default useEvStations;
