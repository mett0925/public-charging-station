import { useEffect, useState } from "react";

// module-level so the SDK script is only injected once across mounts
let kakaoPromise;
const key = import.meta.env.VITE_KAKAO_APP_KEY;

function loadKakao() {
  if (!kakaoPromise) {
    kakaoPromise = new Promise((resolve, reject) => {
      const fail = () => reject(new Error("kakao sdk 로드 실패"));
      // autoload=false 라서 maps.load 까지 끝나야 LatLng 등을 쓸 수 있음
      const done = () => window.kakao.maps.load(() => resolve(window.kakao));
      const existing = document.querySelector('script[data-kakao-sdk="true"]');
      if (existing) {
        existing.addEventListener("load", done);
        existing.addEventListener("error", fail);
        return;
      }
      const script = document.createElement("script");
      script.dataset.kakaoSdk = "true";
      script.async = true;
      script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${key}&autoload=false`;
      script.onload = done;
      script.onerror = fail;
      document.head.appendChild(script);
    });
  }
  return kakaoPromise;
}

const useKakaoLoader = () => {
  const [ready, setReady] = useState(!!window.kakao?.maps?.LatLng);
  const [error, setError] = useState(key ? null : new Error("VITE_KAKAO_APP_KEY 없음"));

  useEffect(() => {
    if (ready || !key) return;
    loadKakao()
      .then(() => setReady(true))
      .catch((e) => setError(e));
  }, [ready]);

  return { ready, error };
};

export default useKakaoLoader;
