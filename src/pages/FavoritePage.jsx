import { useState } from "react";
import { Link } from "react-router-dom";
import MapView from "../component/MapView";
import StationItem from "../component/StationItem";
import { useFavoritesContext } from "../contexts/FavoritesContext";
import { isSameStation } from "../hooks/useFavorites";

const FavoritePage = () => {
  const { favorites, isFavorite, toggle } = useFavoritesContext();
  const [selectedStation, setSelectedStation] = useState(null);

  return (
    <div className="grid gap-4 lg:h-[calc(100vh-2rem)] lg:grid-cols-[360px_minmax(0,1fr)]">
      <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-3">
          <h1 className="text-base font-bold">Map</h1>
          <p className="text-xs text-slate-500">즐겨찾기한 충전소 위치</p>
        </div>
        <div className="grid h-[45vh] lg:h-auto lg:flex-1">
          <MapView
            stations={favorites}
            selectedStation={selectedStation}
            onSelect={setSelectedStation}
            fitKey="favorites"
          />
        </div>
      </section>
      <aside className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:order-first">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold">Favorites</h2>
          <p className="mt-1 text-xs text-slate-500">
            {favorites.length > 0 ? (
              <>
                <b className="text-blue-600">{favorites.length}</b>곳 · 충전 상태는 저장한 시점 기준이에요
              </>
            ) : (
              "자주 가는 충전소를 모아 보세요"
            )}
          </p>
        </div>
        <ul className="max-h-[60vh] flex-1 space-y-2 overflow-auto p-3 lg:max-h-none">
          {favorites.length === 0 ? (
            <li className="flex flex-col items-center gap-3 px-4 py-10 text-center">
              <p className="text-sm text-slate-500">아직 즐겨찾기한 충전소가 없어요</p>
              <Link
                to="/map"
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                지도에서 찾아보기
              </Link>
            </li>
          ) : (
            favorites.map((station) => (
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

export default FavoritePage;
