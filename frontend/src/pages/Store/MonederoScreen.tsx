import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, ChevronRight, MapPin, QrCode, Ticket } from 'lucide-react';
import axios from 'axios';
import { cn } from '../../components/ui/cn';
import { IconButton, buttonClass } from '../../components/ui/button';
import { cardClass } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { EmptyState, ErrorState, Notice, Skeleton } from '../../components/ui/feedback';
import { Modal } from '../../components/ui/modal';
import { PageContainer, PageHeader } from '../../components/ui/page';

// Interfaz que refleja el doble .populate() de Mongoose
interface ICoupon {
  _id: string;
  qrCode: string;
  status: 'Activo' | 'Reclamado' | 'Caducado';
  acquiredAt: string;
  redeemedAt?: string;
  rewardId: {
    _id: string;
    title: string;
    description: string;
    businessId: {
      _id: string;
      name: string;
      municipality: string;
    };
  };
}

/** Color de cada estado del cupón: solo los activos se pueden usar. */
const STATUS_TONE = { Activo: 'primary', Reclamado: 'neutral', Caducado: 'warning' } as const;

const STATUS_NOTICE: Record<ICoupon['status'], { tone: 'success' | 'info' | 'warning'; text: string }> = {
  Activo: { tone: 'success', text: 'Cupón activo: muéstralo al encargado del comercio.' },
  Reclamado: { tone: 'info', text: 'Este cupón ya se ha usado.' },
  Caducado: { tone: 'warning', text: 'Este cupón ha caducado y ya no se puede usar.' },
};

export const MonederoScreen = () => {
  const navigate = useNavigate();

  const [coupons, setCoupons] = useState<ICoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  // Reintento manual desde el estado de error
  const [attempt, setAttempt] = useState(0);
  const [selectedCoupon, setSelectedCoupon] = useState<ICoupon | null>(null);

  useEffect(() => {
    const fetchCoupons = async () => {
    try {
      setLoading(true);
      setLoadFailed(false);
      const response = await axios.get('/api/store/my-coupons', {
        withCredentials: true,
      });
      // Si tu backend devuelve { success: true, data: [...] } usa response.data.data
      setCoupons(response.data.data || response.data);
    } catch (error) {
      console.error('Error al cargar cupones', error);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  fetchCoupons();
}, [attempt]);

  const renderContent = () => {
    if (loading) {
      return (
        <div role="status">
          <span className="sr-only">Cargando tu monedero...</span>
          <ul aria-hidden="true" className="grid grid-cols-1 gap-3">
            {[0, 1, 2].map((n) => (
              <li key={n} className={cn(cardClass(), 'flex items-center gap-4 p-4')}>
                <Skeleton className="size-12" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      );
    }

    if (loadFailed) {
      return (
        <ErrorState
          title="No se ha podido cargar tu monedero"
          description="Comprueba tu conexión y vuelve a intentarlo."
          onRetry={() => setAttempt((n) => n + 1)}
        />
      );
    }

    if (coupons.length === 0) {
      return (
        <EmptyState
          icon={<Ticket />}
          title="Monedero Vacío"
          description="Aún no has canjeado ninguna recompensa. ¡Pásate por la Tienda!"
          action={
            <Link to="/tienda" className={buttonClass({ variant: 'secondary' })}>
              Ir a la Tienda
            </Link>
          }
        />
      );
    }

    return (
      <ul className="grid grid-cols-1 gap-3">
        {coupons.map((coupon) => (
          <li key={coupon._id}>
            <button
              type="button"
              onClick={() => setSelectedCoupon(coupon)}
              className={cn(cardClass({ interactive: true }), 'flex w-full items-center gap-4 p-4 text-left')}
            >
              <span
                className={cn(
                  'flex size-12 shrink-0 items-center justify-center rounded-control',
                  coupon.status === 'Activo' ? 'bg-primary-soft text-primary-soft-ink' : 'bg-surface-muted text-ink-muted',
                )}
              >
                <QrCode size={24} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{coupon.rewardId.title}</span>
                {/* LEYENDO DATOS ANIDADOS REALES */}
                <span className="mt-0.5 flex items-center gap-1 text-sm text-ink-muted">
                  <MapPin size={14} className="shrink-0" />
                  <span className="truncate">
                    {coupon.rewardId.businessId.name} ({coupon.rewardId.businessId.municipality})
                  </span>
                </span>
                <span className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge tone={STATUS_TONE[coupon.status] ?? 'neutral'}>{coupon.status}</Badge>
                  <span className="flex items-center gap-1 text-xs text-ink-muted">
                    <Calendar size={12} />
                    {new Date(coupon.acquiredAt).toLocaleDateString('es-ES')}
                  </span>
                </span>
              </span>

              <ChevronRight size={20} className="shrink-0 text-ink-muted" />
            </button>
          </li>
        ))}
      </ul>
    );
  };

  const statusNotice = selectedCoupon ? STATUS_NOTICE[selectedCoupon.status] : null;

  return (
    <PageContainer>
      {/* Cabecera con botón Atrás */}
      <PageHeader
        leading={<IconButton label="Volver" icon={<ArrowLeft size={22} />} onClick={() => navigate(-1)} />}
        title="Mi Monedero"
        description="Tus descuentos y recompensas activas"
      />

      <div className="mt-6">{renderContent()}</div>

      {/* Modal del Código QR */}
      <Modal
        open={Boolean(selectedCoupon)}
        onClose={() => setSelectedCoupon(null)}
        size="sm"
        title={selectedCoupon?.status === 'Activo' ? 'Tu recompensa está lista' : 'Detalle del cupón'}
      >
        {selectedCoupon && (
          <div className="flex flex-col items-center gap-4 text-center">
            {statusNotice && (
              <Notice tone={statusNotice.tone} className="w-full text-left">
                {statusNotice.text}
              </Notice>
            )}

            <div
              className={cn(
                'flex w-full flex-col items-center rounded-card border-2 border-dashed p-5',
                selectedCoupon.status === 'Activo' ? 'border-primary' : 'border-line-strong',
              )}
            >
              {/* El QR va siempre sobre blanco para que lo lea cualquier escáner, también en modo oscuro */}
              <div className={cn('size-48 rounded-control bg-white p-2', selectedCoupon.status !== 'Activo' && 'opacity-40')}>
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${selectedCoupon.qrCode}`}
                  alt={`Código QR del cupón ${selectedCoupon.qrCode}`}
                  className="size-full object-contain"
                />
              </div>

              <h3 className="mt-4 font-bold leading-snug">{selectedCoupon.rewardId.title}</h3>
              <p className="text-sm text-ink-muted">{selectedCoupon.rewardId.businessId.name}</p>

              <p className="mt-4 w-full rounded-control bg-surface-muted px-4 py-2.5 font-mono text-sm font-bold tracking-wider break-all">
                {selectedCoupon.qrCode}
              </p>
            </div>

            {selectedCoupon.rewardId.description && (
              <p className="text-sm text-ink-muted">{selectedCoupon.rewardId.description}</p>
            )}
          </div>
        )}
      </Modal>
    </PageContainer>
  );
};
