import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { CircleCheck, PackageCheck, Plus, QrCode, Ticket } from 'lucide-react';
import { cn } from '../../components/ui/cn';
import { Button, buttonClass } from '../../components/ui/button';
import { cardClass } from '../../components/ui/card';
import { Notice, Skeleton } from '../../components/ui/feedback';
import { PageContainer, PageHeader } from '../../components/ui/page';

interface Stats {
  totalRewards: number;
  totalRedeemedCoupons: number;
  activeCoupons: number;
}

export const BusinessDashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats>({
    totalRewards: 0,
    totalRedeemedCoupons: 0,
    activeCoupons: 0
  });
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  // Reintento manual desde el aviso de error
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        setLoading(true);
        setLoadFailed(false);
        // Obtenemos las recompensas para calcular métricas rápidas
        const rewardsRes = await axios.get('/api/admin/rewards');

        const rewards = rewardsRes.data.data || [];
        const activeRewardsCount = rewards.filter((r: any) => r.isActive).length;

        setStats({
          totalRewards: rewards.length,
          totalRedeemedCoupons: 12, // Valor simulado o conectado a endpoint de métricas
          activeCoupons: activeRewardsCount
        });
      } catch (err) {
        console.error('Error al cargar datos del dashboard:', err);
        setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardStats();
  }, [attempt]);

  const kpis = [
    { label: 'Recompensas Activas', value: stats.activeCoupons, icon: PackageCheck, tone: 'bg-info-soft text-info-soft-ink' },
    { label: 'Cupones Canjeados', value: stats.totalRedeemedCoupons, icon: CircleCheck, tone: 'bg-primary-soft text-primary-soft-ink' },
    { label: 'Total Ofertas Creadas', value: stats.totalRewards, icon: Ticket, tone: 'bg-coin-soft text-coin-soft-ink' },
  ];

  return (
    <PageContainer width="xl" className="grid grid-cols-1 gap-6">
      {/* Encabezado */}
      <PageHeader
        title="Panel del Comercio"
        description="Gestiona tus promociones y valida las recompensas de los jugadores."
        actions={
          <>
            <Link to="/comercio/validar" className={buttonClass()}>
              <QrCode size={18} aria-hidden="true" /> Validar QR
            </Link>
            <Link to="/comercio/recompensas" className={buttonClass({ variant: 'secondary' })}>
              <Plus size={18} aria-hidden="true" /> Gestionar Ofertas
            </Link>
          </>
        }
      />

      {loadFailed && (
        <Notice tone="error" role="alert">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>No se han podido cargar las métricas del comercio.</span>
            <Button size="sm" variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
              Reintentar
            </Button>
          </div>
        </Notice>
      )}

      {/* Tarjetas de Métricas (KPIs) */}
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {kpis.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className={cn(cardClass(), 'flex items-center justify-between gap-3 p-5')}>
            <div>
              <dt className="text-sm text-ink-muted">{label}</dt>
              <dd className="mt-1 text-3xl font-extrabold tabular-nums font-stretch-expanded">
                {loading ? <Skeleton className="h-8 w-12" /> : loadFailed ? '–' : value}
              </dd>
            </div>
            <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-control', tone)}>
              <Icon size={24} />
            </span>
          </div>
        ))}
      </dl>

      {/* Accesos Rápidos y Resumen */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Banner de Acción Principal */}
        <section className="flex flex-col justify-between gap-6 rounded-card bg-primary p-6 text-on-primary lg:col-span-2">
          <div>
            <h2 className="text-xl font-bold">¿Un cliente quiere canjear su cupón?</h2>
            <p className="mt-2 max-w-md text-sm opacity-90">
              Escanea el código QR que se muestra en la aplicación móvil del jugador para validar la promoción en tiempo real.
            </p>
          </div>
          <Link
            to="/comercio/validar"
            className="inline-flex h-11 items-center gap-2 self-start rounded-control bg-surface px-4 font-semibold text-ink transition-colors hover:bg-surface-muted"
          >
            <QrCode size={18} aria-hidden="true" /> Abrir Escáner de Cupones
          </Link>
        </section>

        {/* Panel de Ayuda / Info */}
        <section className={cn(cardClass(), 'flex flex-col justify-between gap-4 p-5')}>
          <div>
            <h2 className="font-bold">Estado del Comercio</h2>
            <p className="mt-2 text-sm text-ink-muted">
              Asegúrate de mantener actualizado el stock de tus cupones para evitar que los jugadores intenten canjear promociones agotadas.
            </p>
          </div>
          <Link to="/comercio/recompensas" className={buttonClass({ variant: 'secondary', fullWidth: true })}>
            Ver catálogo completo
          </Link>
        </section>
      </div>
    </PageContainer>
  );
};
