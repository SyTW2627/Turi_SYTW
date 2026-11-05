import { useEffect, useState } from 'react';
import type { IUserProfile } from '../../types/user';
import { fetchUserProfile } from '../../services/userService';

const TEST_USER_ID = '6aebc267470345747e4c7109';

// Lista estática de los 31 municipios de Tenerife
const TENERIFE_MUNICIPALITIES = [
  "Adeje", "Arafo", "Arico", "Arona", "Buenavista", 
  "Candelaria", "El Rosario", "El Sauzal", "El Tanque", "Fasnia",
  "Garachico", "Granadilla de Abona", "Guía de Isora", "Güímar", "Icod de los Vinos",
  "La Guancha", "La Laguna", "La Matanza", "La Orotava", "La Victoria",
  "Los Realejos", "Los Silos", "Puerto de la Cruz", "San Juan de la Rambla",
  "San Miguel", "Santa Cruz de Tenerife", "Santa Úrsula", "Santiago del Teide",
  "Tacoronte", "Tegueste", "Vilaflor"
];

export const ProfileScreen = () => {
  const [profile, setProfile] = useState<IUserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        const data = await fetchUserProfile(TEST_USER_ID);
        setProfile(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al conectar con la API');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  if (loading) return <div className="min-h-screen flex justify-center items-center text-slate-500 font-medium">Cargando perfil...</div>;
  if (error) return <div className="min-h-screen flex justify-center items-center text-red-500 font-medium">{error}</div>;
  if (!profile) return null;

  const conquestPercentage = Math.round((profile.visitedMunicipalities.length / TENERIFE_MUNICIPALITIES.length) * 100);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-20 p-4">
      
      {/* Cabecera (Avatar y Nivel) */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-6 mt-4">
        <div className="flex items-center gap-5">
          <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-green-500 to-blue-400 shrink-0">
            <img 
              src={profile.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.username}`} 
              alt="Avatar del usuario" 
              className="w-full h-full object-cover rounded-full bg-white"
            />
          </div>
          {/* Información principal */}
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold tracking-tight truncate">
                {profile.username}
              </h1>
              <span className="bg-green-100 text-green-700 text-xs font-extrabold px-2 py-1 rounded-md whitespace-nowrap shrink-0">
                NV. {profile.level}
              </span>
            </div>
            
            <p className="text-slate-500 font-medium mb-1 text-sm truncate">
              Rango: <span className="font-bold text-slate-700">{profile.rankName}</span>
            </p>
            
            <p className="text-green-600 text-xs font-bold truncate">
              {profile.xp.toLocaleString('es-ES')} / {profile.nextLevelXp.toLocaleString('es-ES')} XP
            </p>
          </div>
        </div>
      </div>

      {/* Tarjetas de Estadísticas */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-100 text-center">
          <p className="text-slate-400 text-xs font-semibold mb-1">Ranking</p>
          <p className="text-lg font-bold text-slate-700">#{profile.islandRanking}</p>
        </div>
        <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-100 text-center">
          <p className="text-slate-400 text-xs font-semibold mb-1">Racha</p>
          <p className="text-lg font-bold text-orange-500">{profile.consecutiveDays} 🔥</p>
        </div>
        <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-100 text-center">
          <p className="text-slate-400 text-xs font-semibold mb-1">Municipios</p>
          <p className="text-lg font-bold text-blue-500">{profile.visitedMunicipalities.length}/31</p>
        </div>
      </div>

      {/* Conquista Insular */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-6">
        <div className="flex justify-between items-end mb-4">
          <h2 className="text-lg font-bold text-slate-800">Conquista Insular</h2>
          <span className="text-sm font-bold text-green-500">{conquestPercentage}%</span>
        </div>

        {/* Barra de progreso dinámica */}
        <div className="w-full bg-slate-100 rounded-full h-3 mb-6 overflow-hidden">
          <div 
            className="bg-green-500 h-3 rounded-full transition-all duration-1000 ease-out" 
            style={{ width: `${conquestPercentage}%` }}
          ></div>
        </div>

        {/* Nube de etiquetas de municipios */}
        <div className="flex flex-wrap gap-2">
          {TENERIFE_MUNICIPALITIES.map((mun) => {
            const isVisited = profile.visitedMunicipalities.includes(mun);
            return (
              <span 
                key={mun} 
                className={`px-3 py-1.5 text-xs font-bold rounded-full border ${
                  isVisited 
                    ? 'bg-green-50 text-green-700 border-green-200' 
                    : 'bg-slate-50 text-slate-400 border-slate-100'
                }`}
              >
                {mun}
              </span>
            );
          })}
        </div>
      </div>

      {/* Insignias Desbloqueadas */}
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-4 px-2">Insignias Desbloqueadas</h2>
        
        {profile.unlockedBadges.length === 0 ? (
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center">
            <p className="text-slate-500 text-sm">
              Aún no has desbloqueado ninguna insignia. ¡Sigue explorando Tenerife!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {profile.unlockedBadges.map((badge) => (
              <div 
                key={badge._id} 
                className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center"
              >
                <div className="w-16 h-16 bg-slate-50 rounded-full mb-3 p-2 border border-slate-100 flex items-center justify-center">
                  <img 
                    src={badge.iconUrl || `https://api.dicebear.com/7.x/icons/svg?seed=${badge.name}`} 
                    alt={`Insignia ${badge.name}`} 
                    className="w-full h-full object-contain"
                  />
                </div>
                <h3 className="font-bold text-sm text-slate-700 mb-1">{badge.name}</h3>
                <p className="text-xs text-slate-500 leading-tight">{badge.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};