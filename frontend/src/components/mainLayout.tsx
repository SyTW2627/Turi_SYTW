import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import axios from 'axios';
import {
  Map,
  MessageSquare,
  ShoppingBag,
  User,
  List,
  Compass,
  LogOut,
} from 'lucide-react';
import { logoutSuccess } from '../store/slices/authSlice';

export default function MainLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const navItems = [
    { path: '/mapa', label: 'Mapa', icon: Map },
    { path: '/misiones', label: 'Misiones', icon: List },
    { path: '/comunidad', label: 'Comunidad', icon: MessageSquare },
    { path: '/tienda', label: 'Tienda', icon: ShoppingBag },
    { path: '/perfil', label: 'Perfil', icon: User },
  ];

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

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Barra superior unificada */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 shrink-0">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          {/* Logo */}
          <Link
            to="/comunidad"
            className="flex items-center gap-2 text-slate-900 font-extrabold text-base sm:text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-lg"
          >
            <div className="bg-emerald-600 text-white p-1.5 rounded-lg">
              <Compass size={18} aria-hidden="true" />
            </div>
            <span className="hidden sm:inline">
              Turi<span className="text-emerald-600">Tenerife</span>
            </span>
          </Link>

          {/* Enlaces de navegación */}
          <nav aria-label="Navegación principal" className="flex items-center gap-1 sm:gap-2">
            {navItems.map(({ path, label, icon: Icon }) => {
              const isActive = location.pathname === path;
              return (
                <Link
                  key={path}
                  to={path}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={label}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span className="hidden md:inline">{label}</span>
                </Link>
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

      {/* Contenido de cada pantalla */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}