import { Link, Outlet } from 'react-router-dom';
import { Gift, LayoutDashboard, QrCode, User } from 'lucide-react';
import { Brand, MAIN_CONTENT_ID, NavLinks, SkipLink, TabBar, useScrollToTopOnNavigate } from './ui/navigation';
import type { NavItem } from './ui/navigation';

const NAV_ITEMS: NavItem[] = [
  { to: '/comercio', label: 'Panel', icon: LayoutDashboard },
  { to: '/comercio/validar', label: 'Validar QR', icon: QrCode },
  { to: '/comercio/recompensas', label: 'Ofertas', icon: Gift },
  { to: '/comercio/perfil', label: 'Perfil', icon: User },
];

/** Layout del comercio: misma estructura que el del jugador, con su propia navegación. */
export const BusinessLayout = () => {
  useScrollToTopOnNavigate();

  return (
    <div className="min-h-dvh bg-bg">
      <SkipLink />
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-(--header-h) max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/comercio" className="rounded-control">
            <Brand suffix="Comercio" />
          </Link>
          <NavLinks items={NAV_ITEMS} label="Comercio" />
        </div>
      </header>

      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="pb-(--tabbar-space) focus:outline-none">
        <Outlet />
      </main>

      <TabBar items={NAV_ITEMS} label="Comercio" />
    </div>
  );
};
