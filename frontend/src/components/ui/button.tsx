import type { ComponentProps, ReactNode } from 'react';
import { cn } from './cn';
import { Spinner } from './spinner';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-surface-muted',
  ghost: 'text-ink hover:bg-surface-muted',
  danger: 'bg-danger text-on-danger hover:bg-danger-hover',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-sm',
  md: 'min-h-11 px-4 text-base',
  lg: 'min-h-12 px-6 text-base',
};

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

/** Clases de botón. También sirven para enlaces: <Link className={buttonClass()}>. */
export function buttonClass({ variant = 'primary', size = 'md', fullWidth = false }: ButtonStyleOptions = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-control font-semibold leading-tight',
    'transition-[background-color,border-color,color,translate] duration-150 ease-standard active:translate-y-px',
    'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    fullWidth && 'w-full',
  );
}

/** Enlace dentro de un texto: color Atlántico y siempre subrayado (no se distingue solo por el color). */
export const textLinkClass =
  'font-semibold text-info underline decoration-1 underline-offset-4 transition-colors hover:decoration-2';

export interface ButtonProps extends ComponentProps<'button'>, ButtonStyleOptions {
  /** Desactiva el botón y muestra un spinner en lugar del icono. */
  loading?: boolean;
  /** Icono a la izquierda del texto. */
  icon?: ReactNode;
}

/**
 * Botón base. Por defecto es type="button": dentro de un formulario hay que pasar type="submit".
 * El texto va como hijo directo (sin <span>) para que siga encontrándose por su texto.
 */
export function Button({
  variant,
  size,
  fullWidth,
  loading = false,
  icon,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonClass({ variant, size, fullWidth }), className)}
      {...props}
    >
      {loading ? <Spinner size={18} /> : icon}
      {children}
    </button>
  );
}

export interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** Nombre accesible obligatorio: el botón no tiene texto visible. */
  label: string;
  icon: ReactNode;
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
}

export function IconButton({ label, icon, variant = 'ghost', size = 'md', className, type = 'button', ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-pill transition-colors duration-150',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        size === 'md' ? 'size-11' : 'size-9',
        className,
      )}
      {...props}
    >
      {icon}
    </button>
  );
}
