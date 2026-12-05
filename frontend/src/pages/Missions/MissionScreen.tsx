import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { setMissions, type IMission } from '../../store/slices/missionsSlice';
import type { RootState, AppDispatch } from '../../store';
import { ChevronRight, MapPin, Search, SearchX, Store } from 'lucide-react';
import { PageContainer, PageHeader } from '../../components/ui/page';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/field';
import { cardClass } from '../../components/ui/card';
import { CoinBadge, XpBadge } from '../../components/ui/badge';
import { CategoryIcon, CategoryLabel } from '../../components/ui/category';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/feedback';

/** Esqueleto con la forma de una tarjeta de misión. */
const MissionSkeleton = () => (
  <li className={`${cardClass()} flex items-center gap-4 p-4`}>
    <Skeleton className="size-11 rounded-pill" />
    <div className="flex-1 space-y-2">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/3" />
    </div>
  </li>
);

const MissionCard = ({ mission }: { mission: IMission }) => (
  <li>
    <Link
      to="/mapa"
      state={{ openMissionId: mission._id }}
      className={`${cardClass({ interactive: true })} flex items-center gap-4 p-4`}
    >
      <CategoryIcon category={mission.category} />

      <div className="min-w-0 flex-1">
        <CategoryLabel category={mission.category} />
        <h2 className="line-clamp-2 font-bold leading-snug">{mission.title}</h2>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-muted">
          <MapPin size={14} className="shrink-0" />
          {mission.municipality}
        </p>
        {mission.sponsorId?.name && (
          <p className="flex items-center gap-1 text-sm text-ink-muted">
            <Store size={14} className="shrink-0" />
            {mission.sponsorId.name}
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <XpBadge value={mission.xpReward} />
          <CoinBadge value={mission.coinReward} />
        </div>
      </div>

      <ChevronRight size={20} className="shrink-0 text-ink-muted" />
    </Link>
  </li>
);

export const MissionsScreen = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  // Leemos las misiones y el rol desde Redux
  const missions = useSelector((state: RootState) => state.missions.items);
  const role = useSelector((state: RootState) => state.auth.role);

  const [loading, setLoading] = useState(missions.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  // Reintento manual desde el estado de error
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const fetchMissions = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const response = await axios.get<IMission[]>('/api/missions', {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        dispatch(setMissions(response.data));
      } catch (err) {
        console.error('Error al cargar misiones:', err);
        setError('No se pudieron cargar las misiones. Comprueba tu conexión.');
      } finally {
        setLoading(false);
      }
    };
      fetchMissions();
  }, [dispatch, missions.length, attempt]);

  const filteredMissions = missions.filter(
    (m) =>
      m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.municipality.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleRetry = () => {
    setError(null);
    setAttempt((n) => n + 1);
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div role="status">
          <span className="sr-only">Buscando misiones cercanas...</span>
          <ul aria-hidden="true" className="grid grid-cols-1 gap-3">
            {[0, 1, 2, 3].map((n) => (
              <MissionSkeleton key={n} />
            ))}
          </ul>
        </div>
      );
    }

    if (error) {
      return <ErrorState title="No se han podido cargar las misiones" description="Comprueba tu conexión y vuelve a intentarlo." onRetry={handleRetry} />;
    }

    return (
      <>
        <p role="status" className="mb-3 text-sm text-ink-muted">
          {filteredMissions.length === 1 ? '1 misión' : `${filteredMissions.length} misiones`}
        </p>
        {filteredMissions.length === 0 ? (
          <EmptyState
            icon={<SearchX />}
            title="No hay misiones con esa búsqueda"
            description="Prueba con otro nombre o con un municipio de la isla."
            action={
              <Button variant="secondary" onClick={() => setSearchTerm('')}>
                Borrar búsqueda
              </Button>
            }
          />
        ) : (
          <ul className="grid grid-cols-1 gap-3">
            {filteredMissions.map((mission) => (
              <MissionCard key={mission._id} mission={mission} />
            ))}
          </ul>
        )}
      </>
    );
  };

  return (
    <PageContainer>
      <PageHeader
        title="Explora Tenerife"
        description="Completa retos y gana recompensas"
        actions={
          role === 'admin' && (
            <Button variant="secondary" size="sm" onClick={() => navigate('/admin/missions')}>
              Gestionar Misiones
            </Button>
          )
        }
      />

      <div className="mt-6 mb-4">
        <Input
          type="search"
          icon={<Search />}
          aria-label="Buscar misiones por nombre o municipio"
          placeholder="Buscar por nombre o municipio..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          disabled={loading || Boolean(error)}
        />
      </div>

      {renderContent()}
    </PageContainer>
  );
};
