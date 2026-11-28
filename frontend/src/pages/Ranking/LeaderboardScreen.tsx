import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { ArrowLeft, Trophy, Medal, Flame, MapPin, AlertCircle } from 'lucide-react';
import type { RootState } from '../../store';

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

export const LeaderboardScreen = () => {
  const navigate = useNavigate();
  const { userId } = useSelector((state: RootState) => state.auth);
  const currentUserId = userId || localStorage.getItem('userId');

  const [users, setUsers] = useState<ILeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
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
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
        <div className="max-w-3xl mx-auto space-y-4 animate-pulse">
          <div className="h-10 w-56 bg-slate-200 rounded-xl" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="h-44 bg-slate-200 rounded-2xl" />
            <div className="h-48 bg-slate-200 rounded-2xl" />
            <div className="h-44 bg-slate-200 rounded-2xl" />
          </div>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 bg-slate-200 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-red-200 rounded-2xl p-6 max-w-md w-full text-center shadow-sm">
          <AlertCircle size={32} className="text-red-500 mx-auto mb-3" aria-hidden="true" />
          <p className="text-slate-800 font-bold mb-1">Error al cargar el ranking</p>
          <p className="text-sm text-slate-600 mb-4">{error}</p>
          <button
            type="button"
            onClick={() => navigate('/comunidad')}
            className="text-sm font-bold text-emerald-700 hover:underline"
          >
            Volver a comunidad
          </button>
        </div>
      </div>
    );
  }

  const topThree = users.slice(0, 3);
  const restUsers = users.slice(3);

  // Orden visual del podio: 2º (izq), 1º (centro), 3º (der)
  const podiumOrder = [
    topThree[1] ? { user: topThree[1], position: topThree[1].rank ?? 2 } : null,
    topThree[0] ? { user: topThree[0], position: topThree[0].rank ?? 1 } : null,
    topThree[2] ? { user: topThree[2], position: topThree[2].rank ?? 3 } : null,
  ].filter(Boolean) as { user: ILeaderboardUser; position: number }[];

  const getPodiumStyles = (pos: number) => {
    if (pos === 1) {
      return {
        ring: 'ring-amber-400',
        badge: 'bg-amber-400 text-amber-950',
        height: 'sm:-mt-4 border-amber-200',
      };
    }
    if (pos === 2) {
      return {
        ring: 'ring-slate-300',
        badge: 'bg-slate-200 text-slate-800',
        height: 'border-slate-200',
      };
    }
    return {
      ring: 'ring-orange-300',
      badge: 'bg-orange-200 text-orange-900',
      height: 'border-orange-200',
    };
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-4 sm:p-6 pb-12">
      <div className="max-w-3xl mx-auto">
        {/* Cabecera con botón de volver a Comunidad */}
        <header className="mb-8 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/comunidad')}
            aria-label="Volver a comunidad"
            className="p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <ArrowLeft size={20} />
          </button>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2.5">
              <Trophy className="text-amber-500" size={28} aria-hidden="true" />
              Ranking Insular
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Los exploradores con más experiencia en Tenerife
            </p>
          </div>
        </header>

        {users.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-slate-600 text-sm">Todavía no hay jugadores en la clasificación.</p>
          </div>
        ) : (
          <>
            {/* Podio Top 3 */}
            {podiumOrder.length > 0 && (
              <section
                aria-label="Podio de los tres primeros"
                className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 items-end"
              >
                {podiumOrder.map(({ user, position }) => {
                  const styles = getPodiumStyles(position);
                  const isMe = user._id === currentUserId;

                  return (
                    <button
                      key={user._id}
                      type="button"
                      onClick={() => navigate(isMe ? '/perfil' : `/perfil/${user._id}`)}
                      className={`bg-white rounded-2xl p-5 border shadow-sm flex flex-col items-center text-center transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${styles.height} ${
                        isMe ? 'ring-2 ring-emerald-500' : ''
                      }`}
                    >
                      <span
                        className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full mb-3 flex items-center gap-1 ${styles.badge}`}
                      >
                        <Medal size={12} aria-hidden="true" /> #{position}
                      </span>

                      <img
                        src={
                          user.avatarUrl ||
                          `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`
                        }
                        alt={`Avatar de ${user.username}`}
                        className={`w-16 h-16 rounded-full object-cover bg-slate-100 ring-4 mb-3 ${styles.ring}`}
                      />

                      <p className="font-bold text-slate-900 truncate max-w-full">
                        {user.username}{' '}
                        {isMe && <span className="text-emerald-600 text-xs">(Tú)</span>}
                      </p>
                      <p className="text-xs text-slate-500 mb-2">Nivel {user.level || 1}</p>

                      <span className="bg-emerald-50 text-emerald-700 text-xs font-extrabold px-3 py-1 rounded-full">
                        {(user.xp || 0).toLocaleString('es-ES')} XP
                      </span>
                    </button>
                  );
                })}
              </section>
            )}

            {/* Resto de la clasificación */}
            {restUsers.length > 0 && (
              <section
                aria-label="Resto de la clasificación"
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
              >
                <ul className="divide-y divide-slate-100">
                  {restUsers.map((user, index) => {
                    const position = user.rank ?? index + 4;
                    const isMe = user._id === currentUserId;

                    return (
                      <li key={user._id}>
                        <button
                          type="button"
                          onClick={() => navigate(isMe ? '/perfil' : `/perfil/${user._id}`)}
                          className={`w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600 ${
                            isMe ? 'bg-emerald-50/70' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span className="w-7 text-center font-extrabold text-sm text-slate-500 shrink-0">
                              #{position}
                            </span>

                            <img
                              src={
                                user.avatarUrl ||
                                `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`
                              }
                              alt={`Avatar de ${user.username}`}
                              className="w-10 h-10 rounded-full object-cover bg-slate-100 shrink-0"
                            />

                            <div className="min-w-0">
                              <p className="font-bold text-sm text-slate-900 truncate">
                                {user.username}{' '}
                                {isMe && (
                                  <span className="ml-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                                    Tú
                                  </span>
                                )}
                              </p>
                              <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                                <span>Nv. {user.level || 1}</span>
                                {typeof user.visitedMunicipalitiesCount === 'number' && (
                                  <span className="hidden sm:inline-flex items-center gap-1">
                                    <MapPin size={12} aria-hidden="true" />
                                    {user.visitedMunicipalitiesCount}/31
                                  </span>
                                )}
                                {typeof user.consecutiveDays === 'number' &&
                                  user.consecutiveDays > 0 && (
                                    <span className="hidden sm:inline-flex items-center gap-1 text-orange-600 font-semibold">
                                      <Flame size={12} aria-hidden="true" />
                                      {user.consecutiveDays}d
                                    </span>
                                  )}
                              </div>
                            </div>
                          </div>

                          <span className="font-extrabold text-sm text-emerald-700 shrink-0">
                            {(user.xp || 0).toLocaleString('es-ES')} XP
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};