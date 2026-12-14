import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Loader2, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/button';
import { CoinBadge, XpBadge } from '../../components/ui/badge';
import { EmptyState, Notice } from '../../components/ui/feedback';
import { Field, Input, Select } from '../../components/ui/field';
import { Modal } from '../../components/ui/modal';
import { PageHeader } from '../../components/ui/page';
import { Table, TBody, TD, TH, THead, TR } from '../../components/ui/table';

type UserRole = 'tourist' | 'business' | 'admin';

interface BusinessOption {
  _id: string;
  name: string;
  municipality: string;
}

interface AdminUser {
  _id: string;
  username: string;
  email: string;
  role: UserRole;
  coins: number;
  xp: number;
  level: number;
  businessId?: { _id: string; name: string; municipality: string } | null;
  createdAt?: string;
}

interface UserFormState {
  username: string;
  email: string;
  password: string;
  role: UserRole;
  businessId: string;
  coins: number;
  xp: number;
  level: number;
}

const INITIAL_FORM: UserFormState = {
  username: '',
  email: '',
  password: '',
  role: 'tourist',
  businessId: '',
  coins: 0,
  xp: 0,
  level: 1,
};

const ROLE_LABELS: Record<UserRole, { label: string; style: string }> = {
  tourist: { label: 'Turista', style: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  business: { label: 'Comercio', style: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  admin: { label: 'Admin', style: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
};

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ message?: string }>(err) && err.response?.data?.message) {
    return err.response.data.message;
  }
  return fallback;
};

export const AdminUsersScreen = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [businesses, setBusinesses] = useState<BusinessOption[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [form, setForm] = useState<UserFormState>(INITIAL_FORM);
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {};
      if (search.trim()) params.search = search.trim();
      if (roleFilter !== 'all') params.role = roleFilter;

      const res = await axios.get<{ success: boolean; data: AdminUser[] }>('/api/admin/users', { params });
      setUsers(res.data.data);
    } catch (err) {
      setFeedback({ type: 'err', msg: getErrorMessage(err, 'No se pudieron cargar los usuarios.') });
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadUsers();
    }, 200);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);

  useEffect(() => {
    axios
      .get<{ success: boolean; data: BusinessOption[] }>('/api/admin/businesses')
      .then((res) => setBusinesses(res.data.data))
      .catch(() => setBusinesses([]));
  }, []);

  const openCreateModal = () => {
    setEditingUser(null);
    setForm(INITIAL_FORM);
    setFeedback(null);
    setModalOpen(true);
  };

  const openEditModal = (user: AdminUser) => {
    setEditingUser(user);
    setForm({
      username: user.username,
      email: user.email,
      password: '',
      role: user.role,
      businessId: user.businessId?._id ?? '',
      coins: user.coins,
      xp: user.xp,
      level: user.level,
    });
    setFeedback(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const isTourist = form.role === 'tourist';

    try {
      if (editingUser) {
        const updatePayload: Record<string, unknown> = {
          username: form.username,
          email: form.email,
          role: form.role,
          businessId: form.role === 'business' ? form.businessId || null : null,
        };
        if (isTourist) {
          updatePayload.coins = Number(form.coins);
          updatePayload.xp = Number(form.xp);
          updatePayload.level = Number(form.level);
        }

        await axios.put(`/api/admin/users/${editingUser._id}`, updatePayload);
        setFeedback({ type: 'ok', msg: 'Usuario actualizado correctamente.' });
      } else {
        await axios.post('/api/admin/users', {
          username: form.username,
          email: form.email,
          password: form.password,
          role: form.role,
          businessId: form.role === 'business' && form.businessId ? form.businessId : undefined,
          coins: isTourist ? Number(form.coins) : 0,
          xp: isTourist ? Number(form.xp) : 0,
          level: isTourist ? Number(form.level) : 1,
        });
        setFeedback({ type: 'ok', msg: 'Usuario creado correctamente.' });
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      setFeedback({ type: 'err', msg: getErrorMessage(err, 'No se pudo guardar el usuario.') });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;
    try {
      setDeleting(true);
      await axios.delete(`/api/admin/users/${userToDelete._id}`);
      setFeedback({ type: 'ok', msg: `Usuario «${userToDelete.username}» eliminado.` });
      setUserToDelete(null);
      await loadUsers();
    } catch (err) {
      setFeedback({ type: 'err', msg: getErrorMessage(err, 'No se pudo eliminar el usuario.') });
      setUserToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Gestión de Usuarios"
          description="Administra cuentas, roles, comercios vinculados y progreso de los usuarios."
        />
        <Button icon={<Plus size={18} />} onClick={openCreateModal}>
          Nuevo usuario
        </Button>
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="relative sm:col-span-8">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            type="search"
            placeholder="Buscar por nombre de usuario o email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="sm:col-span-4">
          <Select
            aria-label="Filtrar por rol"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
          >
            <option value="all">Todos los roles</option>
            <option value="tourist">Turistas</option>
            <option value="business">Comercios</option>
            <option value="admin">Administradores</option>
          </Select>
        </div>
      </div>

      {feedback && (
        <Notice tone={feedback.type === 'ok' ? 'success' : 'error'} role={feedback.type === 'ok' ? 'status' : 'alert'}>
          {feedback.msg}
        </Notice>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-ink-muted">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Cargando usuarios...</span>
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users />}
          title="No se encontraron usuarios"
          description="Prueba con otro filtro o crea un usuario nuevo."
          headingLevel={2}
        />
      ) : (
        <Table caption="Listado de usuarios de Turi">
          <THead>
            <TR>
              <TH>Usuario</TH>
              <TH>Rol</TH>
              <TH>Comercio vinculado</TH>
              <TH>Progreso</TH>
              <TH className="text-right">Acciones</TH>
            </TR>
          </THead>
          <TBody>
            {users.map((user) => {
              const roleBadge = ROLE_LABELS[user.role];
              return (
                <TR key={user._id}>
                  <TD>
                    <p className="font-semibold">{user.username}</p>
                    <p className="text-xs text-ink-muted">{user.email}</p>
                  </TD>
                  <TD>
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${roleBadge.style}`}>
                      {roleBadge.label}
                    </span>
                  </TD>
                  <TD className="text-ink-muted">
                    {user.businessId ? `${user.businessId.name} (${user.businessId.municipality})` : '—'}
                  </TD>
                  <TD>
                    {user.role === 'tourist' ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-control bg-surface-muted px-2 py-0.5 text-xs font-semibold tabular-nums">
                          Nv. {user.level}
                        </span>
                        <XpBadge value={user.xp} />
                        <CoinBadge value={user.coins} />
                      </div>
                    ) : (
                      <span className="text-xs text-ink-muted">No aplica</span>
                    )}
                  </TD>
                  <TD className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <IconButton
                        label={`Editar ${user.username}`}
                        title="Editar usuario"
                        icon={<Pencil size={17} />}
                        onClick={() => openEditModal(user)}
                      />
                      <IconButton
                        label={`Eliminar ${user.username}`}
                        title="Eliminar usuario"
                        icon={<Trash2 size={17} />}
                        onClick={() => setUserToDelete(user)}
                        className="text-danger"
                      />
                    </div>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      )}

      {/* Modal Crear / Editar */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        dismissible={!saving}
        title={editingUser ? `Editar usuario: ${editingUser.username}` : 'Nuevo usuario'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" form="admin-user-form" loading={saving}>
              {editingUser ? 'Guardar cambios' : 'Crear usuario'}
            </Button>
          </>
        }
      >
        <form id="admin-user-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Nombre de usuario">
              <Input
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
          </div>

          {!editingUser && (
            <Field label="Contraseña inicial (mín. 6 caracteres)">
              <Input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </Field>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Rol">
              <Select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
              >
                <option value="tourist">Turista</option>
                <option value="business">Comercio</option>
                <option value="admin">Administrador</option>
              </Select>
            </Field>

            {form.role === 'business' && (
              <Field label="Comercio vinculado">
                <Select
                  value={form.businessId}
                  onChange={(e) => setForm({ ...form, businessId: e.target.value })}
                >
                  <option value="">Sin vincular</option>
                  {businesses.map((biz) => (
                    <option key={biz._id} value={biz._id}>
                      {biz.name} ({biz.municipality})
                    </option>
                  ))}
                </Select>
              </Field>
            )}
          </div>

          {form.role === 'tourist' && (
            <div className="grid grid-cols-3 gap-3">
              <Field label="Nivel">
                <Input
                  type="number"
                  min={1}
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: Number(e.target.value) })}
                />
              </Field>
              <Field label="XP">
                <Input
                  type="number"
                  min={0}
                  value={form.xp}
                  onChange={(e) => setForm({ ...form, xp: Number(e.target.value) })}
                />
              </Field>
              <Field label="Monedas">
                <Input
                  type="number"
                  min={0}
                  value={form.coins}
                  onChange={(e) => setForm({ ...form, coins: Number(e.target.value) })}
                />
              </Field>
            </div>
          )}
        </form>
      </Modal>

      {/* Modal Confirmación Borrado */}
      <Modal
        open={Boolean(userToDelete)}
        onClose={() => setUserToDelete(null)}
        dismissible={!deleting}
        size="sm"
        title="Eliminar usuario"
        description={
          userToDelete && (
            <>
              ¿Seguro que quieres eliminar la cuenta de{' '}
              <strong className="font-semibold text-ink">{userToDelete.username}</strong>? Esta acción no se puede
              deshacer.
            </>
          )
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setUserToDelete(null)} disabled={deleting}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={confirmDelete} loading={deleting}>
              Eliminar
            </Button>
          </>
        }
      />
    </div>
  );
};