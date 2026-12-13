import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Camera,
  ChevronRight,
  Flame,
  Gift,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Pencil,
  QrCode,
  Save,
  Shield,
  Store,
  Trophy,
  Users,
} from 'lucide-react';
import type { IUserProfile } from '../../types/user';
import { fetchUserProfile } from '../../services/userService';
import { useDispatch, useSelector } from 'react-redux';
import { logoutSuccess, updateCoins } from '../../store/slices/authSlice.js';
import axios from 'axios';
import type { RootState } from '../../store';
import { cn } from '../../components/ui/cn';
import { Button, IconButton } from '../../components/ui/button';
import { Field, Input } from '../../components/ui/field';
import { cardClass } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { ErrorState, Skeleton } from '../../components/ui/feedback';
import { Modal } from '../../components/ui/modal';
import { PageContainer } from '../../components/ui/page';
import { ThemeSwitcher } from '../../components/ui/theme';
import { BadgesSection, ConquestSection, TENERIFE_MUNICIPALITIES, XpProgress } from './profileSections';

interface IBadgeItem {
  _id: string;
  name: string;
  description: string;
  iconUrl?: string;
}

/** Accesos de la cuenta de comercio. */
const BUSINESS_LINKS = [
  { to: '/comercio', icon: LayoutDashboard, title: 'Panel de Comercio', text: 'Resumen de actividad y estadísticas' },
  { to: '/comercio/validar', icon: QrCode, title: 'Validar Cupón QR', text: 'Escanea y canjea cupones de clientes' },
  { to: '/comercio/recompensas', icon: Gift, title: 'Mis Recompensas', text: 'Crea y administra tus ofertas activas' },
];

/** Accesos de la cuenta de administración. */
const ADMIN_LINKS = [
  { to: '/admin', icon: BarChart3, title: 'Panel de Control', text: 'Estadísticas globales, gráficos y actividad' },
  { to: '/admin/missions', icon: MapPin, title: 'Gestión de Misiones', text: 'Crea, edita y posiciona retos en el mapa' },
  { to: '/admin/usuarios', icon: Users, title: 'Gestión de Usuarios', text: 'Administra cuentas, roles y comercios vinculados' },
  { to: '/admin/empresas', icon: Store, title: 'Gestión de Empresas', text: 'Alta, edición y control de comercios adheridos' },
];

export const ProfileScreen = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { userId, role } = useSelector((state: RootState) => state.auth);
  const isBusiness = role === 'business';
  const isAdmin = role === 'admin';
  const isTourist = !isBusiness && !isAdmin;

  const [profile, setProfile] = useState<IUserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  // Reintento manual desde el estado de error
  const [attempt, setAttempt] = useState(0);

  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ username: '', email: '' });
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordMismatch, setPasswordMismatch] = useState(false);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        setError(null);
        const currentUser = userId || localStorage.getItem('userId');
        if (!currentUser) {
          throw new Error('Usuario no autenticado');
        }
        const data = await fetchUserProfile(currentUser);
        setProfile(data);
        setEditForm({ username: data.username, email: data.email || '' });
        const userCoins = data.coins;

        if (isTourist && typeof userCoins === 'number') {
          dispatch(updateCoins(userCoins));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al conectar con la API');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [userId, isTourist, dispatch, attempt]);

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

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setAvatarPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!profile) return;
    try {
      const payload: { username: string; email: string; avatarUrl?: string } = {
        username: editForm.username,
        email: editForm.email,
      };
      if (avatarPreview) {
        payload.avatarUrl = avatarPreview;
      }

      const { data } = await axios.put('/api/users/me', payload);

      setProfile({
        ...profile,
        username: data.username ?? editForm.username,
        email: data.email ?? editForm.email,
        avatarUrl: data.avatarUrl ?? profile.avatarUrl,
      });
      setAvatarPreview(null);
      setIsEditing(false);
    } catch (err) {
      console.error('Error al guardar el perfil:', err);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMismatch(true);
      confirmPasswordRef.current?.focus();
      return;
    }
    setShowPasswordModal(false);
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };

  if (loading) {
    return (
      <PageContainer>
        <div role="status" className={cn(cardClass(), 'flex items-center gap-4 p-5 sm:p-6')}>
          <span className="sr-only">Cargando perfil...</span>
          <Skeleton className="size-20 rounded-pill sm:size-24" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </div>
      </PageContainer>
    );
  }
  if (error) {
    return (
      <PageContainer>
        <ErrorState title="No se ha podido cargar tu perfil" description={error} onRetry={() => setAttempt((n) => n + 1)} />
      </PageContainer>
    );
  }
  if (!profile) return null;

  const badges = (profile.unlockedBadges || []) as IBadgeItem[];
  const nameLabel = isBusiness ? 'Nombre del comercio' : 'Nombre de usuario';
  const visitedMunicipalities = profile.visitedMunicipalities || [];
  const visitedCount = visitedMunicipalities.length;

  return (
    <PageContainer className="grid grid-cols-1 gap-6">
      {/* Cabecera adaptada al rol */}
      <section className={cn(cardClass(), 'relative p-5 sm:p-6')}>
        {isEditing ? (
          <div className="mb-4 flex items-center justify-between gap-3">
            <h1 className="text-xl font-bold">Editar perfil</h1>
            <Button size="sm" icon={<Save size={16} />} onClick={handleSave}>
              Guardar
            </Button>
          </div>
        ) : (
          <IconButton
            label="Editar perfil"
            icon={<Pencil size={20} />}
            onClick={() => setIsEditing(true)}
            className="absolute top-3 right-3"
          />
        )}

        <div className={cn('flex gap-4 sm:gap-5', isEditing ? 'flex-col sm:flex-row sm:items-start' : 'items-center')}>
          <div className="relative shrink-0 self-start">
            <img
              src={
                avatarPreview ||
                profile.avatarUrl ||
                `https://api.dicebear.com/7.x/${isTourist ? 'avataaars' : 'initials'}/svg?seed=${profile.username}`
              }
              alt={isBusiness ? 'Logo del comercio' : 'Avatar del usuario'}
              className={cn(
                'size-20 rounded-pill bg-surface-muted object-cover ring-4 sm:size-24',
                isBusiness ? 'ring-info-soft' : 'ring-primary-soft',
              )}
            />
            {isEditing && (
              <>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
                <IconButton
                  label="Cambiar foto de perfil"
                  variant="primary"
                  size="sm"
                  icon={<Camera size={16} />}
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute -right-1 -bottom-1 ring-2 ring-surface"
                />
              </>
            )}
          </div>

          {isEditing ? (
            <div className="grid min-w-0 flex-1 grid-cols-1 gap-3">
              <Field label={nameLabel}>
                <Input
                  type="text"
                  aria-label={nameLabel}
                  value={editForm.username}
                  onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                  placeholder={isBusiness ? 'Nombre del comercio' : 'Usuario'}
                  autoComplete="username"
                />
              </Field>
              <Field label="Correo electrónico">
                <Input
                  type="email"
                  aria-label="Correo electrónico"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  placeholder="correo@ejemplo.com"
                  autoComplete="email"
                />
              </Field>
              <Button
                variant="secondary"
                size="sm"
                icon={<Lock size={16} />}
                onClick={() => setShowPasswordModal(true)}
                className="justify-self-start"
              >
                Cambiar Contraseña
              </Button>
            </div>
          ) : (
            <div className="min-w-0 flex-1 pr-10">
              <h1 className="truncate text-2xl font-extrabold tracking-tight font-stretch-expanded">{profile.username}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                {isAdmin ? (
                  <>
                    <Badge tone="primary">
                      <Shield size={12} /> Administrador
                    </Badge>
                    <span className="truncate text-sm text-ink-muted">{profile.email || 'Cuenta de administración'}</span>
                  </>
                ) : isBusiness ? (
                  <>
                    <Badge tone="info">
                      <Store size={12} /> Comercio
                    </Badge>
                    <span className="truncate text-sm text-ink-muted">{profile.email || 'Cuenta de comercio colaborador'}</span>
                  </>
                ) : (
                  <>
                    <Badge tone="primary">Nivel {profile.level}</Badge>
                    <span className="text-sm text-ink-muted">
                      Rango: <span className="font-semibold text-ink">{profile.rankName || 'Turista Novato'}</span>
                    </span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {isTourist && !isEditing && (
          <XpProgress xp={profile.xp} nextLevelXp={profile.nextLevelXp || 2000} level={profile.level} className="mt-5" />
        )}
      </section>

      {/* Cuerpo diferenciado por rol */}
      {isAdmin ? (
        <section aria-labelledby="gestion-admin" className={cn(cardClass(), 'overflow-hidden')}>
          <h2 id="gestion-admin" className="px-5 pt-5 pb-2 text-lg font-bold sm:px-6">
            Administración de la Plataforma
          </h2>
          <ul className="divide-y divide-line">
            {ADMIN_LINKS.map(({ to, icon: Icon, title, text }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-muted focus-visible:-outline-offset-3 sm:px-6"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary-soft-ink">
                    <Icon size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-sm text-ink-muted">{text}</span>
                  </span>
                  <ChevronRight size={20} className="shrink-0 text-ink-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : isBusiness ? (
        <section aria-labelledby="gestion-comercio" className={cn(cardClass(), 'overflow-hidden')}>
          <h2 id="gestion-comercio" className="px-5 pt-5 pb-2 text-lg font-bold sm:px-6">Gestión del Comercio</h2>
          <ul className="divide-y divide-line">
            {BUSINESS_LINKS.map(({ to, icon: Icon, title, text }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-muted focus-visible:-outline-offset-3 sm:px-6"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-info-soft text-info-soft-ink">
                    <Icon size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-sm text-ink-muted">{text}</span>
                  </span>
                  <ChevronRight size={20} className="shrink-0 text-ink-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          {/* Tarjetas de Estadísticas */}
          <dl className="grid grid-cols-3 gap-3">
            {[
              { label: 'Ranking', value: `#${profile.islandRanking || '-'}`, icon: Trophy },
              { label: 'Racha', value: `${profile.consecutiveDays} ${profile.consecutiveDays === 1 ? 'día' : 'días'}`, icon: Flame },
              { label: 'Municipios', value: `${visitedCount}/${TENERIFE_MUNICIPALITIES.length}`, icon: MapPin },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className={cn(cardClass(), 'px-2 py-3 text-center')}>
                <dt className="flex items-center justify-center gap-1 text-xs font-semibold text-ink-muted">
                  <Icon size={14} />
                  {label}
                </dt>
                <dd className="mt-1 text-lg font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Conquista Insular */}
          <ConquestSection
            visited={visitedMunicipalities}
            summary={`Has explorado ${visitedCount} de ${TENERIFE_MUNICIPALITIES.length} municipios.`}
            showMunicipalities
          />

          {/* Insignias Desbloqueadas */}
          <BadgesSection
            title="Insignias Desbloqueadas"
            emptyText="Aún no has desbloqueado ninguna insignia. ¡Sigue explorando Tenerife!"
            badges={badges.map((badge) => ({
              id: badge._id,
              name: badge.name,
              description: badge.description,
              imageUrl: badge.iconUrl || `https://api.dicebear.com/7.x/icons/svg?seed=${badge.name}`,
            }))}
          />
        </>
      )}

      {/* Ajustes y Cerrar Sesión */}
      <section aria-labelledby="ajustes" className={cn(cardClass(), 'grid grid-cols-1 gap-5 p-5 sm:p-6')}>
        <h2 id="ajustes" className="text-lg font-bold">Ajustes</h2>
        <ThemeSwitcher className="max-w-sm" />
        <Button variant="secondary" icon={<LogOut size={18} />} onClick={handleLogout} className="w-full sm:w-auto sm:justify-self-start">
          Cerrar Sesión
        </Button>
      </section>

      {/* Modal de Cambio de Contraseña */}
      <Modal
        open={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        closeLabel="Cerrar modal"
        size="sm"
        title="Cambiar Contraseña"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowPasswordModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="password-form">
              Actualizar Contraseña
            </Button>
          </>
        }
      >
        <form id="password-form" onSubmit={handlePasswordChange} className="grid grid-cols-1 gap-4">
          <Field label="Contraseña actual">
            <Input
              type="password"
              autoComplete="current-password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              required
            />
          </Field>
          <Field label="Nueva contraseña">
            <Input
              type="password"
              autoComplete="new-password"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              required
            />
          </Field>
          <Field label="Repetir nueva contraseña" error={passwordMismatch ? 'Las contraseñas nuevas no coinciden' : undefined}>
            <Input
              ref={confirmPasswordRef}
              type="password"
              autoComplete="new-password"
              value={passwordForm.confirmPassword}
              onChange={(e) => {
                setPasswordForm({ ...passwordForm, confirmPassword: e.target.value });
                setPasswordMismatch(false);
              }}
              required
            />
          </Field>
        </form>
      </Modal>
    </PageContainer>
  );
};