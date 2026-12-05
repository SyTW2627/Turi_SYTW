import type { HTMLAttributes, ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, RefreshCw, TriangleAlert } from 'lucide-react';
import { cn } from './cn';
import { Button } from './button';
import { Spinner } from './spinner';

/** Carga de una sección entera. Para listas, mejor <Skeleton> con la forma del contenido. */
export function LoadingState({ label = 'Cargando…', className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn('flex flex-col items-center justify-center gap-3 py-12 text-ink-muted', className)}>
      <Spinner size={28} className="text-primary" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-control bg-line', className)} />;
}

interface StateProps {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  headingLevel?: 2 | 3;
  className?: string;
}

/** Icono rodeado de dos curvas de nivel: el motivo de la marca en los estados vacíos y de error. */
function StateIcon({ children, danger = false }: { children: ReactNode; danger?: boolean }) {
  return (
    <span aria-hidden="true" className="rounded-pill border border-contour p-2">
      <span
        className={cn(
          'flex size-14 items-center justify-center rounded-pill border border-contour [&_svg]:size-6',
          danger ? 'bg-danger-soft text-danger' : 'bg-surface-muted text-ink-muted',
        )}
      >
        {children}
      </span>
    </span>
  );
}

/** Lista o sección sin contenido: explica qué falta y ofrece el siguiente paso. */
export function EmptyState({ icon, title, description, action, headingLevel = 2, className }: StateProps) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-10 text-center', className)}>
      {icon && <StateIcon>{icon}</StateIcon>}
      <Heading className="text-lg font-bold">{title}</Heading>
      {description && <p className="max-w-sm text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

/** Fallo al cargar: dice qué pasó y permite reintentar. Se anuncia al aparecer. */
export function ErrorState({
  title = 'No se ha podido cargar',
  description,
  onRetry,
  headingLevel = 2,
  className,
}: Omit<StateProps, 'icon' | 'action' | 'title'> & { title?: string; onRetry?: () => void }) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <div role="alert" className={cn('flex flex-col items-center gap-3 px-6 py-10 text-center', className)}>
      <StateIcon danger>
        <CircleAlert />
      </StateIcon>
      <Heading className="text-lg font-bold">{title}</Heading>
      {description && <p className="max-w-sm text-sm text-ink-muted">{description}</p>}
      {onRetry && (
        <Button variant="secondary" icon={<RefreshCw size={18} />} onClick={onRetry} className="mt-1">
          Reintentar
        </Button>
      )}
    </div>
  );
}

type NoticeTone = 'success' | 'error' | 'info' | 'warning';

const NOTICE: Record<NoticeTone, { icon: typeof Info; className: string }> = {
  success: { icon: CircleCheck, className: 'bg-primary-soft text-primary-soft-ink' },
  error: { icon: CircleAlert, className: 'bg-danger-soft text-danger-soft-ink' },
  info: { icon: Info, className: 'bg-info-soft text-info-soft-ink' },
  warning: { icon: TriangleAlert, className: 'bg-warning-soft text-warning-soft-ink' },
};

export interface NoticeProps extends HTMLAttributes<HTMLDivElement> {
  tone?: NoticeTone;
  title?: string;
}

/** Mensaje dentro de la página (p. ej. error de un formulario). Para errores que aparecen tras enviar, role="alert". */
export function Notice({ tone = 'info', title, className, children, ...props }: NoticeProps) {
  const { icon: Icon, className: toneClass } = NOTICE[tone];
  return (
    <div className={cn('flex gap-3 rounded-control px-3 py-2.5 text-sm', toneClass, className)} {...props}>
      <Icon size={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  );
}
