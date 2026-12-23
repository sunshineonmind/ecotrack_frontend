import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { DashboardPage } from "./pages/DashboardPage";
import { PracticesPage } from "./pages/PracticesPage";
import { PracticeDetailPage } from "./pages/PracticeDetailPage";
import { NewPracticePage } from "./pages/NewPracticePage";
import { MapsPage } from "./pages/MapsPage";
import { MapDetailPage } from "./pages/MapDetailPage";
import { NewMapPage } from "./pages/NewMapPage";
import { StorageRulesPage } from "./pages/StorageRulesPage";
import { StorageAdminProvider } from "./storage/AdminContext";
import "./App.css";
import "./storage/storage.css";

function App() {
  return (
    <StorageAdminProvider><BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/practices" element={<PracticesPage />} />
          <Route path="/practices/:id" element={<PracticeDetailPage />} />
          <Route path="/practices/new" element={<NewPracticePage />} />
          <Route path="/maps" element={<MapsPage />} />
          <Route path="/configuration/storage" element={<StorageRulesPage />} />
          <Route path="/maps/new" element={<NewMapPage />} />
          <Route path="/maps/:id" element={<MapDetailPage />} />
        </Route>
      </Routes>
    </BrowserRouter></StorageAdminProvider>
  );
}

export default App;