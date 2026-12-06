import { useId } from 'react';
import { Award, Check } from 'lucide-react';
import { cn } from '../../components/ui/cn';
import { cardClass } from '../../components/ui/card';
import { AltitudeProgress } from '../../components/ui/altitude';

/** Piezas compartidas por el perfil propio (ProfileScreen) y el público (UserProfileScreen). */

export const TENERIFE_MUNICIPALITIES = [
  "Adeje", "Arafo", "Arico", "Arona", "Buenavista",
  "Candelaria", "El Rosario", "El Sauzal", "El Tanque", "Fasnia",
  "Garachico", "Granadilla de Abona", "Guía de Isora", "Güímar", "Icod de los Vinos",
  "La Guancha", "La Laguna", "La Matanza", "La Orotava", "La Victoria",
  "Los Realejos", "Los Silos", "Puerto de la Cruz", "San Juan de la Rambla",
  "San Miguel", "Santa Cruz de Tenerife", "Santa Úrsula", "Santiago del Teide",
  "Tacoronte", "Tegueste", "Vilaflor"
];

/** Experiencia hacia el siguiente nivel, con la barra en forma de montaña. */
export function XpProgress({ xp, nextLevelXp, level, className }: { xp: number; nextLevelXp: number; level: number; className?: string }) {
  const current = xp.toLocaleString('es-ES');
  const next = nextLevelXp.toLocaleString('es-ES');
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold">Experiencia</span>
        <span className="tabular-nums text-ink-muted">
          <span className="font-bold text-ink">{current}</span> / {next} XP
        </span>
      </div>
      <AltitudeProgress
        value={xp}
        max={nextLevelXp}
        label={`Progreso hasta el nivel ${level + 1}`}
        valueText={`${current} de ${next} XP`}
        className="mt-1.5"
      />
    </div>
  );
}

interface ConquestSectionProps {
  visited: string[];
  /** Frase con el recuento, p. ej. "Has explorado 4 de 31 municipios." */
  summary: string;
  /** Lista de los 31 municipios marcando los visitados. */
  showMunicipalities?: boolean;
}

/** Conquista Insular: porcentaje de municipios explorados. */
export function ConquestSection({ visited, summary, showMunicipalities = false }: ConquestSectionProps) {
  const headingId = useId();
  const total = TENERIFE_MUNICIPALITIES.length;
  const percentage = Math.min(Math.round((visited.length / total) * 100), 100);

  return (
    <section aria-labelledby={headingId} className={cn(cardClass(), 'p-5 sm:p-6')}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={headingId} className="text-lg font-bold">Conquista Insular</h2>
        <span className="text-lg font-extrabold tabular-nums text-primary">{percentage}%</span>
      </div>
      <p className="mt-0.5 text-sm text-ink-muted">{summary}</p>

      <div
        role="progressbar"
        aria-label="Municipios explorados"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={visited.length}
        aria-valuetext={`${visited.length} de ${total} municipios`}
        className="mt-3 h-2.5 overflow-hidden rounded-pill bg-surface-muted"
      >
        <div className="h-full rounded-pill bg-primary transition-[width] duration-700 ease-standard" style={{ width: `${percentage}%` }} />
      </div>

      {showMunicipalities && (
        <ul aria-label="Municipios de Tenerife" className="mt-5 flex flex-wrap gap-2">
          {TENERIFE_MUNICIPALITIES.map((mun) => {
            const isVisited = visited.includes(mun);
            return (
              <li
                key={mun}
                className={cn(
                  'inline-flex items-center gap-1 rounded-pill px-3 py-1.5 text-xs font-semibold',
                  isVisited ? 'bg-primary-soft text-primary-soft-ink' : 'border border-line text-ink-muted',
                )}
              >
                {isVisited && <Check size={12} strokeWidth={3} />}
                {mun}
                {isVisited && <span className="sr-only"> (visitado)</span>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export interface BadgeItem {
  id: string;
  name: string;
  description?: string;
  imageUrl: string;
}

/** Rejilla de insignias, o un aviso si aún no hay ninguna. */
export function BadgesSection({ title, badges, emptyText }: { title: string; badges: BadgeItem[]; emptyText: string }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-3 text-lg font-bold">{title}</h2>

      {badges.length === 0 ? (
        <div className={cn(cardClass({ tone: 'muted' }), 'flex items-center gap-3 p-4 text-sm text-ink-muted')}>
          <Award size={20} className="shrink-0" />
          <p>{emptyText}</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {badges.map((badge) => (
            <li key={badge.id} className={cn(cardClass(), 'flex flex-col items-center p-4 text-center')}>
              <span className="mb-3 flex size-16 items-center justify-center rounded-pill border border-contour bg-surface-muted p-2.5">
                <img src={badge.imageUrl} alt="" className="size-full object-contain" />
              </span>
              <h3 className="text-sm font-bold">{badge.name}</h3>
              {badge.description && <p className="mt-1 text-xs text-ink-muted">{badge.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
