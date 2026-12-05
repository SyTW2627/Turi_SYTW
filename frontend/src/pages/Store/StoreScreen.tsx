import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { updateCoins } from '../../store/slices/authSlice.js';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../../store';
import { ChevronRight, MapPin, ShoppingBag, Ticket } from 'lucide-react';
import axios from 'axios';
import { cn } from '../../components/ui/cn';
import { Button } from '../../components/ui/button';
import { cardClass } from '../../components/ui/card';
import { CoinBadge, CoinIcon } from '../../components/ui/badge';
import { CategoryLabel } from '../../components/ui/category';
import { EmptyState, ErrorState, Notice, Skeleton } from '../../components/ui/feedback';
import { Modal } from '../../components/ui/modal';
import { PageContainer, PageHeader } from '../../components/ui/page';
import { toast } from '../../components/ui/toast';

interface IReward {
  _id: string;
  title: string;
  description: string;
  costInCoins: number;
  stock: number;
  isActive: boolean;
  businessId: {
    _id: string;
    name: string;
    municipality: string;
  };
  category: 'Gastronomía' | 'Ocio' | 'Merchandising';
}

/** Esqueleto con la forma de una oferta. */
const RewardSkeleton = () => (
  <li className={cn(cardClass(), 'space-y-3 p-4')}>
    <Skeleton className="h-3 w-20" />
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-3 w-1/2" />
    <Skeleton className="h-11 w-full" />
  </li>
);

export const TiendaScreen = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // 1. Fuente única de verdad: Redux
  const userCoins = useSelector((state: RootState) => state.auth.coins ?? 0);

  const [rewards, setRewards] = useState<IReward[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  // Reintento manual desde el estado de error
  const [attempt, setAttempt] = useState(0);

  const [selectedReward, setSelectedReward] = useState<IReward | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setLoadFailed(false);
        const token = localStorage.getItem('token');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        // Cargar catálogo de ofertas
        const response = await axios.post('/api/store/rewards', {}, { headers });
        setRewards(response.data.data);

        // Actualizar las monedas globales en Redux con los datos más recientes del perfil
        const profileRes = await axios.get('/api/users/me');
        dispatch(updateCoins(profileRes.data.coins));
      } catch (error) {
        console.error('Error al obtener recompensas o perfil:', error);
        setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [dispatch, attempt]);

  const closeModal = () => {
    setSelectedReward(null);
    setErrorMsg(null);
  };

  const handlePurchase = async () => {
    if (!selectedReward) return;
    setIsPurchasing(true);
    setErrorMsg(null);

    try {
      const token = localStorage.getItem('token');

      const response = await axios.post(
        '/api/store/redeem',
        { rewardId: selectedReward._id },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        }
      );

      const newBalance = response.data.data.newBalance;

      // 2. Actualizamos Redux al hacer la compra
      dispatch(updateCoins(newBalance));

      setRewards(prevRewards =>
        prevRewards.map(r => r._id === selectedReward._id ? { ...r, stock: r.stock - 1 } : r)
        .filter(r => r.stock > 0)
      );

      setSelectedReward(null);
      toast.success('Revisa tu Monedero para ver el cupón.', { title: '¡Compra exitosa!' });

    } catch (error: any) {
      setErrorMsg(error.response?.data?.message || 'Error al procesar la compra');
    } finally {
      setIsPurchasing(false);
    }
  };

  const renderCatalog = () => {
    if (loading) {
      return (
        <div role="status">
          <span className="sr-only">Cargando recompensas...</span>
          <ul aria-hidden="true" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((n) => (
              <RewardSkeleton key={n} />
            ))}
          </ul>
        </div>
      );
    }

    if (loadFailed) {
      return (
        <ErrorState
          title="No se han podido cargar las ofertas"
          description="Comprueba tu conexión y vuelve a intentarlo."
          onRetry={() => setAttempt((n) => n + 1)}
        />
      );
    }

    if (rewards.length === 0) {
      return (
        <EmptyState
          icon={<ShoppingBag />}
          title="No hay ofertas disponibles en este momento"
          description="Sigue completando misiones para ganar monedas y vuelve más tarde."
          headingLevel={3}
        />
      );
    }

    return (
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rewards.map((reward) => {
          const missing = reward.costInCoins - userCoins;
          return (
            <li key={reward._id} className={cn(cardClass(), 'flex flex-col p-4')}>
              <CategoryLabel category={reward.category} />
              <h3 className="font-bold leading-snug">{reward.title}</h3>
              <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-muted">
                <MapPin size={14} className="shrink-0" />
                <span className="truncate">
                  {reward.businessId?.name || 'Comercio'}, {reward.businessId?.municipality || 'Tenerife'}
                </span>
              </p>
              {reward.description && <p className="mt-2 line-clamp-2 text-sm">{reward.description}</p>}

              <div className="mt-auto pt-4">
                {missing > 0 && (
                  <p className="mb-2 text-sm text-ink-muted">
                    Te faltan <span className="font-semibold tabular-nums text-ink">{missing}</span> monedas
                  </p>
                )}
                <Button
                  fullWidth
                  variant={missing > 0 ? 'secondary' : 'primary'}
                  icon={<CoinIcon size={16} />}
                  onClick={() => setSelectedReward(reward)}
                >
                  Canjear por {reward.costInCoins}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    );
  };

  const remaining = selectedReward ? userCoins - selectedReward.costInCoins : 0;

  return (
    <PageContainer width="lg">
      <PageHeader title="Tienda" description="Apoya el comercio local de Tenerife canjeando tus monedas en PYMEs adheridas." />

      <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-[3fr_2fr]">
        {/* Tarjeta de saldo */}
        <section aria-labelledby="saldo" className="rounded-card bg-primary p-5 text-on-primary sm:p-6">
          <h2 id="saldo" className="text-sm font-semibold opacity-90">
            Saldo disponible
          </h2>
          <p className="mt-1 flex items-center gap-3">
            <CoinIcon size={32} />
            <span className="text-4xl font-extrabold tabular-nums font-stretch-expanded">{userCoins}</span>
            <span className="self-end pb-1 text-sm font-semibold">monedas</span>
          </p>
        </section>

        {/* Botón para ir a Mis Cupones */}
        <button
          type="button"
          onClick={() => navigate('/monedero')}
          className={cn(cardClass({ interactive: true }), 'flex items-center gap-4 p-4 text-left')}
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-pill bg-info-soft text-info-soft-ink">
            <Ticket size={24} />
          </span>
          <span className="min-w-0 flex-1">
            <h3 className="font-bold">Mis Cupones</h3>
            <span className="text-sm text-ink-muted">Ver recompensas activas</span>
          </span>
          <ChevronRight size={20} className="shrink-0 text-ink-muted" />
        </button>
      </div>

      <h2 className="mt-8 mb-4 text-xl font-bold">Descuentos en Comercios Locales</h2>
      {renderCatalog()}

      {/* Modal de Confirmación */}
      <Modal
        open={Boolean(selectedReward)}
        onClose={closeModal}
        dismissible={!isPurchasing}
        size="sm"
        title={selectedReward?.title}
        description="¿Estás seguro de que quieres canjear este descuento?"
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={isPurchasing}>
              Cancelar
            </Button>
            <Button loading={isPurchasing} onClick={handlePurchase}>
              {isPurchasing ? 'Procesando...' : 'Confirmar canje'}
            </Button>
          </>
        }
      >
        {selectedReward && (
          <div className="grid grid-cols-1 gap-4">
            <p className="flex items-center gap-1 text-sm text-ink-muted">
              <MapPin size={14} className="shrink-0" />
              {selectedReward.businessId?.name || 'Comercio'}, {selectedReward.businessId?.municipality || 'Tenerife'}
            </p>

            <dl className="grid grid-cols-1 gap-2 rounded-control bg-surface-muted p-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-ink-muted">Coste</dt>
                <dd>
                  <CoinBadge value={selectedReward.costInCoins} signed={false} />
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-muted">Saldo tras el canje</dt>
                <dd className={cn('font-semibold tabular-nums', remaining < 0 && 'text-danger')}>{remaining} monedas</dd>
              </div>
            </dl>

            {remaining < 0 && !errorMsg && (
              <Notice tone="warning">Tu saldo no cubre este canje: te faltan {-remaining} monedas.</Notice>
            )}

            {errorMsg && (
              <Notice tone="error" role="alert">
                {errorMsg}
              </Notice>
            )}
          </div>
        )}
      </Modal>
    </PageContainer>
  );
};
