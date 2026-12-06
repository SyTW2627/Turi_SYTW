import { createContext, useContext, useId } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { ChevronDown, CircleAlert } from 'lucide-react';
import { cn } from './cn';

interface FieldContextValue {
  id: string;
  describedBy?: string;
  invalid: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

export interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Etiqueta + control + ayuda/error. El control (Input, Textarea o Select) recibe por contexto
 * el id, aria-describedby y aria-invalid, así la etiqueta siempre queda asociada.
 */
export function Field({ label, hint, error, optional = false, className, children }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
        {optional && <span className="font-normal text-ink-muted"> (opcional)</span>}
      </label>
      <FieldContext.Provider value={{ id, describedBy, invalid: Boolean(error) }}>{children}</FieldContext.Provider>
      {hint && (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-xs font-medium text-danger">
          <CircleAlert size={15} className="mt-px shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

/** Une las props del campo (si lo hay) con las que pasa el control. */
function useFieldProps(props: { id?: string; 'aria-describedby'?: string; 'aria-invalid'?: ComponentProps<'input'>['aria-invalid'] }) {
  const field = useContext(FieldContext);
  return {
    id: props.id ?? field?.id,
    'aria-describedby': cn(field?.describedBy, props['aria-describedby']) || undefined,
    'aria-invalid': props['aria-invalid'] ?? (field?.invalid || undefined),
  };
}

const CONTROL =
  'w-full rounded-control border border-line-strong bg-surface text-base text-ink placeholder:text-ink-muted ' +
  'transition-colors duration-150 hover:border-ink-muted focus-visible:border-focus ' +
  'aria-invalid:border-danger disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-70';

export interface InputProps extends ComponentProps<'input'> {
  /** Icono decorativo dentro del campo, a la izquierda (p. ej. la lupa de un buscador). */
  icon?: ReactNode;
}

export function Input({ icon, className, ...props }: InputProps) {
  const fieldProps = useFieldProps(props);
  const input = <input {...props} {...fieldProps} className={cn(CONTROL, 'h-11 px-3', Boolean(icon) && 'pl-10', className)} />;
  if (!icon) return input;
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted [&_svg]:size-5">{icon}</span>
      {input}
    </div>
  );
}

export function Textarea({ className, rows = 4, ...props }: ComponentProps<'textarea'>) {
  const fieldProps = useFieldProps(props);
  return <textarea rows={rows} {...props} {...fieldProps} className={cn(CONTROL, 'resize-y px-3 py-2.5', className)} />;
}

export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  const fieldProps = useFieldProps(props);
  return (
    <div className="relative">
      <select {...props} {...fieldProps} className={cn(CONTROL, 'h-11 appearance-none pr-10 pl-3', className)}>
        {children}
      </select>
      <ChevronDown size={20} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted" />
    </div>
  );
}
