import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import CatalogPage from './pages/CatalogPage';
import RoomDetailPage from './pages/RoomDetailPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AdminRoomsPage from './pages/AdminRoomsPage';
import AdminPropertyPage from './pages/AdminPropertyPage';
import AdminLayout from './components/AdminLayout';

// Wrapper agar LoginPage bisa memakai navigate dari React Router
function AdminLoginRoute() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const redirectTo = typeof from === 'string' && from.startsWith('/admin') ? from : '/admin';
  const initialMessage = typeof location.state?.message === 'string' ? location.state.message : '';
  return (
    <LoginPage
      key={location.key}
      initialMessage={initialMessage}
      onSuccess={() => navigate(redirectTo, { replace: true })}
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rute Publik */}
        <Route path="/" element={<CatalogPage />} />
        <Route path="/kamar/:code" element={<RoomDetailPage />} />

        {/* Rute Login Admin */}
        <Route path="/admin/login" element={<AdminLoginRoute />} />

        {/* Rute Admin Terproteksi */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="kamar" element={<AdminRoomsPage />} />
          <Route path="properti" element={<AdminPropertyPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
