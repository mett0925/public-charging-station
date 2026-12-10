import { chargerTypeName, isAvailable, isFast } from "../api/evCharger";

const StationItem = ({ station, selected, onClick, favorite, onToggleFavorite }) => {
  const total = station.chargers.length;
  const available = station.chargers.filter((c) => isAvailable(c.stat)).length;
  const types = [...new Set(station.chargers.map((c) => chargerTypeName[c.chgerType] || "기타"))];
  const hasFast = station.chargers.some((c) => isFast(c.chgerType));

  return (
    <li
      onClick={onClick}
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
        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-600">{hasFast ? "급속" : "완속"}</span>
        {types.map((t) => (
          <span key={t} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-600">{t}</span>
        ))}
        {station.parkingFree && (
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-600">무료주차</span>
        )}
        {station.busiNm && (
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-600">{station.busiNm}</span>
        )}
      </div>
    </li>
  );
};

export default StationItem;
