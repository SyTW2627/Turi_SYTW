import { MapPin, Store } from 'lucide-react';
import type { IMission } from '../store/slices/missionsSlice';
import { CoinBadge, XpBadge } from './ui/badge';
import { CategoryIcon, CategoryLabel } from './ui/category';

interface MissionSummaryProps {
  mission: IMission;
  /** h2 dentro de un enlace (pantalla Misiones); span dentro de un botón (lista del mapa), que no admite encabezados. */
  titleAs?: 'h2' | 'span';
}

/**
 * Contenido de una tarjeta de misión: icono, categoría, título, municipio, patrocinador y recompensas.
 * Solo usa elementos en línea (salvo el título) para poder ir dentro de un enlace o de un botón.
 */
export function MissionSummary({ mission, titleAs: Title = 'h2' }: MissionSummaryProps) {
  return (
    <>
      <CategoryIcon category={mission.category} />

      <span className="block min-w-0 flex-1">
        <CategoryLabel category={mission.category} className="block" />
        <Title className="line-clamp-2 block font-bold leading-snug">{mission.title}</Title>
        <span className="mt-0.5 flex items-center gap-1 text-sm text-ink-muted">
          <MapPin size={14} className="shrink-0" />
          {mission.municipality}
        </span>
        {mission.sponsorId?.name && (
          <span className="flex items-center gap-1 text-sm text-ink-muted">
            <Store size={14} className="shrink-0" />
            {mission.sponsorId.name}
          </span>
        )}
        <span className="mt-2 flex flex-wrap gap-1.5">
          <XpBadge value={mission.xpReward} />
          <CoinBadge value={mission.coinReward} />
        </span>
      </span>
    </>
  );
}
