import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

const WIDTHS = { sm: 'max-w-xl', md: 'max-w-3xl', lg: 'max-w-5xl', xl: 'max-w-6xl' } as const;

export interface PageContainerProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article';
  /** Ancho máximo: sm formularios, md listas, lg rejillas, xl paneles. */
  width?: keyof typeof WIDTHS;
}

/** Contenedor de pantalla: ancho máximo, márgenes de 16 px en móvil y 24 px desde 640 px. */
export function PageContainer({ as: Tag = 'div', width = 'md', className, ...props }: PageContainerProps) {
  return <Tag className={cn('mx-auto w-full px-4 py-6 sm:px-6 lg:py-8', WIDTHS[width], className)} {...props} />;
}

export interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Acciones de la pantalla (p. ej. "Nueva misión"); en móvil bajan debajo del título. */
  actions?: ReactNode;
  /** Antes del título, p. ej. un IconButton de volver; queda alineado con la primera línea del h1. */
  leading?: ReactNode;
  className?: string;
}

/** Título de pantalla (h1) en Archivo expandido, con descripción y acciones opcionales. */
export function PageHeader({ title, description, actions, leading, className }: PageHeaderProps) {
  return (
    <header className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="flex min-w-0 items-start gap-1.5">
        {leading && <div className="-mt-2 -ml-2.5 shrink-0 sm:-mt-1.5">{leading}</div>}
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight font-stretch-expanded sm:text-3xl">{title}</h1>
          {description && <p className="mt-1 text-ink-muted">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
