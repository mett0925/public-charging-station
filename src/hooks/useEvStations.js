import { useCallback, useEffect, useState } from "react";
import { fetchStations } from "../api/evCharger";

// 결과를 요청 키(zcode+시도 횟수)와 함께 저장해서, 지역 변경·재시도 중에는 로딩으로 보이게 함
const useEvStations = (zcode) => {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ key: null, stations: [], totalCount: 0, error: null });
  const key = `${zcode}:${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    fetchStations(zcode, controller.signal)
      .then((data) => setResult({ key, ...data, error: null }))
      .catch((e) => {
        if (e.name !== "AbortError") setResult({ key, stations: [], totalCount: 0, error: e });
      });
    return () => controller.abort();
  }, [zcode, key]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...result, loading: result.key !== key, retry };
};

export default useEvStations;
