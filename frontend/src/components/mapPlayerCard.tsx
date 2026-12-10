import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../store';
import type { IUserProfile } from '../types/user';
import { fetchUserProfile } from '../services/userService';
import { cn } from './ui/cn';
import { Button } from './ui/button';
import { CoinIcon } from './ui/badge';
import { Skeleton } from './ui/feedback';
import { AltitudeProgress } from './ui/altitude';

const floatingCard = 'rounded-card border border-line bg-surface shadow-overlay';

/**
 * Tarjeta flotante del jugador sobre el mapa: avatar con su nivel, rango, experiencia y monedas.
 * Nivel y experiencia salen del perfil (GET /api/users/:id), que no incluye las monedas por ser público;
 * las monedas son el saldo global de Redux, el mismo que actualizan el login, la Tienda y las misiones.
 */
export function MapPlayerCard({ className }: { className?: string }) {
  const { userId, coins } = useSelector((state: RootState) => state.auth);

  const [profile, setProfile] = useState<IUserProfile | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // Reintento manual desde el aviso de error
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoadFailed(false);
        const currentUser = userId || localStorage.getItem('userId');
        if (!currentUser) throw new Error('Usuario no autenticado');
        const data = await fetchUserProfile(currentUser);
        setProfile(data);
      } catch (err) {
        console.error('Error al cargar el perfil del jugador:', err);
        setLoadFailed(true);
      }
    };

    loadProfile();
  }, [userId, attempt]);

  if (loadFailed) {
    return (
      <div role="alert" className={cn(floatingCard, 'flex items-center justify-between gap-3 p-3 text-sm', className)}>
        <span>No se ha podido cargar tu perfil.</span>
        <Button size="sm" variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
          Reintentar
        </Button>
      </div>
    );
  }

  if (!profile) {
    return (
      <div role="status" className={cn(floatingCard, 'flex items-center gap-3 p-3', className)}>
        <span className="sr-only">Cargando tu perfil...</span>
        <Skeleton className="size-12 rounded-pill" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      </div>
    );
  }

  const nextLevelXp = profile.nextLevelXp || 1;
  const xp = profile.xp.toLocaleString('es-ES');
  const next = nextLevelXp.toLocaleString('es-ES');

  return (
    // En móvil la tarjeta es compacta (≈ 56 px): sin la línea de rango y con la barra de XP baja
    <section aria-label="Tu progreso" className={cn(floatingCard, 'flex items-center gap-2.5 p-2 md:gap-3 md:p-3', className)}>
      {/* Avatar con el nivel debajo, como una insignia. Repite el enlace del nombre, así que
          queda fuera del orden de tabulación y del lector de pantalla (el nivel se lee abajo). */}
      <Link to="/perfil" tabIndex={-1} aria-hidden="true" className="relative shrink-0 pb-1 md:pb-1.5">
        <img
          src={profile.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.username}`}
          alt=""
          className="size-10 rounded-pill bg-surface-muted object-cover ring-2 ring-primary md:size-12"
        />
        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-pill bg-primary px-1.5 text-[0.625rem] leading-4 font-bold whitespace-nowrap text-on-primary tabular-nums md:text-[0.6875rem]">
          Nv. {profile.level}
        </span>
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-baseline gap-1.5">
            <Link
              to="/perfil"
              className="min-w-0 truncate rounded-control font-bold leading-tight underline-offset-4 hover:underline"
            >
              {profile.username}
            </Link>
            {/* Nivel junto al nombre, en el color secundario (atenuado pero con contraste AA) */}
            <span className="shrink-0 text-xs font-semibold text-ink-muted tabular-nums">Nivel {profile.level}</span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-coin-soft px-2 py-0.5 text-xs font-bold text-coin-soft-ink tabular-nums md:gap-1.5 md:px-2.5 md:py-1 md:text-sm">
            <CoinIcon size={14} />
            {coins.toLocaleString('es-ES')}
            <span className="sr-only"> monedas</span>
          </span>
        </div>
        {/* En móvil solo para lectores de pantalla; desde 768 px, visible */}
        <p className="sr-only text-xs text-ink-muted md:not-sr-only md:block md:truncate">
          {profile.rankName || 'Explorador'} · <span className="tabular-nums">{xp} / {next} XP</span>
        </p>
        <div className="mt-1 flex items-end gap-2 md:mt-0.5 md:block">
          <AltitudeProgress
            compact
            value={profile.xp}
            max={nextLevelXp}
            label={`Progreso hasta el nivel ${profile.level + 1}`}
            valueText={`${xp} de ${next} XP`}
            className="min-w-0 flex-1"
          />
          {/* Cifras junto a la barra en móvil (la barra ya las anuncia a los lectores de pantalla) */}
          <span aria-hidden="true" className="shrink-0 text-xs leading-none tabular-nums text-ink-muted md:hidden">
            {xp} / {next}
          </span>
        </div>
      </div>
    </section>
  );
}
