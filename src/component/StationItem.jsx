import { memo, useEffect, useRef } from "react";
import { chargerStatName, chargerTypeName, isAvailable, isFast } from "../api/evCharger";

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

  // 지도 마커로 선택된 경우에도 목록에서 보이도록
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected]);

  return (
    <li
      ref={ref}
      onClick={() => onSelect(station)}
      className={`cursor-pointer rounded-xl border p-3 transition ${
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
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(station);
          }}
          className="flex h-6 w-6 shrink-0 items-center justify-center leading-none text-rose-500"
        >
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
