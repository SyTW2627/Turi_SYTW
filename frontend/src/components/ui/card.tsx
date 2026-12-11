import type { HTMLAttributes } from 'react';
import { cn } from './cn';

type CardTone = 'outline' | 'muted';

/**
 * Clases de tarjeta. Con interactive: true se aplican a un <Link> o <button>, nunca a un <div onClick>,
 * para que la tarjeta se pueda usar con teclado.
 */
export function cardClass({ tone = 'outline', interactive = false }: { tone?: CardTone; interactive?: boolean } = {}) {
  return cn(
    'rounded-card',
    tone === 'outline' ? 'border border-line bg-surface' : 'bg-surface-muted',
    interactive && 'block w-full text-left transition-colors duration-150 hover:border-line-strong hover:bg-surface-muted',
  );
}

const PADDING = { none: '', md: 'p-4', lg: 'p-5 sm:p-6' } as const;

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article' | 'li';
  tone?: CardTone;
  padding?: keyof typeof PADDING;
}

export function Card({ as: Tag = 'div', tone, padding = 'md', className, ...props }: CardProps) {
  return <Tag className={cn(cardClass({ tone }), PADDING[padding], className)} {...props} />;
}
