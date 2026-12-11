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
  <!-- 카카오 InfoWindow는 내용 크기로 말풍선을 그려서 폭을 고정하고 줄바꿈시켜야 글씨가 안 넘침 -->
  <div style="width:240px;padding:8px;box-sizing:border-box;white-space:normal;word-break:keep-all;overflow-wrap:anywhere">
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

const hasCoords = (s) => Number.isFinite(s.lat) && Number.isFinite(s.lng) && s.lat !== 0 && s.lng !== 0;

// fitKey: 이 값이 바뀌었을 때만 마커 범위로 지도를 맞춤 (검색·필터로는 지도가 움직이지 않게)
const MapView = ({ selectedStation, stations = [], onSelect, fitKey }) => {
  const { isFavorite } = useFavoritesContext();
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const infoRef = useRef(null);
  const openStationRef = useRef(null); // 지금 말풍선이 열려 있는 충전소
  const fittedKeyRef = useRef(null);
  const favRef = useRef(isFavorite);
  const onSelectRef = useRef(onSelect);
  const { ready, error } = useKakaoLoader();

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  const openInfo = (station, marker) => {
    openStationRef.current = station;
    infoRef.current.setContent(makeInfoHtml(station, favRef.current(station)));
    infoRef.current.open(mapInstanceRef.current, marker);
  };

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

  // stations가 바뀌면 마커만 다시 찍음. 지도 범위 이동은 fitKey가 바뀐 경우에만
  useEffect(() => {
    if (!ready || !mapInstanceRef.current) return;
    const { kakao } = window;
    const map = mapInstanceRef.current;

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    const bounds = new kakao.maps.LatLngBounds();

    stations.forEach((station) => {
      if (!hasCoords(station)) return;
      const position = new kakao.maps.LatLng(station.lat, station.lng);
      const marker = new kakao.maps.Marker({ position, map, title: station.statNm });
      marker.station = station;
      markersRef.current.push(marker);
      bounds.extend(position);
      kakao.maps.event.addListener(marker, "click", () => {
        openInfo(station, marker);
        onSelectRef.current?.(station);
      });
    });

    if (fitKey && fitKey !== fittedKeyRef.current && markersRef.current.length) {
      map.setBounds(bounds);
      fittedKeyRef.current = fitKey;
    }

    // 열려 있던 말풍선은 새 마커에 다시 붙이고, 필터로 사라졌으면 닫음
    const open = openStationRef.current;
    if (open && infoRef.current.getMap()) {
      const marker = markersRef.current.find((m) => isSameStation(m.station, open));
      if (marker) infoRef.current.open(map, marker);
      else {
        infoRef.current.close();
        openStationRef.current = null;
      }
    }
  }, [ready, stations, fitKey]);

  // selectedStation이 바뀌면 그 위치로 이동 + 말풍선 열기 (필터 변경으로는 다시 이동하지 않음)
  useEffect(() => {
    if (!ready || !selectedStation || !mapInstanceRef.current || !hasCoords(selectedStation)) return;
    const map = mapInstanceRef.current;
    if (map.getLevel() > 3) map.setLevel(3);
    map.setCenter(new window.kakao.maps.LatLng(selectedStation.lat, selectedStation.lng));

    const marker = markersRef.current.find((m) => isSameStation(m.station, selectedStation));
    if (marker) openInfo(selectedStation, marker);
  }, [ready, selectedStation]);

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
