import { useMemo, useState } from "react";
import MapView from "../component/MapView";
import StationItem from "../component/StationItem";
import useEvStations from "../hooks/useEvStations";
import { useFavoritesContext } from "../contexts/FavoritesContext";
import { isSameStation } from "../hooks/useFavorites";
import { isAvailable, regionList } from "../api/evCharger";

// 마커가 많으면 지도가 느려져서 화면에 보여줄 개수 제한
const MAX_VISIBLE = 200;

const MapPages = () => {
  const [zcode, setZcode] = useState("11");
  const [q, setQ] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [selectedStation, setSelectedStation] = useState(null);
  const { stations, totalCount, loading, error } = useEvStations(zcode);
  const { isFavorite, toggle } = useFavoritesContext();

  const matched = useMemo(() => {
    const keyword = q.trim().toLowerCase();
    return stations.filter(
      (s) =>
        (!keyword || `${s.statNm} ${s.addr}`.toLowerCase().includes(keyword)) &&
        (!onlyAvailable || s.chargers.some((c) => isAvailable(c.stat))),
    );
  }, [stations, q, onlyAvailable]);
  const filtered = useMemo(() => matched.slice(0, MAX_VISIBLE), [matched]);

  return (
    <div className="grid gap-4 lg:h-[calc(100vh-2rem)] lg:grid-cols-[360px_minmax(0,1fr)]">
      <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-3">
          <h1 className="text-base font-bold">Map</h1>
          <p className="text-xs text-slate-500">마커나 목록을 누르면 위치를 보여줘요</p>
        </div>
        <div className="grid h-[45vh] lg:h-auto lg:flex-1">
          <MapView stations={filtered} selectedStation={selectedStation} />
        </div>
      </section>
      <aside className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:order-first">
        <div className="flex items-start justify-between gap-2 px-5 pt-4">
          <div>
            <h2 className="text-base font-bold">EV Spot</h2>
            <p className="mt-1 text-xs text-slate-500">
              {loading ? (
                "충전소 정보를 불러오는 중…"
              ) : (
                <>
                  충전기 {totalCount.toLocaleString()}대 · 충전소 {stations.length.toLocaleString()}곳 중{" "}
                  <b className="text-blue-600">{matched.length.toLocaleString()}</b>곳
                  {matched.length > MAX_VISIBLE && ` (상위 ${MAX_VISIBLE}곳 표시)`}
                </>
              )}
            </p>
          </div>
          <select
            value={zcode}
            onChange={(e) => {
              setZcode(e.target.value);
              setSelectedStation(null);
            }}
            className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 text-sm outline-none focus:border-blue-500"
          >
            {regionList.map((r) => (
              <option key={r.zcode} value={r.zcode}>{r.name}</option>
            ))}
          </select>
        </div>
        <form onSubmit={(e) => e.preventDefault()} className="flex gap-2 border-b border-slate-100 px-5 py-3">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="충전소 이름이나 주소를 검색하세요"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
          />
          <button
            type="button"
            onClick={() => setOnlyAvailable(!onlyAvailable)}
            aria-pressed={onlyAvailable}
            className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              onlyAvailable ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            충전가능
          </button>
        </form>
        {error && <p className="px-5 py-3 text-sm text-red-500">{error.message}</p>}
        <ul className="max-h-[60vh] flex-1 space-y-2 overflow-auto p-3 lg:max-h-none">
          {filtered.map((station) => (
            <StationItem
              key={station.statId}
              station={station}
              selected={isSameStation(station, selectedStation)}
              onClick={() => setSelectedStation(station)}
              favorite={isFavorite(station)}
              onToggleFavorite={toggle}
            />
          ))}
        </ul>
      </aside>
    </div>
  );
};

export default MapPages;
