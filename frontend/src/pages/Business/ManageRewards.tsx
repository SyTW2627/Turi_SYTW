import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Gift, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { cn } from '../../components/ui/cn';
import { Button, IconButton } from '../../components/ui/button';
import { Field, Input, Textarea } from '../../components/ui/field';
import { cardClass } from '../../components/ui/card';
import { Badge, CoinBadge } from '../../components/ui/badge';
import { EmptyState, ErrorState, Notice, Skeleton } from '../../components/ui/feedback';
import { Modal } from '../../components/ui/modal';
import { PageContainer, PageHeader } from '../../components/ui/page';
import { toast } from '../../components/ui/toast';

interface Reward {
  _id: string;
  title: string;
  description: string;
  costInCoins: number;
  stock: number;
  isActive: boolean;
}

const INITIAL_FORM = {
  title: '',
  description: '',
  costInCoins: 50,
  stock: 10,
  isActive: true,
};

export const ManageRewards: React.FC = () => {
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingReward, setEditingReward] = useState<Reward | null>(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const [rewardToDelete, setRewardToDelete] = useState<Reward | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchRewards = async () => {
    try {
      setLoadFailed(false);
      const res = await axios.get('/api/admin/rewards');
      setRewards(res.data.data);
    } catch (err) {
      console.error('Error al cargar ofertas:', err);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRewards();
  }, []);

  const openCreateModal = () => {
    setEditingReward(null);
    setFormData(INITIAL_FORM);
    setSaveFailed(false);
    setShowModal(true);
  };

  const openEditModal = (reward: Reward) => {
    setEditingReward(reward);
    setFormData({
      title: reward.title,
      description: reward.description || '',
      costInCoins: reward.costInCoins,
      stock: reward.stock,
      isActive: reward.isActive,
    });
    setSaveFailed(false);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setSaveFailed(false);

      if (editingReward) {
        await axios.put(`/api/admin/rewards/${editingReward._id}`, formData);
        toast.success('Recompensa actualizada.');
      } else {
        await axios.post('/api/admin/rewards', formData);
        toast.success('Recompensa creada.');
      }

      setShowModal(false);
      setEditingReward(null);
      setFormData(INITIAL_FORM);
      fetchRewards();
    } catch (err) {
      console.error('Error al guardar oferta:', err);
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!rewardToDelete) return;
    try {
      setDeleting(true);
      await axios.delete(`/api/admin/rewards/${rewardToDelete._id}`);
      toast.success('Recompensa eliminada.');
      setRewardToDelete(null);
      fetchRewards();
    } catch (err) {
      console.error('Error al eliminar oferta:', err);
      toast.error('No se pudo eliminar la recompensa.');
    } finally {
      setDeleting(false);
    }
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div role="status">
          <span className="sr-only">Cargando tus ofertas...</span>
          <ul aria-hidden="true" className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((n) => (
              <li key={n} className={cn(cardClass(), 'space-y-3 p-4')}>
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-1/2" />
              </li>
            ))}
          </ul>
        </div>
      );
    }

    if (loadFailed) {
      return (
        <ErrorState
          title="No se han podido cargar tus ofertas"
          description="Comprueba tu conexión y vuelve a intentarlo."
          onRetry={() => {
            setLoading(true);
            fetchRewards();
          }}
        />
      );
    }

    if (rewards.length === 0) {
      return (
        <EmptyState
          icon={<Gift />}
          title="Todavía no has creado ninguna oferta"
          description="Crea una recompensa para que los jugadores puedan canjearla con sus monedas."
          action={
            <Button icon={<Plus size={18} />} onClick={openCreateModal}>
              Crear la primera oferta
            </Button>
          }
        />
      );
    }

    return (
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rewards.map((r) => (
          <li key={r._id} className={cn(cardClass(), 'flex flex-col p-4')}>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold leading-snug">{r.title}</h3>
              <CoinBadge value={r.costInCoins} signed={false} className="shrink-0" />
            </div>
            {r.description && <p className="mt-1 text-sm text-ink-muted">{r.description}</p>}
            <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 text-sm">
              <span className="flex items-center gap-1.5 text-ink-muted">
                <Package size={16} /> Stock: <strong className="tabular-nums text-ink">{r.stock}</strong>
              </span>
              <div className="flex items-center gap-1.5">
                <Badge tone={r.isActive ? 'primary' : 'neutral'}>{r.isActive ? 'Activo' : 'Inactivo'}</Badge>
                <IconButton
                  label={`Editar ${r.title}`}
                  size="sm"
                  icon={<Pencil size={15} />}
                  onClick={() => openEditModal(r)}
                />
                <IconButton
                  label={`Eliminar ${r.title}`}
                  size="sm"
                  icon={<Trash2 size={15} />}
                  onClick={() => setRewardToDelete(r)}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <PageContainer width="lg">
      <PageHeader
        title="Mis Recompensas y Ofertas"
        description="Las ofertas que los jugadores pueden canjear en tu comercio."
        actions={
          <Button icon={<Plus size={18} />} onClick={openCreateModal}>
            Nueva Recompensa
          </Button>
        }
      />

      <div className="mt-6">{renderContent()}</div>

      {/* Modal de Creación / Edición */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        dismissible={!saving}
        title={editingReward ? 'Editar Recompensa' : 'Crear Nueva Recompensa'}
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
          {saveFailed && (
            <Notice tone="error" role="alert">
              No se ha podido {editingReward ? 'actualizar' : 'crear'} la recompensa. Revisa los datos y vuelve a intentarlo.
            </Notice>
          )}
          <Field label="Título">
            <Input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Ej: Café gratis con tu desayuno"
            />
          </Field>
          <Field label="Descripción" optional>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Coste (Monedas)">
              <Input
                type="number"
                min="1"
                inputMode="numeric"
                value={formData.costInCoins}
                onChange={(e) => setFormData({ ...formData, costInCoins: Number(e.target.value) })}
              />
            </Field>
            <Field label="Stock Disponible">
              <Input
                type="number"
                min="0"
                inputMode="numeric"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
              />
            </Field>
          </div>
          {editingReward && (
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="size-4 accent-primary"
              />
              Oferta activa (visible en la tienda)
            </label>
          )}
          <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setShowModal(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editingReward ? 'Guardar cambios' : 'Guardar'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal de Confirmación de Eliminación */}
      <Modal
        open={Boolean(rewardToDelete)}
        onClose={() => setRewardToDelete(null)}
        dismissible={!deleting}
        size="sm"
        title="Eliminar recompensa"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRewardToDelete(null)} disabled={deleting}>
              Cancelar
            </Button>
            <Button
              onClick={handleDelete}
              loading={deleting}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Eliminar
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          ¿Seguro que quieres eliminar <strong className="text-ink">{rewardToDelete?.title}</strong>? Esta acción no se puede deshacer.
        </p>
      </Modal>
    </PageContainer>
  );
};