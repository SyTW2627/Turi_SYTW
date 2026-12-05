import type { HTMLAttributes } from 'react';
import { cn } from './cn';

type BadgeTone = 'neutral' | 'primary' | 'coin' | 'danger' | 'info' | 'warning';

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-surface-muted text-ink-muted',
  primary: 'bg-primary-soft text-primary-soft-ink',
  coin: 'bg-coin-soft text-coin-soft-ink',
  danger: 'bg-danger-soft text-danger-soft-ink',
  info: 'bg-info-soft text-info-soft-ink',
  warning: 'bg-warning-soft text-warning-soft-ink',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-xs font-semibold whitespace-nowrap tabular-nums',
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

/** Moneda de Turi (sustituye al emoji 🪙, que cambia según el sistema). */
export function CoinIcon({ size = 14, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className={cn('shrink-0', className)}>
      <circle cx="8" cy="8" r="7" fill="var(--color-coin)" stroke="var(--color-coin-edge)" strokeWidth="1.25" />
      <circle cx="8" cy="8" r="4" fill="none" stroke="var(--color-coin-edge)" strokeWidth="1" />
    </svg>
  );
}

/** Recompensa de experiencia: siempre verde laurisilva. */
export function XpBadge({ value, className }: { value: number; className?: string }) {
  return (
    <Badge tone="primary" className={className}>
      +{value} XP
    </Badge>
  );
}

/** Cantidad de monedas: siempre amarillo azufre, con la palabra para lectores de pantalla. */
export function CoinBadge({ value, signed = true, className }: { value: number; signed?: boolean; className?: string }) {
  return (
    <Badge tone="coin" className={className}>
      <CoinIcon />
      {signed ? `+${value}` : value}
      <span className="sr-only"> monedas</span>
    </Badge>
  );
}
