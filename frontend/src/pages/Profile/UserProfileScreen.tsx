import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import axios from 'axios';
import { cn } from '../../components/ui/cn';
import { Button } from '../../components/ui/button';
import { cardClass } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { ErrorState, Skeleton } from '../../components/ui/feedback';
import { PageContainer } from '../../components/ui/page';
import { BadgesSection, ConquestSection, TENERIFE_MUNICIPALITIES, XpProgress } from './profileSections';

interface IBadge {
  _id: string;
  name?: string;
  title?: string;
  description: string;
  iconUrl: string;
}

interface IPublicUser {
  _id: string;
  username: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  rankName: string;
  islandRanking: number;
  avatarUrl?: string;
  visitedMunicipalities: string[];
  unlockedBadges?: IBadge[];
  badges?: IBadge[];
}

export const UserProfileScreen = () => {
  const params = useParams<{ userId?: string; id?: string }>();
  const targetUserId = params.userId || params.id;
  const navigate = useNavigate();

  const [user, setUser] = useState<IPublicUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!targetUserId) {
        setError('ID de usuario no proporcionado.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const res = await axios.get(`/api/users/${targetUserId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });

        // Soporta tanto si viene directo en res.data como si viene en res.data.data
        const userData = res.data?.data || res.data;

        if (userData && (userData._id || userData.username)) {
          setUser(userData);
        } else {
          setError('No se pudieron obtener los datos del usuario.');
        }
      } catch (err: any) {
        console.error('Error al cargar perfil:', err);
        const msg = err.response?.data?.message || 'No se pudo encontrar la información de este explorador.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, [targetUserId]);

  const getSafeImageUrl = (url?: string, seed: string = 'avatar') => {
    if (!url || url.startsWith('file:///')) {
      return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
    }
    return url;
  };

  const backButton = (
    <Button variant="ghost" size="sm" icon={<ArrowLeft size={18} />} onClick={() => navigate(-1)} className="-ml-3">
      Volver
    </Button>
  );

  if (loading) {
    return (
      <PageContainer width="sm">
        <div role="status" className={cn(cardClass(), 'flex flex-col items-center gap-3 p-6')}>
          <span className="sr-only">Cargando perfil...</span>
          <Skeleton className="size-24 rounded-pill" />
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
      </PageContainer>
    );
  }

  if (error || !user) {
    return (
      <PageContainer width="sm">
        {backButton}
        <ErrorState title="No se ha podido abrir este perfil" description={error || 'Usuario no encontrado'} />
      </PageContainer>
    );
  }

  const municipiosCount = user.visitedMunicipalities?.length || 0;
  const insignias = user.unlockedBadges || user.badges || [];

  return (
    <PageContainer width="sm" className="grid grid-cols-1 gap-6">
      <div>{backButton}</div>

      {/* Tarjeta de Identidad */}
      <section className={cn(cardClass(), 'p-5 sm:p-6')}>
        <div className="flex flex-col items-center text-center">
          <img
            src={getSafeImageUrl(user.avatarUrl, user.username)}
            alt=""
            className="size-24 rounded-pill bg-surface-muted object-cover ring-4 ring-primary-soft"
          />
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight font-stretch-expanded">{user.username}</h1>

          {/* Nivel, rango dinámico y puesto en la isla */}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <Badge tone="primary">Nivel {user.level}</Badge>
            <Badge tone="neutral">{user.rankName || 'Explorador'}</Badge>
            <Badge tone="coin">Top #{user.islandRanking || 1}</Badge>
          </div>
        </div>

        {/* Progreso de XP hacia el siguiente nivel */}
        <XpProgress xp={user.xp} nextLevelXp={user.nextLevelXp || 1} level={user.level} className="mt-5" />
      </section>

      {/* Progreso de Conquista Insular */}
      <ConquestSection
        visited={user.visitedMunicipalities || []}
        summary={`Ha explorado ${municipiosCount} de ${TENERIFE_MUNICIPALITIES.length} municipios.`}
      />

      {/* Colección de Insignias */}
      <BadgesSection
        title="Insignias y Logros"
        emptyText="Aún no posee insignias desbloqueadas."
        badges={insignias.map((badge) => {
          const badgeTitle = badge.name || badge.title || 'Insignia';
          return {
            id: badge._id,
            name: badgeTitle,
            description: badge.description,
            imageUrl: getSafeImageUrl(badge.iconUrl, badgeTitle),
          };
        })}
      />
    </PageContainer>
  );
};
