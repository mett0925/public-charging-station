import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";

gsap.registerPlugin(useGSAP, DrawSVGPlugin);

// 헤더 로고와 같은 번개 모양 (viewBox 0 0 24 24)
const BOLT = "M13 2 4 14h7l-1 8 9-12h-7l1-8z";

// loading이 true인 동안 번개 테두리가 그려지고 → 안이 채워지는(충전되는) 애니메이션을 반복.
// loading이 false가 되면 부드럽게 사라진 뒤 DOM에서 빠진다.
const ChargingLoader = ({ loading, label = "충전소 정보를 불러오는 중…" }) => {
  const rootRef = useRef(null);
  const [visible, setVisible] = useState(loading);

  // 로딩이 다시 시작되면 바로 보이게 (렌더 중 상태 맞추기 패턴)
  if (loading && !visible) setVisible(true);

  useGSAP(
    () => {
      if (!visible) return;

      // 로딩 끝 → 페이드 아웃 후 제거
      if (!loading) {
        gsap.to(rootRef.current, {
          autoAlpha: 0,
          duration: 0.4,
          ease: "power2.out",
          onComplete: () => setVisible(false),
        });
        return;
      }

      gsap.set(rootRef.current, { autoAlpha: 1 });

      // 움직임 줄이기 설정을 켠 사용자는 반복 애니메이션 없이 채워진 번개만 보여줌
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(".bolt-line", { drawSVG: "100%" });
        gsap.set(".bolt-fill", { opacity: 1 });
        return;
      }

      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.2 });
      tl.fromTo(".bolt-line", { drawSVG: "0%" }, { drawSVG: "100%", duration: 1, ease: "power1.inOut" }) // 1) 테두리 그리기
        .fromTo(
          ".bolt-fill",
          { opacity: 0, scale: 0.6, transformOrigin: "50% 50%" },
          { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2.5)" }, // 2) 충전 완료처럼 안이 꽉 참
        )
        .to(".bolt-glow", { opacity: 0.6, scale: 1.4, duration: 0.3, ease: "power2.out" }, "<") // 반짝
        .to(".bolt-glow", { opacity: 0, scale: 1.8, duration: 0.4 })
        .to(".bolt-line", { drawSVG: "100% 100%", duration: 0.6, ease: "power1.in" }, "+=0.3") // 3) 테두리 지우기
        .to(".bolt-fill", { opacity: 0, duration: 0.4 }, "<");
    },
    // loading/visible이 바뀔 때마다 이전 애니메이션을 정리(revert)하고 새로 실행
    { scope: rootRef, dependencies: [loading, visible], revertOnUpdate: true },
  );

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-white/85 backdrop-blur-sm"
    >
      <div className="relative flex h-20 w-20 items-center justify-center">
        <div className="bolt-glow absolute inset-0 rounded-full bg-blue-400 opacity-0" />
        <svg viewBox="0 0 24 24" className="relative h-16 w-16" aria-hidden="true">
          <path className="bolt-fill" d={BOLT} fill="#2563eb" opacity="0" />
          <path
            className="bolt-line"
            d={BOLT}
            fill="none"
            stroke="#2563eb"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <p className="text-sm font-semibold text-slate-600">{label}</p>
    </div>
  );
};

export default ChargingLoader;
