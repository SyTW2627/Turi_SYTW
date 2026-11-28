import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Edit2, Save, Camera, Lock, X, Store, QrCode, Gift, LayoutDashboard } from 'lucide-react';
import type { IUserProfile } from '../../types/user';
import { fetchUserProfile } from '../../services/userService';
import { useDispatch, useSelector } from 'react-redux';
import { logoutSuccess, updateCoins } from '../../store/slices/authSlice.js';
import axios from 'axios';
import type { RootState } from '../../store';

const TENERIFE_MUNICIPALITIES = [
  "Adeje", "Arafo", "Arico", "Arona", "Buenavista",
  "Candelaria", "El Rosario", "El Sauzal", "El Tanque", "Fasnia",
  "Garachico", "Granadilla de Abona", "Guía de Isora", "Güímar", "Icod de los Vinos",
  "La Guancha", "La Laguna", "La Matanza", "La Orotava", "La Victoria",
  "Los Realejos", "Los Silos", "Puerto de la Cruz", "San Juan de la Rambla",
  "San Miguel", "Santa Cruz de Tenerife", "Santa Úrsula", "Santiago del Teide",
  "Tacoronte", "Tegueste", "Vilaflor"
];

interface IBadgeItem {
  _id: string;
  name: string;
  description: string;
  iconUrl?: string;
}

export const ProfileScreen = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { userId, role } = useSelector((state: RootState) => state.auth);
  const isBusiness = role === 'business';

  const [profile, setProfile] = useState<IUserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ username: '', email: '' });

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        const currentUser = userId || localStorage.getItem('userId');
        if (!currentUser) {
          throw new Error('Usuario no autenticado');
        }
        const data = await fetchUserProfile(currentUser);
        setProfile(data);
        setEditForm({ username: data.username, email: data.email || '' });
        const userCoins = data.coins;

        if (!isBusiness && typeof userCoins === 'number') {
          dispatch(updateCoins(userCoins));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al conectar con la API');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [userId, isBusiness, dispatch]);

  const handleLogout = async () => {
    try {
      await axios.post('/api/auth/logout');
    } catch (err) {
      console.error('Error al cerrar sesión en el backend:', err);
    } finally {
      dispatch(logoutSuccess());
      navigate('/login');
    }
  };

  const handleSave = async () => {
    if (profile) {
      setProfile({ ...profile, username: editForm.username, email: editForm.email });
    }
    setIsEditing(false);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert('Las contraseñas nuevas no coinciden');
      return;
    }
    setShowPasswordModal(false);
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };

  if (loading) return <div className="min-h-screen flex justify-center items-center text-slate-500 font-medium bg-slate-50">Cargando perfil...</div>;
  if (error) return <div className="min-h-screen flex justify-center items-center text-red-500 font-medium bg-slate-50">{error}</div>;
  if (!profile) return null;

  const conquestPercentage = Math.round(((profile.visitedMunicipalities?.length || 0) / TENERIFE_MUNICIPALITIES.length) * 100);
  const badges = (profile.unlockedBadges || []) as IBadgeItem[];

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-800 font-sans p-4 sm:p-6 ${isBusiness ? 'pb-12' : 'pb-24'}`}>
      <div className="max-w-5xl mx-auto">

        {/* Cabecera adaptada al rol */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-6 mt-2 relative">
          <button
            type="button"
            onClick={() => isEditing ? handleSave() : setIsEditing(true)}
            aria-label={isEditing ? 'Guardar cambios del perfil' : 'Editar perfil'}
            className="absolute top-4 right-4 text-slate-500 hover:text-green-600 transition-colors bg-slate-50 p-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
          >
            {isEditing ? <Save size={20} className="text-green-600" /> : <Edit2 size={20} />}
          </button>

          <div className="flex items-start gap-5">
            <div className="relative">
              <div className={`w-24 h-24 rounded-full p-1 shrink-0 ${isBusiness ? 'bg-gradient-to-tr from-blue-600 to-indigo-400' : 'bg-gradient-to-tr from-green-500 to-blue-400'}`}>
                <img
                  src={profile.avatarUrl || `https://api.dicebear.com/7.x/${isBusiness ? 'initials' : 'avataaars'}/svg?seed=${profile.username}`}
                  alt={isBusiness ? 'Logo del comercio' : 'Avatar del usuario'}
                  className="w-full h-full object-cover rounded-full bg-white"
                />
              </div>
              {isEditing && (
                <button
                  type="button"
                  aria-label="Cambiar foto de perfil"
                  className="absolute bottom-0 right-0 bg-green-500 text-white p-2 rounded-full border-2 border-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600"
                >
                  <Camera size={14} />
                </button>
              )}
            </div>

            <div className="flex-1 min-w-0 pr-12">
              <div className="flex flex-wrap items-center gap-2 mb-1 mt-1">
                {isEditing ? (
                  <input
                    type="text"
                    value={editForm.username}
                    onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                    aria-label={isBusiness ? 'Nombre del comercio' : 'Nombre de usuario'}
                    className="w-full text-xl font-bold tracking-tight bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                    placeholder={isBusiness ? 'Nombre del comercio' : 'Usuario'}
                  />
                ) : (
                  <h1 className="text-2xl font-bold tracking-tight truncate">
                    {profile.username}
                  </h1>
                )}

                {!isEditing && (
                  isBusiness ? (
                    <span className="bg-blue-100 text-blue-700 text-xs font-extrabold px-2.5 py-1 rounded-md whitespace-nowrap shrink-0 flex items-center gap-1">
                      <Store size={12} aria-hidden="true" /> COMERCIO
                    </span>
                  ) : (
                    <span className="bg-green-100 text-green-700 text-xs font-extrabold px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
                      NV. {profile.level}
                    </span>
                  )
                )}
              </div>

              {isEditing ? (
                <div className="w-full mt-1">
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    aria-label="Correo electrónico"
                    className="w-full text-sm font-medium bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                    placeholder="correo@ejemplo.com"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(true)}
                    className="mt-3 w-full sm:w-auto px-4 flex items-center justify-center gap-2 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 py-2 rounded-lg transition-colors"
                  >
                    <Lock size={16} aria-hidden="true" />
                    Cambiar Contraseña
                  </button>
                </div>
              ) : isBusiness ? (
                <p className="text-slate-600 font-medium text-sm truncate mt-1">
                  {profile.email || 'Cuenta de comercio colaborador'}
                </p>
              ) : (
                <>
                  <p className="text-slate-600 font-medium mb-1 text-sm truncate">
                    Rango: <span className="font-bold text-slate-800">{profile.rankName || 'Turista Novato'}</span>
                  </p>
                  <p className="text-green-700 text-xs font-bold truncate">
                    {profile.xp.toLocaleString('es-ES')} / {profile.nextLevelXp?.toLocaleString('es-ES') || 2000} XP
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Cuerpo diferenciado por rol */}
        {isBusiness ? (
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-8 space-y-3">
            <h2 className="text-lg font-bold text-slate-800 mb-3">Gestión del Comercio</h2>

            <button
              type="button"
              onClick={() => navigate('/comercio')}
              className="w-full flex items-center gap-3 p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <div className="p-2.5 rounded-lg bg-blue-100 text-blue-600">
                <LayoutDashboard size={20} aria-hidden="true" />
              </div>
              <div>
                <p className="font-bold text-slate-800 text-sm">Panel de Comercio</p>
                <p className="text-xs text-slate-600">Resumen de actividad y estadísticas</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/comercio/validar')}
              className="w-full flex items-center gap-3 p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <div className="p-2.5 rounded-lg bg-emerald-100 text-emerald-700">
                <QrCode size={20} aria-hidden="true" />
              </div>
              <div>
                <p className="font-bold text-slate-800 text-sm">Validar Cupón QR</p>
                <p className="text-xs text-slate-600">Escanea y canjea cupones de clientes</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/comercio/recompensas')}
              className="w-full flex items-center gap-3 p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
            >
              <div className="p-2.5 rounded-lg bg-amber-100 text-amber-700">
                <Gift size={20} aria-hidden="true" />
              </div>
              <div>
                <p className="font-bold text-slate-800 text-sm">Mis Recompensas</p>
                <p className="text-xs text-slate-600">Crea y administra tus ofertas activas</p>
              </div>
            </button>
          </div>
        ) : (
          <>
            {/* Tarjetas de Estadísticas */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-100 text-center">
                <p className="text-slate-500 text-xs font-semibold mb-1">Ranking</p>
                <p className="text-lg font-bold text-slate-800">#{profile.islandRanking || '-'}</p>
              </div>
              <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-100 text-center">
                <p className="text-slate-500 text-xs font-semibold mb-1">Racha</p>
                <p className="text-lg font-bold text-orange-600">{profile.consecutiveDays} 🔥</p>
              </div>
              <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-100 text-center">
                <p className="text-slate-500 text-xs font-semibold mb-1">Municipios</p>
                <p className="text-lg font-bold text-blue-600">{profile.visitedMunicipalities.length}/31</p>
              </div>
            </div>

            {/* Conquista Insular */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-6">
              <div className="flex justify-between items-end mb-4">
                <h2 className="text-lg font-bold text-slate-800">Conquista Insular</h2>
                <span className="text-sm font-bold text-green-600">{conquestPercentage}%</span>
              </div>

              <div className="w-full bg-slate-100 rounded-full h-3 mb-6 overflow-hidden">
                <div
                  className="bg-green-500 h-3 rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${conquestPercentage}%` }}
                ></div>
              </div>

              <div className="flex flex-wrap gap-2">
                {TENERIFE_MUNICIPALITIES.map((mun) => {
                  const isVisited = profile.visitedMunicipalities.includes(mun);
                  return (
                    <span
                      key={mun}
                      className={`px-3 py-1.5 text-xs font-bold rounded-full border ${
                        isVisited
                          ? 'bg-green-50 text-green-700 border-green-200'
                          : 'bg-slate-50 text-slate-500 border-slate-200'
                      }`}
                    >
                      {mun}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Insignias Desbloqueadas */}
            <div className="mb-8">
              <h2 className="text-lg font-bold text-slate-800 mb-4 px-2">Insignias Desbloqueadas</h2>

              {badges.length === 0 ? (
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center">
                  <p className="text-slate-600 text-sm">
                    Aún no has desbloqueado ninguna insignia. ¡Sigue explorando Tenerife!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {badges.map((badge) => (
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
                      <h3 className="font-bold text-sm text-slate-800 mb-1">{badge.name}</h3>
                      <p className="text-xs text-slate-600 leading-tight">{badge.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* Botón Cerrar Sesión */}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full bg-red-50 text-red-600 border border-red-200 font-bold text-lg rounded-2xl py-4 flex items-center justify-center gap-2 hover:bg-red-100 active:scale-95 transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          <LogOut size={20} aria-hidden="true" />
          Cerrar Sesión
        </button>

      </div>

      {/* Modal de Cambio de Contraseña */}
      {showPasswordModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="password-modal-title"
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
        >
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-xl relative animate-in fade-in zoom-in duration-200">
            <button
              type="button"
              onClick={() => setShowPasswordModal(false)}
              aria-label="Cerrar modal"
              className="absolute top-4 right-4 text-slate-500 hover:text-slate-700 bg-slate-50 p-2 rounded-full"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="bg-green-100 text-green-700 p-2 rounded-xl">
                <Lock size={24} aria-hidden="true" />
              </div>
              <h3 id="password-modal-title" className="text-xl font-bold text-slate-800">Cambiar Contraseña</h3>
            </div>

            <form onSubmit={handlePasswordChange} className="flex flex-col gap-4">
              <div>
                <label htmlFor="current-password" className="block text-xs font-bold text-slate-600 mb-1 ml-1">Contraseña Actual</label>
                <input
                  id="current-password"
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label htmlFor="new-password" className="block text-xs font-bold text-slate-600 mb-1 ml-1">Nueva Contraseña</label>
                <input
                  id="new-password"
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label htmlFor="confirm-password" className="block text-xs font-bold text-slate-600 mb-1 ml-1">Repetir Nueva Contraseña</label>
                <input
                  id="confirm-password"
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-green-600 text-white font-bold text-lg rounded-xl py-4 mt-2 hover:bg-green-700 active:scale-95 transition-all shadow-sm"
              >
                Actualizar Contraseña
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};