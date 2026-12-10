import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "ev-favorites";

const getStoredFavorites = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const isSameStation = (a, b) => !!a && !!b && a.statId === b.statId;

const useFavorites = () => {
  const [favorites, setFavorites] = useState(getStoredFavorites);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch (e) {
      // 용량 초과·사생활 보호 모드: 이번 세션 메모리에는 남아 있으니 경고만
      console.warn("즐겨찾기를 저장하지 못했어요", e);
    }
  }, [favorites]);

  const add = useCallback((station) => {
    setFavorites((prev) => (prev.some((f) => isSameStation(f, station)) ? prev : [...prev, station]));
  }, []);

  const remove = useCallback((station) => {
    setFavorites((prev) => prev.filter((f) => !isSameStation(f, station)));
  }, []);

  const toggle = useCallback((station) => {
    setFavorites((prev) =>
      prev.some((f) => isSameStation(f, station))
        ? prev.filter((f) => !isSameStation(f, station))
        : [...prev, station],
    );
  }, []);

  const isFavorite = useCallback((station) => favorites.some((f) => isSameStation(f, station)), [favorites]);

  return { favorites, add, remove, toggle, isFavorite };
};

export default useFavorites;
