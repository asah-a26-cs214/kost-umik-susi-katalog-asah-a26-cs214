import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  LayoutDashboard,
  BedDouble,
  Info,
  ExternalLink,
  LogOut,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { getCurrentAdmin, logout } from '../api/auth';
import { setAdminUnauthorizedHandler } from '../api/admin';
import { ADMIN_ERROR_MESSAGES } from '../utils/adminError';
import { resolveAdminSession } from '../utils/adminAuthGuard';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/kamar', label: 'Kelola Kamar', icon: BedDouble, end: false },
  { to: '/admin/properti', label: 'Info Kost', icon: Info, end: false },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const [session, setSession] = useState({ status: 'loading', admin: null, error: '' });
  const [checkCounter, setCheckCounter] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setAdminUnauthorizedHandler(() => {
      navigate('/admin/login', {
        replace: true,
        state: {
          from: location.pathname,
          message: ADMIN_ERROR_MESSAGES.SESSION_EXPIRED,
        },
      });
    });
    return () => setAdminUnauthorizedHandler(null);
  }, [navigate, location.pathname]);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      const result = await resolveAdminSession(getCurrentAdmin);
      if (active) {
        setSession(result);
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, [checkCounter]);

  function handleRetrySession() {
    setSession({ status: 'loading', admin: null, error: '' });
    setCheckCounter((c) => c + 1);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } catch {
      // tetap arahkan ke login meskipun request logout gagal
    } finally {
      setLoggingOut(false);
      navigate('/admin/login', { replace: true });
    }
  }

  if (session.status === 'loading') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-sky-600 mb-2" aria-hidden="true" />
        <p className="text-sm font-medium">Memeriksa sesi pengelola...</p>
      </div>
    );
  }

  if (session.status === 'unauthenticated') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (session.status === 'error') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-rose-200 p-6 text-center shadow-xs">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" aria-hidden="true" />
          <h1 className="text-base font-bold text-slate-900">Gagal Memverifikasi Sesi</h1>
          <p role="alert" className="mt-1 text-sm text-slate-600">
            {session.error}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleRetrySession}
              className="bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/40 cursor-pointer"
            >
              Coba Lagi
            </button>
            <Link
              to="/admin/login"
              className="text-sm font-semibold text-slate-700 hover:text-slate-900 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              Ke Halaman Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-sky-600 text-white flex items-center justify-center">
              <Building2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-slate-900 text-sm sm:text-base leading-tight truncate">
                Admin Kost Umik Susi
              </p>
              <p className="text-xs text-slate-500 truncate">{session.admin?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-50 hover:bg-sky-50 border border-slate-200 px-3 py-1.5 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/30"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Katalog Publik</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl transition-colors disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-rose-500/30 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{loggingOut ? 'Keluar...' : 'Keluar'}</span>
            </button>
          </div>
        </div>

        <nav aria-label="Navigasi admin" className="border-t border-slate-100 bg-slate-50/60">
          <div className="max-w-5xl mx-auto px-4 flex items-center gap-1 overflow-x-auto">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-inset focus:ring-sky-500/30 ${
                    isActive
                      ? 'border-sky-600 text-sky-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`
                }
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <Outlet context={{ admin: session.admin }} />
    </div>
  );
}
