import { memo, useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Physics2DPlugin } from "gsap/Physics2DPlugin";
import { chargerStatName, chargerTypeName, isAvailable, isFast } from "../api/evCharger";

gsap.registerPlugin(useGSAP, Physics2DPlugin);

// 하트가 터질 때 튀는 조각 색 (로즈·핑크·오렌지·옐로로 상큼하게)
const BURST_COLORS = ["#f43f5e", "#fb7185", "#f472b6", "#fb923c", "#facc15"];
const PARTICLE_COUNT = 12;

const tag = "rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-600";

const statColor = (stat) =>
  isAvailable(stat) ? "text-emerald-600" : String(stat) === "3" ? "text-amber-600" : "text-slate-500";

const StationItem = ({ station, selected, onSelect, favorite, onToggleFavorite }) => {
  const ref = useRef(null);
  const total = station.chargers.length;
  const available = station.chargers.filter((c) => isAvailable(c.stat)).length;
  const types = [...new Set(station.chargers.map((c) => chargerTypeName[c.chgerType] || "기타"))];
  const hasFast = station.chargers.some((c) => isFast(c.chgerType));
  const maxOutput = Math.max(0, ...station.chargers.map((c) => Number(c.output) || 0));

  const { contextSafe } = useGSAP({ scope: ref });

  // contextSafe: 클릭 때 만든 애니메이션도 컴포넌트가 사라질 때 같이 정리되게 함
  // btn: 클릭된 하트 버튼 (e.currentTarget). ref 대신 이벤트에서 받아서 렌더 중 ref 접근 경고를 피함
  const playHeart = contextSafe((btn, adding) => {

    // 즐겨찾기 해제: 살짝 눌렸다가 돌아오기만
    if (!adding) {
      gsap.fromTo(btn, { scale: 0.75 }, { scale: 1, duration: 0.3, ease: "power2.out" });
      return;
    }

    // 1) 하트가 작아졌다가 탱글하게 튀어나옴
    gsap.fromTo(btn, { scale: 0.4 }, { scale: 1, duration: 0.7, ease: "elastic.out(1.2, 0.4)" });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const layer = btn.querySelector("[data-burst]"); // 조각들을 붙일 빈 레이어

    // 2) 동그란 링이 퍼지면서 사라짐
    const ring = document.createElement("span");
    ring.style.cssText =
      "position:absolute;left:50%;top:50%;width:24px;height:24px;border:2px solid #fb7185;border-radius:9999px";
    layer.appendChild(ring);
    gsap.fromTo(
      ring,
      { xPercent: -50, yPercent: -50, scale: 0.3, opacity: 1 },
      { scale: 1.8, opacity: 0, duration: 0.5, ease: "power2.out", onComplete: () => ring.remove() },
    );

    // 3) 작은 조각들이 사방으로 튀었다가 중력 때문에 살짝 떨어지며 사라짐 (Physics2D)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = document.createElement("span");
      const isHeart = i % 4 === 0; // 4개 중 1개는 미니 하트
      const color = BURST_COLORS[i % BURST_COLORS.length];
      p.textContent = isHeart ? "❤" : "";
      p.style.cssText = isHeart
        ? `position:absolute;left:50%;top:50%;font-size:10px;line-height:1;color:${color}`
        : `position:absolute;left:50%;top:50%;width:6px;height:6px;border-radius:9999px;background:${color}`;
      layer.appendChild(p);

      gsap.set(p, { xPercent: -50, yPercent: -50 });
      gsap.to(p, {
        duration: gsap.utils.random(0.6, 0.9),
        physics2D: {
          velocity: gsap.utils.random(70, 150), // 튀어나가는 속도
          angle: (360 / PARTICLE_COUNT) * i + gsap.utils.random(-15, 15), // 고르게 퍼지되 살짝 랜덤
          gravity: 400, // 아래로 당기는 힘
        },
        scale: 0.3,
        opacity: 0,
        ease: "none",
        onComplete: () => p.remove(),
      });
    }
  });

  // 지도 마커로 선택된 경우에도 목록에서 보이도록
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected]);

  return (
    <li
      ref={ref}
      onClick={() => onSelect(station)}
      /* station-item: 목록 스크롤 애니메이션 대상. transition은 색상만 (transform까지 걸면 GSAP 움직임과 충돌) */
      className={`station-item cursor-pointer rounded-xl border p-3 transition-colors ${
        selected ? "border-blue-500 bg-blue-50" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
      }`}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{station.statNm}</div>
          <div className="mt-0.5 truncate text-xs text-slate-500">{station.addr}</div>
        </div>
        <button
          type="button"
          aria-label={favorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
          aria-pressed={favorite}
          onClick={(e) => {
            e.stopPropagation();
            playHeart(e.currentTarget, !favorite);
            onToggleFavorite(station);
          }}
          className="relative flex h-6 w-6 shrink-0 items-center justify-center leading-none text-rose-500"
        >
          {/* 조각들이 붙는 빈 레이어. React는 이 안을 건드리지 않음 */}
          <span data-burst aria-hidden="true" className="pointer-events-none absolute inset-0" />
          {/* ♡는 텍스트 글리프라 이모지 ❤보다 작게 렌더링돼서 크기를 키움 */}
          {favorite ? <span className="text-lg">❤</span> : <span className="text-2xl">♡</span>}
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
        <span
          className={`rounded-md px-1.5 py-0.5 font-semibold ${
            available > 0 ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"
          }`}
        >
          충전가능 {available}/{total}
        </span>
        <span className={tag}>
          {hasFast ? "급속" : "완속"}
          {maxOutput > 0 && ` 최대 ${maxOutput}kW`}
        </span>
        {types.map((t) => (
          <span key={t} className={tag}>{t}</span>
        ))}
        {station.parkingFree && <span className={tag}>무료주차</span>}
        {station.busiNm && <span className={tag}>{station.busiNm}</span>}
      </div>
      <details className="mt-2 text-xs text-slate-600">
        <summary className="cursor-pointer select-none text-slate-500 hover:text-slate-700">충전기 {total}대 상세</summary>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-slate-500">운영시간</dt>
          <dd>{station.useTime || "-"}</dd>
          <dt className="text-slate-500">문의</dt>
          <dd>
            {station.busiCall ? (
              <a href={`tel:${station.busiCall}`} onClick={(e) => e.stopPropagation()} className="text-blue-600 underline">
                {station.busiCall}
              </a>
            ) : (
              "-"
            )}
          </dd>
        </dl>
        <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-100">
          {station.chargers.map((c) => (
            <li key={c.chgerId} className="flex items-center justify-between gap-2 px-2 py-1.5">
              <span className="truncate">
                #{c.chgerId} {chargerTypeName[c.chgerType] || "기타"}
                {Number(c.output) > 0 && ` · ${c.output}kW`}
              </span>
              <span className={`shrink-0 font-semibold ${statColor(c.stat)}`}>{chargerStatName[c.stat] || "상태미확인"}</span>
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
};

// 즐겨찾기 하나 토글할 때 목록 200개가 전부 다시 그려지지 않게
export default memo(StationItem);
