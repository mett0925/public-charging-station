import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import MapView from "../component/MapView";
import ChargingLoader from "../component/ChargingLoader";
import StationItem from "../component/StationItem";
import useEvStations from "../hooks/useEvStations";
import { useFavoritesContext } from "../contexts/FavoritesContext";
import { isSameStation } from "../hooks/useFavorites";
import { isAvailable, isFast, regionList } from "../api/evCharger";

// 마커가 많으면 지도가 느려져서 화면에 보여줄 개수 제한
const MAX_VISIBLE = 200;

gsap.registerPlugin(useGSAP, ScrollTrigger);

const SPEED_OPTIONS = [
  { value: "all", label: "전체" },
  { value: "fast", label: "급속" },
  { value: "slow", label: "완속" },
];

// 지도 화면의 지역·검색어·필터는 URL 쿼리에 저장 (예: /map?region=26&q=이마트&available=1&speed=fast)
// → 새로고침해도 유지되고, 주소를 공유하면 같은 화면이 열림
// 다른 탭에 갔다가 하단/사이드 메뉴의 Map을 누르면 쿼리 없이 /map으로 오기 때문에
// 마지막 쿼리를 모듈 변수에 기억해 뒀다가 복원함
const DEFAULTS = { region: "11", q: "", available: "", speed: "all" };
let lastMapSearch = "";

const matchesSpeed = (speed) => (c) => speed === "all" || isFast(c.chgerType) === (speed === "fast");

const MapPages = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  // URL에 쿼리가 없으면(메뉴로 돌아온 경우) 마지막으로 보던 값을 사용 (.size는 Safari 16 이하에 없어서 toString으로 확인)
  const params = searchParams.toString() !== "" ? searchParams : new URLSearchParams(lastMapSearch);
  const get = (name) => params.get(name) ?? DEFAULTS[name];
  const zcode = get("region");
  const q = get("q");
  const onlyAvailable = get("available") === "1";
  const speed = get("speed");

  // 값 하나를 바꿔서 URL에 반영. 기본값이면 URL에서 빼서 주소를 짧게 유지
  // replace: 검색어 한 글자마다 뒤로가기 기록이 쌓이지 않게
  const updateParam = (name, value) => {
    const next = new URLSearchParams(params);
    if (value === DEFAULTS[name]) next.delete(name);
    else next.set(name, value);
    lastMapSearch = next.toString();
    setSearchParams(next, { replace: true });
  };

  // 메뉴로 돌아와서 주소가 /map 뿐이면, 기억해 둔 쿼리를 주소창에도 다시 붙임
  useEffect(() => {
    if (searchParams.toString() === "" && lastMapSearch) setSearchParams(lastMapSearch, { replace: true });
    else lastMapSearch = searchParams.toString();
  }, [searchParams, setSearchParams]);
  const [selectedStation, setSelectedStation] = useState(null);
  const { stations, totalCount, loading, error, retry } = useEvStations(zcode);
  const { isFavorite, toggle } = useFavoritesContext();

  const matched = useMemo(() => {
    const keyword = q.trim().toLowerCase();
    return stations.filter((s) => {
      if (keyword && !`${s.statNm} ${s.addr}`.toLowerCase().includes(keyword)) return false;
      // 속도 필터와 충전가능 필터는 같은 충전기 기준 (급속 + 충전가능 = 충전 가능한 급속기가 있음)
      const chargers = s.chargers.filter(matchesSpeed(speed));
      return chargers.length > 0 && (!onlyAvailable || chargers.some((c) => isAvailable(c.stat)));
    });
  }, [stations, q, onlyAvailable, speed]);
  const filtered = useMemo(() => matched.slice(0, MAX_VISIBLE), [matched]);
  const listRef = useRef(null);

  // 목록을 내릴 때 충전소 카드가 아래에서 살짝 떠오르며 차례로 나타남 (ScrollTrigger.batch)
  // - 스크롤되는 건 페이지가 아니라 <ul>이라서 scroller를 목록으로 지정
  // - 이미 한 번 나타난 카드(data-shown)는 검색·필터로 목록이 바뀌어도 다시 숨기지 않음
  useGSAP(
    () => {
      if (loading || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const items = gsap.utils.toArray(".station-item:not([data-shown])");
      if (!items.length) return;

      gsap.set(items, { autoAlpha: 0, y: 24 });
      ScrollTrigger.batch(items, {
        scroller: listRef.current,
        start: "top bottom-=20", // 카드 윗부분이 목록 아래 끝보다 20px 위로 올라오면
        once: true, // 한 번 나타나면 끝 (위로 다시 올려도 숨기지 않음)
        onEnter: (batch) => {
          batch.forEach((el) => (el.dataset.shown = "true"));
          gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power2.out", stagger: 0.06 });
        },
      });
    },
    { scope: listRef, dependencies: [filtered, loading], revertOnUpdate: true },
  );

  return (
    <div className="grid gap-4 lg:h-[calc(100vh-2rem)] lg:grid-cols-[360px_minmax(0,1fr)]">
      <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-3">
          <h1 className="text-base font-bold">Map</h1>
          <p className="text-xs text-slate-500">마커나 목록을 누르면 위치를 보여줘요</p>
        </div>
        <div className="relative grid h-[45vh] lg:h-auto lg:flex-1">
          <MapView
            stations={filtered}
            selectedStation={selectedStation}
            onSelect={setSelectedStation}
            fitKey={loading ? null : zcode}
          />
          <ChargingLoader loading={loading} />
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
            aria-label="지역 선택"
            value={zcode}
            onChange={(e) => {
              updateParam("region", e.target.value);
              setSelectedStation(null);
            }}
            className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 text-sm outline-none focus:border-blue-500"
          >
            {regionList.map((r) => (
              <option key={r.zcode} value={r.zcode}>{r.name}</option>
            ))}
          </select>
        </div>
        <form onSubmit={(e) => e.preventDefault()} className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-3">
          <div className="relative min-w-0 flex-1">
            <input
              type="search"
              aria-label="충전소 검색"
              value={q}
              onChange={(e) => updateParam("q", e.target.value)}
              placeholder="충전소 이름이나 주소를 검색하세요"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 [&::-webkit-search-cancel-button]:hidden"
            />
            {q && (
              <button
                type="button"
                aria-label="검색어 지우기"
                onClick={() => updateParam("q", "")}
                className="absolute inset-y-0 right-1 flex w-7 items-center justify-center text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => updateParam("available", onlyAvailable ? "" : "1")}
            aria-pressed={onlyAvailable}
            className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              onlyAvailable ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            충전가능
          </button>
          <div role="group" aria-label="충전 속도" className="flex w-full gap-1 rounded-xl bg-slate-100 p-1">
            {SPEED_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={speed === o.value}
                onClick={() => updateParam("speed", o.value)}
                className={`flex-1 rounded-lg py-1 text-xs font-semibold transition ${
                  speed === o.value ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </form>
        <ul ref={listRef} className="max-h-[60vh] flex-1 space-y-2 overflow-auto p-3 lg:max-h-none" aria-busy={loading}>
          {loading ? (
            Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="animate-pulse rounded-xl border border-slate-100 p-3" aria-hidden="true">
                <div className="h-3.5 w-2/3 rounded bg-slate-200" />
                <div className="mt-2 h-3 w-full rounded bg-slate-100" />
                <div className="mt-3 flex gap-1.5">
                  <div className="h-4 w-16 rounded bg-slate-100" />
                  <div className="h-4 w-10 rounded bg-slate-100" />
                </div>
              </li>
            ))
          ) : error ? (
            <li className="flex flex-col items-center gap-3 px-4 py-10 text-center">
              <p className="text-sm text-red-500">{error.message}</p>
              <button
                type="button"
                onClick={retry}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                다시 시도
              </button>
            </li>
          ) : filtered.length === 0 ? (
            <li className="px-4 py-10 text-center text-sm text-slate-500">
              {stations.length === 0 ? "이 지역에는 충전소 정보가 없어요" : "조건에 맞는 충전소가 없어요. 검색어나 필터를 바꿔 보세요"}
            </li>
          ) : (
            filtered.map((station) => (
              <StationItem
                key={station.statId}
                station={station}
                selected={isSameStation(station, selectedStation)}
                onSelect={setSelectedStation}
                favorite={isFavorite(station)}
                onToggleFavorite={toggle}
              />
            ))
          )}
        </ul>
      </aside>
    </div>
  );
};

export default MapPages;
