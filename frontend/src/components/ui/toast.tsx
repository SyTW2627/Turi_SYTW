import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { cn } from './cn';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
  title?: string;
}

/*
 * Avisos efímeros que sustituyen a alert(). Es un pequeño almacén fuera de React, así cualquier
 * pantalla puede llamar a toast.success(...) sin envolverse en un provider; <Toaster /> los pinta.
 */
const MAX_VISIBLE = 3;
let toasts: ToastItem[] = [];
let nextId = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function push(tone: ToastTone, message: string, options: { title?: string } = {}) {
  const id = ++nextId;
  toasts = [...toasts, { id, tone, message, title: options.title }].slice(-MAX_VISIBLE);
  emit();
  return id;
}

export function dismissToast(id: number) {
  toasts = toasts.filter((item) => item.id !== id);
  emit();
}

export const toast = {
  success: (message: string, options?: { title?: string }) => push('success', message, options),
  error: (message: string, options?: { title?: string }) => push('error', message, options),
  info: (message: string, options?: { title?: string }) => push('info', message, options),
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => toasts;

const DURATION: Record<ToastTone, number> = { success: 5000, info: 5000, error: 8000 };

const TONE: Record<ToastTone, { icon: typeof Info; className: string }> = {
  success: { icon: CircleCheck, className: 'text-primary' },
  error: { icon: CircleAlert, className: 'text-danger' },
  info: { icon: Info, className: 'text-info' },
};

function ToastView({ item }: { item: ToastItem }) {
  const [paused, setPaused] = useState(false);
  const { icon: Icon, className } = TONE[item.tone];

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => dismissToast(item.id), DURATION[item.tone]);
    return () => window.clearTimeout(timer);
  }, [paused, item.id, item.tone]);

  return (
    <div
      role={item.tone === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="pointer-events-auto flex w-full max-w-sm animate-toast-in items-start gap-3 rounded-card border border-line bg-surface py-3 pr-2 pl-4 text-ink shadow-overlay"
    >
      <Icon size={20} className={cn('mt-0.5 shrink-0', className)} />
      <div className="min-w-0 flex-1 py-0.5 text-sm">
        {item.title && <p className="font-semibold">{item.title}</p>}
        <p>{item.message}</p>
      </div>
      <button
        type="button"
        aria-label="Cerrar aviso"
        onClick={() => dismissToast(item.id)}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-pill text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
      >
        <X size={18} />
      </button>
    </div>
  );
}

/** Se monta una vez (main.tsx). Va fuera de #root para seguir anunciándose cuando un modal deja la app inerte. */
export function Toaster() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--tabbar-h)+env(safe-area-inset-bottom)+0.75rem)] z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6 md:left-auto md:items-end md:px-6"
    >
      {items.map((item) => (
        <ToastView key={item.id} item={item} />
      ))}
    </div>,
    document.body,
  );
}
