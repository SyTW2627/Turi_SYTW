import { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { cn } from './cn';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Por defecto solo se marca en la ruta exacta (/perfil no se marca en /perfil/:id); false para incluir subrutas. */
  end?: boolean;
}

/** id del <main> de los layouts, destino del enlace "Saltar al contenido". */
export const MAIN_CONTENT_ID = 'contenido';

/** Primer elemento enfocable: permite saltarse la navegación con el teclado (WCAG 2.4.1). */
export function SkipLink() {
  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="sr-only rounded-control bg-surface px-4 py-2 font-semibold text-ink shadow-overlay focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[70]"
    >
      Saltar al contenido
    </a>
  );
}

/** Con scroll de documento, cada pantalla nueva empieza arriba (el router no lo hace solo). */
export function useScrollToTopOnNavigate() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
}

/** Marca: perfil del Teide + "Turi" en ancho expandido. */
export function Brand({ suffix, className }: { suffix?: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-xl font-extrabold tracking-tight text-ink font-stretch-expanded', className)}>
      <svg width="30" height="20" viewBox="0 0 30 20" aria-hidden="true" className="shrink-0">
        <path d="M1 19C6 16 10 13 13 10L16 4L18 2.5L20 4L23 10C25 13 27 16 29 19Z" fill="var(--color-primary)" />
        <path d="M16 4L18 2.5L20 4L19 6.5L18 5.2L17 6.5Z" fill="var(--color-surface)" />
      </svg>
      Turi
      {suffix && <span className="font-semibold text-ink-muted font-stretch-normal">{suffix}</span>}
    </span>
  );
}

/** Navegación inferior en móvil (< 768 px): icono y texto siempre visibles, destino actual marcado. */
export function TabBar({ items, label = 'Principal' }: { items: NavItem[]; label?: string }) {
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-(--tabbar-h)" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map(({ to, label: itemLabel, icon: Icon, end = true }) => (
          <li key={to} className="flex">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center justify-center gap-1 text-xs font-stretch-semi-condensed transition-colors duration-150',
                  isActive ? 'font-bold text-primary-soft-ink' : 'font-medium text-ink-muted hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex h-7 w-12 items-center justify-center rounded-pill transition-colors duration-150',
                      isActive && 'bg-primary-soft',
                    )}
                  >
                    <Icon size={22} />
                  </span>
                  {itemLabel}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Navegación horizontal desde 768 px; el icono aparece a partir de 1024 px para que quepa en tableta. */
export function NavLinks({ items, label = 'Principal' }: { items: NavItem[]; label?: string }) {
  return (
    <nav aria-label={label} className="hidden md:block">
      <ul className="flex items-center gap-1">
        {items.map(({ to, label: itemLabel, icon: Icon, end = true }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'inline-flex h-10 items-center gap-2 rounded-pill px-3 text-sm font-semibold whitespace-nowrap transition-colors duration-150',
                  isActive ? 'bg-primary-soft text-primary-soft-ink' : 'text-ink-muted hover:bg-surface-muted hover:text-ink',
                )
              }
            >
              <Icon size={18} className="hidden lg:block" />
              {itemLabel}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
