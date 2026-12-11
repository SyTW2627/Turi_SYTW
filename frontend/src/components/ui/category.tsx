import { Compass, Landmark, ShoppingBag, Ticket, Trees, Utensils } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from './cn';

type CategoryTone = 'nature' | 'culture' | 'food' | 'leisure' | 'neutral';

interface CategoryMeta {
  icon: LucideIcon;
  tone: CategoryTone;
}

/** Categorías de misiones (Naturaleza, Cultura, Gastronomía, Guachinches, Ocio) y de recompensas (… Merchandising). */
const BY_NAME: Record<string, CategoryMeta> = {
  naturaleza: { icon: Trees, tone: 'nature' },
  cultura: { icon: Landmark, tone: 'culture' },
  gastronomía: { icon: Utensils, tone: 'food' },
  guachinches: { icon: Utensils, tone: 'food' },
  ocio: { icon: Ticket, tone: 'leisure' },
  merchandising: { icon: ShoppingBag, tone: 'neutral' },
};

const FALLBACK: CategoryMeta = { icon: Compass, tone: 'neutral' };

const TONE_CLASSES: Record<CategoryTone, { text: string; tile: string }> = {
  nature: { text: 'text-cat-nature', tile: 'bg-primary-soft text-cat-nature' },
  culture: { text: 'text-cat-culture', tile: 'bg-warning-soft text-cat-culture' },
  food: { text: 'text-cat-food', tile: 'bg-danger-soft text-cat-food' },
  leisure: { text: 'text-cat-leisure', tile: 'bg-info-soft text-cat-leisure' },
  neutral: { text: 'text-ink-muted', tile: 'bg-surface-muted text-ink-muted' },
};

const TONE_COLOR: Record<CategoryTone, string> = {
  nature: 'var(--color-cat-nature)',
  culture: 'var(--color-cat-culture)',
  food: 'var(--color-cat-food)',
  leisure: 'var(--color-cat-leisure)',
  neutral: 'var(--color-ink-muted)',
};

export function getCategoryMeta(category: string): CategoryMeta {
  return BY_NAME[category.trim().toLowerCase()] ?? FALLBACK;
}

/** Color de la categoría como valor CSS (para SVG o HTML fuera de React, p. ej. los pines del mapa). */
export function getCategoryColor(category: string): string {
  return TONE_COLOR[getCategoryMeta(category).tone];
}

/** Icono de categoría sobre su color suave (decorativo: la categoría siempre se nombra en texto). */
export function CategoryIcon({ category, size = 'md', className }: { category: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const { icon: Icon, tone } = getCategoryMeta(category);
  const box = { sm: 'size-9', md: 'size-11', lg: 'size-14' }[size];
  const icon = { sm: 18, md: 22, lg: 28 }[size];
  return (
    <span aria-hidden="true" className={cn('inline-flex shrink-0 items-center justify-center rounded-pill', TONE_CLASSES[tone].tile, box, className)}>
      <Icon size={icon} />
    </span>
  );
}

/** Nombre de la categoría en su color, en ancho condensado. */
export function CategoryLabel({ category, className }: { category: string; className?: string }) {
  const { tone } = getCategoryMeta(category);
  return <span className={cn('text-xs font-semibold font-stretch-semi-condensed', TONE_CLASSES[tone].text, className)}>{category}</span>;
}
