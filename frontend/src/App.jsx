import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import CatalogPage from './pages/CatalogPage';
import RoomDetailPage from './pages/RoomDetailPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';

function Placeholder({ title }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center">
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500 mt-1">Kost Umik Susi — A26-CS214</p>
      </div>
    </div>
  );
}

// Wrapper agar LoginPage bisa memakai navigate dari React Router
function AdminLoginRoute() {
  const navigate = useNavigate();
  return <LoginPage onSuccess={() => navigate('/admin')} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rute Publik */}
        <Route path="/" element={<CatalogPage />} />
        <Route path="/kamar/:code" element={<RoomDetailPage />} />

        {/* Rute Admin */}
        <Route path="/admin/login" element={<AdminLoginRoute />} />
        <Route path="/admin" element={<DashboardPage />} />
        <Route path="/admin/kamar" element={<Placeholder title="Kelola Data Kamar" />} />
      </Routes>
    </BrowserRouter>
  );
}