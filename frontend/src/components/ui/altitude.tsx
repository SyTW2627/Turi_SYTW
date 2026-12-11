import { useId } from 'react';
import { cn } from './cn';

/*
 * Elementos de marca de la dirección "Altitud". Son lo único "llamativo" del sistema:
 * el resto de la interfaz es sobrio para que estos destaquen.
 */

/**
 * Perfil de la costa a la cumbre del Teide (cima a la derecha) en un lienzo de 300 × 52:
 * 0 % es la costa y 100 % la cumbre. Medianías suaves, Las Cañadas casi llanas y el cono al final.
 */
const RIDGE_POINTS: ReadonlyArray<readonly [number, number]> = [
  [0, 40], [40, 37], [80, 33], [120, 29], [160, 26], [195, 24], [220, 22],
  [240, 17], [255, 11], [266, 6], [276, 3], [284, 2.5], [292, 4.5], [300, 8],
];
const RIDGE = RIDGE_POINTS.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
const PROFILE = `${RIDGE}L300 52L0 52Z`;

/** Altura del perfil en x (interpolación lineal entre puntos). */
function ridgeY(x: number) {
  const next = RIDGE_POINTS.findIndex(([px]) => px >= x);
  if (next <= 0) return RIDGE_POINTS[0][1];
  const [x0, y0] = RIDGE_POINTS[next - 1];
  const [x1, y1] = RIDGE_POINTS[next];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

/** Tintas hipsométricas por altitud: del mar a la cumbre. */
const HYPSOMETRIC_STOPS = [
  ['0', 'var(--color-alt-sea)'],
  ['0.3', 'var(--color-alt-laurel)'],
  ['0.6', 'var(--color-alt-cone)'],
  ['0.82', 'var(--color-alt-pumice)'],
  ['1', 'var(--color-alt-summit)'],
] as const;

export interface AltitudeProgressProps {
  value: number;
  max: number;
  /** Nombre accesible, p. ej. "Progreso hasta el nivel 13". */
  label: string;
  /** Lectura para lectores de pantalla, p. ej. "1.250 de 3.250 XP". */
  valueText?: string;
  /** Versión baja para barras flotantes, p. ej. la tarjeta del jugador en el mapa: 16 px en móvil y 28 px desde 768 px. */
  compact?: boolean;
  className?: string;
}

/** Barra de progreso con forma de montaña: se rellena con los colores del relieve al acercarse a la cumbre. */
export function AltitudeProgress({ value, max, label, valueText, compact = false, className }: AltitudeProgressProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clamped = Math.min(Math.max(value, 0), Math.max(max, 0));
  const ratio = max > 0 ? clamped / max : 0;
  const markerX = ratio * 300;
  const markerY = ridgeY(markerX);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clamped}
      aria-valuetext={valueText}
      className={cn('relative block', className)}
    >
      <svg viewBox="0 0 300 52" preserveAspectRatio="none" aria-hidden="true" className={cn('block w-full', compact ? 'h-4 md:h-7' : 'h-13')}>
        <defs>
          <linearGradient id={`${id}-relief`} gradientUnits="userSpaceOnUse" x1="0" y1="52" x2="0" y2="2">
            {HYPSOMETRIC_STOPS.map(([offset, color]) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </linearGradient>
          <clipPath id={`${id}-reached`}>
            <rect width="300" height="52" transform={`scale(${ratio} 1)`} />
          </clipPath>
        </defs>
        <path d={PROFILE} fill="var(--color-surface-muted)" />
        <path d={PROFILE} fill={`url(#${id}-relief)`} clipPath={`url(#${id}-reached)`} />
        <path d={RIDGE} fill="none" stroke="var(--color-ink)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <line x1={markerX} x2={markerX} y1={markerY} y2="52" stroke="var(--color-ink)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      {/* "Estás aquí": en HTML para que el punto no se deforme al estirar el SVG */}
      <span
        aria-hidden="true"
        className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-pill border-2 border-ink bg-surface"
        style={{ left: `${ratio * 100}%`, top: `${(markerY / 52) * 100}%` }}
      />
    </div>
  );
}

/** Curvas de nivel alrededor de dos cimas, con el mismo desfase por cima para que no se crucen. */
function ring(cx: number, cy: number, radius: number, phase: number) {
  let d = '';
  for (let step = 0; step <= 72; step++) {
    const t = (step / 72) * Math.PI * 2;
    const r = radius * (1 + 0.09 * Math.sin(3 * t + phase) + 0.05 * Math.sin(5 * t + phase * 2));
    d += `${step ? 'L' : 'M'}${(cx + r * Math.cos(t) * 1.7).toFixed(1)} ${(cy + r * Math.sin(t)).toFixed(1)}`;
  }
  return `${d}Z`;
}

const CONTOURS = [
  ...Array.from({ length: 10 }, (_, i) => ring(262, 60, (i + 1) * 8.5, 1.3)),
  ...Array.from({ length: 5 }, (_, i) => ring(66, 74, (i + 1) * 8, 4.1)),
];

/** Banda decorativa de curvas de nivel para cabeceras (bienvenida, perfil). */
export function ContourBand({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 64"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      className={cn('block h-16 w-full text-contour', className)}
    >
      {CONTOURS.map((d) => (
        <path key={d} d={d} vectorEffect="non-scaling-stroke" />
      ))}
      <circle cx="262" cy="60" r="3.5" fill="var(--color-danger)" stroke="none" />
    </svg>
  );
}
