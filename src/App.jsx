import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./component/Layout";
import MapPages from "./pages/MapPages";
import FavoritePage from "./pages/FavoritePage";
import AboutPages from "./pages/AboutPages";
import { FavoritesProvider } from "./contexts/FavoritesContext";

function App() {
  return (
    <FavoritesProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/map" replace />} />
          <Route path="/map" element={<MapPages />} />
          <Route path="/favorites" element={<FavoritePage />} />
          <Route path="/about" element={<AboutPages />} />
        </Route>
        <Route path="*" element={<Navigate to="/map" replace />} />
      </Routes>
    </FavoritesProvider>
  );
}

export default App;
