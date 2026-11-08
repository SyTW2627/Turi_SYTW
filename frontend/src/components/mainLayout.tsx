import { Outlet, Link, useLocation } from 'react-router-dom';
import { Map, Wallet, MessageSquare, ShoppingBag, User } from 'lucide-react';

export default function MainLayout() {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Mapa', icon: Map },
    { path: '/monedero', label: 'Monedero', icon: Wallet },
    { path: '/comunidad', label: 'Comunidad', icon: MessageSquare },
    { path: '/tienda', label: 'Tienda', icon: ShoppingBag },
    { path: '/perfil', label: 'Perfil', icon: User },
  ];

  return (
    <div className="flex flex-col h-screen bg-slate-50"> 
      <div className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </div>

      <nav className="fixed bottom-0 w-full bg-white rounded-t-3xl shadow-[0_-4px_20px_rgba(0,0,0,0.1)] px-6 py-4 flex justify-between items-center z-50">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Link 
              key={item.path} 
              to={item.path} 
              className="flex flex-col items-center gap-1"
            >
              <Icon 
                size={24} 
                className={isActive ? 'text-green-500' : 'text-slate-400'} 
              />
              <span className={`text-[10px] font-semibold ${isActive ? 'text-green-500' : 'text-slate-400'}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}