import { Link, Outlet } from 'react-router-dom';
import { BarChart3, MapPin, Store, User, Users } from 'lucide-react';
import { Brand, MAIN_CONTENT_ID, NavLinks, SkipLink, TabBar, useScrollToTopOnNavigate } from './ui/navigation';
import type { NavItem } from './ui/navigation';

const NAV_ITEMS: NavItem[] = [
  { to: '/admin', label: 'Resumen', icon: BarChart3 },
  { to: '/admin/missions', label: 'Misiones', icon: MapPin },
  { to: '/admin/usuarios', label: 'Usuarios', icon: Users },
  { to: '/admin/empresas', label: 'Empresas', icon: Store },
  { to: '/admin/perfil', label: 'Perfil', icon: User },
];

export const AdminLayout = () => {
  useScrollToTopOnNavigate();

  return (
    <div className="min-h-dvh bg-bg">
      <SkipLink />
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-(--header-h) max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/admin" className="rounded-control">
            <Brand suffix="Admin" />
          </Link>

          <NavLinks items={NAV_ITEMS} label="Administración" />
        </div>
      </header>

      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="pb-(--tabbar-space) focus:outline-none">
        <Outlet />
      </main>

      <TabBar items={NAV_ITEMS} label="Administración" />
    </div>
  );
};