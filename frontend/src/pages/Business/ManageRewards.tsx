import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Gift, Package, Plus } from 'lucide-react';
import { cn } from '../../components/ui/cn';
import { Button } from '../../components/ui/button';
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

export const ManageRewards: React.FC = () => {
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', costInCoins: 50, stock: 10 });
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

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

  const openModal = () => {
    setSaveFailed(false);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setSaveFailed(false);
      await axios.post('/api/admin/rewards', formData);
      setShowModal(false);
      setFormData({ title: '', description: '', costInCoins: 50, stock: 10 });
      toast.success('Recompensa creada.');
      fetchRewards();
    } catch (err) {
      console.error('Error al crear oferta:', err);
      setSaveFailed(true);
    } finally {
      setSaving(false);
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
            <Button icon={<Plus size={18} />} onClick={openModal}>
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
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 text-sm">
              <span className="flex items-center gap-1.5 text-ink-muted">
                <Package size={16} /> Stock: <strong className="tabular-nums text-ink">{r.stock}</strong>
              </span>
              <Badge tone={r.isActive ? 'primary' : 'neutral'}>{r.isActive ? 'Activo' : 'Inactivo'}</Badge>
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
          <Button icon={<Plus size={18} />} onClick={openModal}>
            Nueva Recompensa
          </Button>
        }
      />

      <div className="mt-6">{renderContent()}</div>

      {/* Modal de Creación: las acciones van dentro del <form> */}
      <Modal open={showModal} onClose={() => setShowModal(false)} dismissible={!saving} title="Crear Nueva Recompensa">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
          {saveFailed && (
            <Notice tone="error" role="alert">
              No se ha podido crear la recompensa. Revisa los datos y vuelve a intentarlo.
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
                min="1"
                inputMode="numeric"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
              />
            </Field>
          </div>
          <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setShowModal(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              Guardar
            </Button>
          </div>
        </form>
      </Modal>
    </PageContainer>
  );
};
