import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, Gift, LayoutDashboard, QrCode, User } from 'lucide-react';
import { Brand, MAIN_CONTENT_ID, NavLinks, SkipLink, TabBar, useScrollToTopOnNavigate } from './ui/navigation';
import type { NavItem } from './ui/navigation';
import { useSelector } from 'react-redux';
import type { RootState } from '../store';

const NAV_ITEMS: NavItem[] = [
  { to: '/comercio', label: 'Panel', icon: LayoutDashboard },
  { to: '/comercio/validar', label: 'Validar QR', icon: QrCode },
  { to: '/comercio/recompensas', label: 'Ofertas', icon: Gift },
  { to: '/comercio/perfil', label: 'Perfil', icon: User },
];

/** Layout del comercio: misma estructura que el del jugador, con su propia navegación. */
export const BusinessLayout = () => {
  useScrollToTopOnNavigate();
  const role = useSelector((state: RootState) => state.auth.role);

  return (
    <div className="min-h-dvh bg-bg">
      <SkipLink />
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-(--header-h) max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/comercio" className="rounded-control">
            <Brand suffix="Comercio" />
          </Link>

          <div className="flex items-center gap-3 sm:gap-4">
            <NavLinks items={NAV_ITEMS} label="Comercio" />
            {role === 'admin' && (
              <Link
                to="/comunidad"
                className="inline-flex items-center gap-1.5 rounded-control border border-line bg-bg px-3 py-1.5 text-xs font-medium transition hover:opacity-80"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Volver a la app</span>
                <span className="sm:hidden">App</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="pb-(--tabbar-space) focus:outline-none">
        <Outlet />
      </main>

      <TabBar items={NAV_ITEMS} label="Comercio" />
    </div>
  );
};