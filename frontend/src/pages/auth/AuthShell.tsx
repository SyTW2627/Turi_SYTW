import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ContourBand } from '../../components/ui/altitude';
import { Brand } from '../../components/ui/navigation';

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
  /** Enlace a la otra pantalla de acceso (login ↔ registro). */
  footer: ReactNode;
}

/** Estructura común de login y registro: curvas de nivel arriba y el formulario en una columna estrecha. */
export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="relative">
        <ContourBand className="h-28 sm:h-40" />
        <Link to="/" className="absolute top-4 left-4 rounded-pill bg-surface px-3 py-1 sm:left-6">
          <Brand />
        </Link>
      </header>

      <main className="flex-1 px-4 pt-6 pb-12 sm:px-6">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-3xl font-extrabold tracking-tight font-stretch-expanded">{title}</h1>
          <p className="mt-2 text-ink-muted">{description}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-center text-sm text-ink-muted">{footer}</p>
        </div>
      </main>
    </div>
  );
}
