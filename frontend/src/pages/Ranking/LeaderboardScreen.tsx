import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { ArrowLeft, Flame, MapPin, Trophy } from 'lucide-react';
import type { RootState } from '../../store';
import { cn } from '../../components/ui/cn';
import { IconButton } from '../../components/ui/button';
import { cardClass } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/feedback';
import { PageContainer, PageHeader } from '../../components/ui/page';

interface ILeaderboardUser {
  _id: string;
  rank?: number;
  username: string;
  avatarUrl?: string | null;
  level: number;
  xp: number;
  coins?: number;
  visitedMunicipalitiesCount?: number;
  consecutiveDays?: number;
}

/**
 * Podio por puesto (1º, 2º, 3º). En el HTML van en orden de clasificación, que es el que
 * siguen el teclado y el lector de pantalla; `order` los coloca 2º-1º-3º como un podio.
 * Los pedestales usan los colores del relieve: azufre, piedra pómez y cono volcánico.
 */
const PODIUM = [
  { order: 'order-2', pedestal: 'h-24 bg-coin sm:h-28', ring: 'ring-coin', avatar: 'size-16 sm:size-20' },
  { order: 'order-1', pedestal: 'h-16 bg-alt-pumice sm:h-20', ring: 'ring-alt-pumice', avatar: 'size-14 sm:size-16' },
  { order: 'order-3', pedestal: 'h-12 bg-alt-cone sm:h-14', ring: 'ring-alt-cone', avatar: 'size-14 sm:size-16' },
];

export const LeaderboardScreen = () => {
  const navigate = useNavigate();
  const { userId } = useSelector((state: RootState) => state.auth);
  const currentUserId = userId || localStorage.getItem('userId');

  const [users, setUsers] = useState<ILeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Reintento manual desde el estado de error
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await axios.get('/api/leaderboard');
        const data = Array.isArray(response.data)
          ? response.data
          : response.data.ranking || response.data.leaderboard || response.data.data || [];
        setUsers(data);
      } catch (err) {
        console.error('Error cargando el ranking:', err);
        setError('No se pudo cargar la clasificación. Inténtalo de nuevo.');
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [attempt]);

  const avatarFor = (user: ILeaderboardUser) =>
    user.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`;

  const renderContent = () => {
    if (loading) {
      return (
        <div role="status">
          <span className="sr-only">Cargando la clasificación...</span>
          <div aria-hidden="true" className="grid grid-cols-3 items-end gap-2 sm:gap-4">
            <Skeleton className="order-2 h-44 sm:h-52" />
            <Skeleton className="order-1 h-36 sm:h-44" />
            <Skeleton className="order-3 h-32 sm:h-40" />
          </div>
          <div aria-hidden="true" className="mt-6 grid grid-cols-1 gap-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        </div>
      );
    }

    if (error) {
      return <ErrorState title="Error al cargar el ranking" description={error} onRetry={() => setAttempt((n) => n + 1)} />;
    }

    if (users.length === 0) {
      return <EmptyState icon={<Trophy />} title="Todavía no hay jugadores en la clasificación." />;
    }

    const topThree = users.slice(0, 3);
    const restUsers = users.slice(3);

    return (
      <>
        {/* Podio Top 3 */}
        <section aria-label="Podio de los tres primeros" className="grid grid-cols-3 items-end gap-2 sm:gap-4">
          {topThree.map((user, index) => {
            const position = user.rank ?? index + 1;
            const style = PODIUM[index];
            const isMe = user._id === currentUserId;

            return (
              <button
                key={user._id}
                type="button"
                onClick={() => navigate(isMe ? '/perfil' : `/perfil/${user._id}`)}
                className={cn('group flex min-w-0 flex-col items-center rounded-card pt-2 text-center', style.order)}
              >
                <img
                  src={avatarFor(user)}
                  alt=""
                  className={cn(
                    'rounded-pill bg-surface-muted object-cover ring-4 transition-transform duration-200 ease-standard group-hover:-translate-y-1',
                    style.ring,
                    style.avatar,
                  )}
                />
                <span className="mt-3 max-w-full truncate px-1 text-sm font-bold underline-offset-4 group-hover:underline sm:text-base">
                  {user.username}
                </span>
                <span className="text-xs text-ink-muted">Nivel {user.level || 1}</span>
                <span className="mt-1 text-xs font-bold tabular-nums sm:text-sm">{(user.xp || 0).toLocaleString('es-ES')} XP</span>
                {isMe && (
                  <Badge tone="primary" className="mt-1">
                    Tú
                  </Badge>
                )}
                <span
                  className={cn(
                    'mt-3 flex w-full justify-center rounded-t-card pt-2 text-2xl font-extrabold text-on-coin font-stretch-expanded',
                    style.pedestal,
                  )}
                >
                  <span className="sr-only">Puesto </span>
                  {position}
                </span>
              </button>
            );
          })}
        </section>

        {/* Resto de la clasificación */}
        {restUsers.length > 0 && (
          <section aria-label="Resto de la clasificación" className={cn(cardClass(), 'mt-6 overflow-hidden')}>
            <ol className="divide-y divide-line">
              {restUsers.map((user, index) => {
                const position = user.rank ?? index + 4;
                const isMe = user._id === currentUserId;

                return (
                  <li key={user._id}>
                    <button
                      type="button"
                      onClick={() => navigate(isMe ? '/perfil' : `/perfil/${user._id}`)}
                      className={cn(
                        'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors focus-visible:-outline-offset-3 sm:px-5',
                        isMe ? 'bg-primary-soft' : 'hover:bg-surface-muted',
                      )}
                    >
                      <span className="w-7 shrink-0 text-center text-sm font-bold tabular-nums text-ink-muted">
                        <span className="sr-only">Puesto </span>
                        {position}
                      </span>

                      <img src={avatarFor(user)} alt="" className="size-10 shrink-0 rounded-pill bg-surface-muted object-cover" />

                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate font-semibold">{user.username}</span>
                          {isMe && <Badge tone="primary">Tú</Badge>}
                        </span>
                        <span className="mt-0.5 flex items-center gap-3 text-xs text-ink-muted">
                          <span>Nivel {user.level || 1}</span>
                          {typeof user.visitedMunicipalitiesCount === 'number' && (
                            <span className="hidden items-center gap-1 sm:inline-flex">
                              <MapPin size={12} />
                              {user.visitedMunicipalitiesCount}/31
                            </span>
                          )}
                          {typeof user.consecutiveDays === 'number' && user.consecutiveDays > 0 && (
                            <span className="hidden items-center gap-1 sm:inline-flex">
                              <Flame size={12} />
                              {user.consecutiveDays} {user.consecutiveDays === 1 ? 'día' : 'días'}
                            </span>
                          )}
                        </span>
                      </span>

                      <span className="shrink-0 text-sm font-bold tabular-nums">{(user.xp || 0).toLocaleString('es-ES')} XP</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </>
    );
  };

  return (
    <PageContainer>
      {/* Cabecera con botón de volver a Comunidad */}
      <PageHeader
        leading={<IconButton label="Volver a comunidad" icon={<ArrowLeft size={22} />} onClick={() => navigate('/comunidad')} />}
        title="Ranking Insular"
        description="Los exploradores con más experiencia en Tenerife"
      />
      <div className="mt-8">{renderContent()}</div>
    </PageContainer>
  );
};
