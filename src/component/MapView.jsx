import { useEffect, useRef } from "react";
import useKakaoLoader from "../hooks/useKakaoLoader";
import { isSameStation } from "../hooks/useFavorites";
import { useFavoritesContext } from "../contexts/FavoritesContext";
import { isAvailable } from "../api/evCharger";

const escapeHtml = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const makeInfoHtml = (station, fav) => {
  const available = station.chargers.filter((c) => isAvailable(c.stat)).length;
  return `
  <div class="p-2 min-w-[180px]">
    <div class="font-semibold text-sm">
      <span class="inline-block w-4 text-center leading-none text-rose-500 ${fav ? "" : "text-lg"}">${fav ? "❤" : "♡"}</span>
      ${escapeHtml(station.statNm)}
    </div>
    <div class="text-xs text-slate-500 mt-1">${escapeHtml(station.addr || "-")}</div>
    <div class="text-xs text-slate-500">충전가능 ${available}/${station.chargers.length} · ${escapeHtml(station.useTime || "-")}</div>
    <div class="text-xs text-slate-500">${escapeHtml(station.busiCall || "-")}</div>
  </div>
`;
};

const MapView = ({ selectedStation, stations = [] }) => {
  const { isFavorite } = useFavoritesContext();
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const infoRef = useRef(null);
  const openStationRef = useRef(null); // 지금 말풍선이 열려 있는 충전소
  const favRef = useRef(isFavorite);
  const { ready, error } = useKakaoLoader();

  // 하트 토글 시 마커 재생성·지도 이동 없이 열린 말풍선 내용만 갱신
  useEffect(() => {
    favRef.current = isFavorite;
    const station = openStationRef.current;
    if (station && infoRef.current?.getMap()) {
      infoRef.current.setContent(makeInfoHtml(station, isFavorite(station)));
    }
  }, [isFavorite]);

  // 지도 + 말풍선 1회 생성
  useEffect(() => {
    if (!ready || !mapRef.current || mapInstanceRef.current) return;
    const { kakao } = window;
    mapInstanceRef.current = new kakao.maps.Map(mapRef.current, {
      center: new kakao.maps.LatLng(37.5665, 126.978),
      level: 7,
    });
    infoRef.current = new kakao.maps.InfoWindow({ zIndex: 10, removable: true });
  }, [ready]);

  // stations가 바뀌면 마커 다시 찍고, 지역이 바뀌어도 보이도록 마커 범위로 이동
  useEffect(() => {
    if (!ready || !mapInstanceRef.current) return;
    const { kakao } = window;
    const map = mapInstanceRef.current;

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    const bounds = new kakao.maps.LatLngBounds();

    stations.forEach((station) => {
      if (!station.lat || !station.lng) return;
      const position = new kakao.maps.LatLng(station.lat, station.lng);
      const marker = new kakao.maps.Marker({ position, map, title: station.statNm });
      marker.station = station;
      markersRef.current.push(marker);
      bounds.extend(position);
      kakao.maps.event.addListener(marker, "click", () => {
        openStationRef.current = station;
        infoRef.current.setContent(makeInfoHtml(station, favRef.current(station)));
        infoRef.current.open(map, marker);
      });
    });
    if (markersRef.current.length) map.setBounds(bounds);
  }, [ready, stations]);

  // selectedStation이 바뀌면 지도 이동 + 말풍선 열기
  useEffect(() => {
    if (!ready || !selectedStation || !mapInstanceRef.current) return;
    const { lat, lng } = selectedStation;
    if (!lat || !lng) return;

    const map = mapInstanceRef.current;
    map.setCenter(new window.kakao.maps.LatLng(lat, lng));
    map.setLevel(3);

    const marker = markersRef.current.find((m) => isSameStation(m.station, selectedStation));
    if (marker) {
      openStationRef.current = selectedStation;
      infoRef.current.setContent(makeInfoHtml(selectedStation, favRef.current(selectedStation)));
      infoRef.current.open(map, marker);
    }
  }, [ready, selectedStation, stations]);

  return (
    <div className="relative h-full w-full">
      <div ref={mapRef} className="h-full w-full" />
      {!ready && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-50 p-6 text-center">
          <div className="text-sm font-semibold text-slate-700">
            {error ? "지도를 불러오지 못했어요" : "지도를 불러오는 중...."}
          </div>
          {error && (
            <p className="max-w-xs text-xs leading-relaxed text-slate-500">
              {error.message} <br />
              .env 키 이름과 카카오 개발자 콘솔 도메인 localhost:5173, 카카오 맵 사용설정을 확인해 보세요
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default MapView;
