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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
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
