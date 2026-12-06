import { Link, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { LayoutDashboard, List, Map, MessageSquare, ShoppingBag, User } from 'lucide-react';
import { Brand, MAIN_CONTENT_ID, NavLinks, SkipLink, TabBar, useScrollToTopOnNavigate } from './ui/navigation';
import type { NavItem } from './ui/navigation';
import type { RootState } from '../store';

const BASE_NAV_ITEMS: NavItem[] = [
  { to: '/mapa', label: 'Mapa', icon: Map },
  { to: '/misiones', label: 'Misiones', icon: List },
  { to: '/comunidad', label: 'Comunidad', icon: MessageSquare },
  { to: '/tienda', label: 'Tienda', icon: ShoppingBag },
  { to: '/perfil', label: 'Perfil', icon: User },
];

/**
 * Layout del jugador (y del admin): cabecera con la marca y, desde 768 px, la navegación en texto;
 * por debajo, barra inferior. Cerrar sesión está en Perfil.
 */
export default function MainLayout() {
  useScrollToTopOnNavigate();
  const role = useSelector((state: RootState) => state.auth.role);
  const canManage = role === 'admin' || role === 'business';

  const navItems: NavItem[] = canManage
    ? [...BASE_NAV_ITEMS, { to: '/comercio', label: 'Panel', icon: LayoutDashboard }]
    : BASE_NAV_ITEMS;

  return (
    <div className="min-h-dvh bg-bg">
      <SkipLink />
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-(--header-h) max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/comunidad" className="rounded-control">
            <Brand />
          </Link>
          <NavLinks items={navItems} />
        </div>
      </header>

      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="pb-(--tabbar-space) focus:outline-none">
        <Outlet />
      </main>

      <TabBar items={navItems} />
    </div>
  );
}