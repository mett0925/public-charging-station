import { useEffect, useState } from "react";
import { fetchStations } from "../api/evCharger";

// 결과를 zcode와 함께 저장해서, 지역이 바뀌면 이전 결과 대신 로딩으로 보이게 함
const useEvStations = (zcode) => {
  const [result, setResult] = useState({ zcode: null, stations: [], totalCount: 0, error: null });

  useEffect(() => {
    const controller = new AbortController();
    fetchStations(zcode, controller.signal)
      .then((data) => setResult({ zcode, ...data, error: null }))
      .catch((e) => {
        if (e.name !== "AbortError") setResult({ zcode, stations: [], totalCount: 0, error: e });
      });
    return () => controller.abort();
  }, [zcode]);

  return { ...result, loading: result.zcode !== zcode };
};

export default useEvStations;
