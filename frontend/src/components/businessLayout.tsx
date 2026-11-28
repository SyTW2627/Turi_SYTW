import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import axios from 'axios';
import {
  Store,
  LayoutDashboard,
  QrCode,
  Gift,
  User,
  LogOut,
  ArrowLeft,
} from 'lucide-react';
import { logoutSuccess } from '../store/slices/authSlice';

export const BusinessLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const isMainDashboard = location.pathname === '/comercio';

  const handleLogout = async () => {
    try {
      await axios.post('/api/auth/logout');
    } catch (err) {
      console.error('Error al cerrar sesión:', err);
    } finally {
      dispatch(logoutSuccess());
      navigate('/login');
    }
  };

  const navItems = [
    { path: '/comercio', label: 'Panel', icon: LayoutDashboard },
    { path: '/comercio/validar', label: 'Validar QR', icon: QrCode },
    { path: '/comercio/recompensas', label: 'Ofertas', icon: Gift },
    { path: '/comercio/perfil', label: 'Perfil', icon: User },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Barra superior de navegación para comercios */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {!isMainDashboard && (
              <button
                type="button"
                onClick={() => navigate('/comercio')}
                aria-label="Volver al panel del comercio"
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <ArrowLeft size={18} />
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/comercio')}
              className="flex items-center gap-2 text-slate-900 font-extrabold text-base sm:text-lg"
            >
              <div className="bg-blue-600 text-white p-1.5 rounded-lg">
                <Store size={18} aria-hidden="true" />
              </div>
              <span className="hidden sm:inline">TuriComercio</span>
            </button>
          </div>

          {/* Enlaces centrales */}
          <nav aria-label="Navegación de comercio" className="flex items-center gap-1 sm:gap-2">
            {navItems.map(({ path, label, icon: Icon }) => {
              const isActive = location.pathname === path;
              return (
                <button
                  key={path}
                  type="button"
                  onClick={() => navigate(path)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span className="hidden md:inline">{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Botón Cerrar Sesión */}
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Cerrar sesión"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold text-red-600 bg-red-50 hover:bg-red-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            <LogOut size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      {/* Contenido de cada pantalla de comercio */}
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
};