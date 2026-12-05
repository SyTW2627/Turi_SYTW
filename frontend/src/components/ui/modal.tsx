import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from './cn';
import { IconButton } from './button';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const SIZES = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' } as const;

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Acciones al pie (Cancelar / Confirmar). En móvil se apilan con la principal abajo, al alcance del pulgar. */
  footer?: ReactNode;
  size?: keyof typeof SIZES;
  /** false mientras se envía algo: oculta la X e ignora Escape y el clic fuera. */
  dismissible?: boolean;
  /** Nombre accesible del botón X. */
  closeLabel?: string;
  /** Elemento que recibe el foco al abrir. Si no hay, el primero con data-autofocus o el propio diálogo. */
  initialFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Diálogo modal accesible: role="dialog" con nombre, foco atrapado, Escape para cerrar, el resto de la
 * página inerte y el foco devuelto al elemento que lo abrió. En móvil se muestra como hoja inferior.
 */
export function Modal({ open, onClose, title, description, children, footer, size = 'md', dismissible = true, closeLabel = 'Cerrar', initialFocusRef }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const appRoot = document.getElementById('root');
    const bodyOverflow = document.body.style.overflow;

    appRoot?.setAttribute('inert', '');
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    (initialFocusRef?.current ?? panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel)?.focus();

    return () => {
      appRoot?.removeAttribute('inert');
      document.body.style.overflow = bodyOverflow;
      previouslyFocused?.focus();
    };
    // Solo al abrir/cerrar: initialFocusRef es una ref estable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && dismissible) {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab' || !panelRef.current) return;

    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 animate-fade-in bg-scrim" aria-hidden="true" onClick={dismissible ? onClose : undefined} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={cn(
          'relative flex max-h-[92dvh] w-full flex-col rounded-t-sheet bg-surface pb-[env(safe-area-inset-bottom)] text-ink shadow-overlay',
          'animate-sheet-up focus:outline-none sm:animate-scale-in sm:rounded-sheet sm:pb-0',
          SIZES[size],
        )}
      >
        <div className="flex items-start gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-xl font-bold">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="mt-1 text-sm text-ink-muted">
                {description}
              </p>
            )}
          </div>
          {dismissible && <IconButton label={closeLabel} icon={<X size={20} />} onClick={onClose} className="-mt-2 -mr-2" />}
        </div>
        {children && <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">{children}</div>}
        {footer && (
          <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:justify-end sm:px-6">{footer}</div>
        )}
      </div>
    </div>,
    document.body,
  );
}
