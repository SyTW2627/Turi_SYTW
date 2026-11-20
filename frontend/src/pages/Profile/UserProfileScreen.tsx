import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Award, MapPin, Loader2 } from 'lucide-react';
import axios from 'axios';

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

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex justify-center items-center">
        <Loader2 size={32} className="animate-spin text-green-500" />
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex flex-col items-center justify-center text-center">
        <p className="text-slate-600 font-bold mb-4">{error || 'Usuario no encontrado'}</p>
        <button
          onClick={() => navigate(-1)}
          className="bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
        >
          <ArrowLeft size={16} /> Volver
        </button>
      </div>
    );
  }

  const municipiosCount = user.visitedMunicipalities?.length || 0;
  const progresoPorcentaje = Math.min(Math.round((municipiosCount / 31) * 100), 100);
  const insignias = user.unlockedBadges || user.badges || [];

  return (
    <div className="min-h-screen bg-slate-50 pb-28 font-sans">
      {/* Top Header */}
      <div className="px-5 py-4 flex items-center gap-3 bg-white/80 backdrop-blur-md sticky top-0 z-10 border-b border-slate-100">
        <button
          onClick={() => navigate(-1)}
          className="p-2 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors text-slate-700"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-lg font-extrabold text-[#1a1f36]">Perfil de Explorador</h1>
      </div>

      <div className="px-5 mt-5 max-w-md mx-auto space-y-5">
        {/* Tarjeta de Identidad */}
        <div className="bg-white rounded-[28px] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 flex flex-col items-center text-center">
          <div className="relative mb-3">
            <img
              src={getSafeImageUrl(user.avatarUrl, user.username)}
              alt={user.username}
              className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md bg-slate-100"
            />
            <span className="absolute bottom-0 right-0 bg-[#1a1f36] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full border-2 border-white">
              NV. {user.level}
            </span>
          </div>

          <h2 className="text-xl font-extrabold text-[#1a1f36]">{user.username}</h2>

          {/* Rango dinámico y Ranking en la isla */}
          <div className="flex items-center justify-center gap-2 mt-1">
            <span className="text-xs font-bold text-green-600 bg-green-50 px-2.5 py-0.5 rounded-full border border-green-200">
              {user.rankName || 'Explorador'}
            </span>
            <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
              Top #{user.islandRanking || 1}
            </span>
          </div>

          {/* Barra de progreso XP hacia el siguiente nivel */}
          <div className="mt-4 bg-purple-50 p-3 rounded-2xl w-full text-xs font-bold">
            <div className="flex justify-between items-center text-purple-900 mb-1">
              <span>Experiencia</span>
              <span>
                {user.xp} / {user.nextLevelXp} XP
              </span>
            </div>
            <div className="w-full bg-purple-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-purple-600 h-2 rounded-full transition-all duration-500"
                style={{ width: `${Math.min((user.xp / (user.nextLevelXp || 1)) * 100, 100)}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Progreso de Conquista Insular */}
        <div className="bg-white rounded-[28px] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100">
          <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-2">
              <MapPin size={18} className="text-red-500" />
              <h3 className="font-extrabold text-sm text-[#1a1f36]">Conquista Insular</h3>
            </div>
            <span className="text-xs font-extrabold text-green-600">{progresoPorcentaje}%</span>
          </div>
          <p className="text-xs text-slate-400 mb-3">
            Ha explorado <span className="font-bold text-slate-700">{municipiosCount}</span> de 31 municipios.
          </p>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-green-500 h-2.5 rounded-full transition-all duration-500"
              style={{ width: `${progresoPorcentaje}%` }}
            ></div>
          </div>
        </div>

        {/* Colección de Insignias */}
        <div className="bg-white rounded-[28px] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100">
          <div className="flex items-center gap-2 mb-3">
            <Award size={18} className="text-amber-500" />
            <h3 className="font-extrabold text-sm text-[#1a1f36]">Insignias y Logros</h3>
          </div>

          {insignias.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">Aún no posee insignias desbloqueadas.</p>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {insignias.map((badge) => {
                const badgeTitle = badge.name || badge.title || 'Insignia';
                return (
                  <div
                    key={badge._id}
                    className="bg-slate-50 p-3 rounded-2xl flex flex-col items-center text-center border border-slate-100"
                  >
                    <img
                      src={getSafeImageUrl(badge.iconUrl, badgeTitle)}
                      alt={badgeTitle}
                      className="w-10 h-10 mb-1 object-contain"
                    />
                    <span className="font-bold text-[11px] text-slate-800 line-clamp-1">{badgeTitle}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};