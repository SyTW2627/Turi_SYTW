import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Coins, Compass, Loader2, RefreshCw, Store, TicketCheck, Users } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { cardClass } from '../../components/ui/card';
import { cn } from '../../components/ui/cn';
import { Notice } from '../../components/ui/feedback';
import { PageHeader } from '../../components/ui/page';

interface DashboardStats {
  kpis: {
    totalUsers: number;
    totalTourists: number;
    totalBusinesses: number;
    totalMissions: number;
    totalPublications: number;
    totalRewards: number;
    activeCoupons: number;
    redeemedCoupons: number;
    totalCoinsInCirculation: number;
  };
  activityLast7Days: {
    date: string;
    label: string;
    publications: number;
    coupons: number;
    newUsers: number;
  }[];
  missionsByCategory: {
    category: string;
    missions: number;
    completions: number;
  }[];
  topMunicipalities: {
    municipality: string;
    missions: number;
  }[];
  usersByRank: {
    name: string;
    value: number;
  }[];
  topBusinesses: {
    _id: string;
    name: string;
    municipality: string;
    totalScannedCoupons: number;
  }[];
}

const RANK_COLORS = ['#34d399', '#38bdf8', '#fbbf24'];

export const AdminDashboardScreen = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axios.get<{ success: boolean; data: DashboardStats }>('/api/admin/dashboard/stats');
      setStats(res.data.data);
    } catch {
      setError('No se pudieron cargar las estadísticas globales.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStats();
  }, []);

  if (loading && !stats) {
    return (
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-16 text-ink-muted sm:px-6">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span>Cargando estadísticas...</span>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6">
        <Notice tone="error" role="alert">
          {error ?? 'Error inesperado al cargar el panel.'}
        </Notice>
        <Button variant="secondary" icon={<RefreshCw size={16} />} onClick={() => void loadStats()}>
          Reintentar
        </Button>
      </div>
    );
  }

  const { kpis, activityLast7Days, missionsByCategory, topMunicipalities, usersByRank, topBusinesses } = stats;

  // Escala para el gráfico de actividad de 7 días
  const maxActivity = Math.max(
    1,
    ...activityLast7Days.flatMap((d) => [d.publications, d.coupons, d.newUsers]),
  );
  const activeDay = hoveredDay !== null ? activityLast7Days[hoveredDay] : undefined;

  // Geometría del gráfico Donut de rangos
  const totalRanked = usersByRank.reduce((acc, item) => acc + item.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let donutOffset = 0;

  // Escalas para gráficos de barras
  const maxCategoryValue = Math.max(
    1,
    ...missionsByCategory.flatMap((c) => [c.missions, c.completions]),
  );
  const maxMunicipalityMissions = Math.max(1, ...topMunicipalities.map((m) => m.missions));

  const kpiCards = [
    {
      label: 'Usuarios registrados',
      value: kpis.totalUsers,
      sub: `${kpis.totalTourists} turistas activos`,
      icon: Users,
      to: '/admin/usuarios',
    },
    {
      label: 'Misiones y retos',
      value: kpis.totalMissions,
      sub: `${kpis.totalPublications} publicaciones en el muro`,
      icon: Compass,
      to: '/admin/missions',
    },
    {
      label: 'Comercios adheridos',
      value: kpis.totalBusinesses,
      sub: `${kpis.totalRewards} recompensas publicadas`,
      icon: Store,
      to: '/admin/empresas',
    },
    {
      label: 'Cupones canjeados',
      value: kpis.redeemedCoupons,
      sub: `${kpis.activeCoupons} activos · ${kpis.totalCoinsInCirculation} monedas`,
      icon: TicketCheck,
      to: '/admin/empresas',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Panel de Control"
          description="Resumen global de actividad, usuarios, misiones y comercios de Turi."
        />
        <Button
          variant="secondary"
          size="sm"
          icon={<RefreshCw size={15} className={cn(loading && 'animate-spin')} />}
          onClick={() => void loadStats()}
        >
          Actualizar
        </Button>
      </div>

      {/* Tarjetas KPI */}
      <section aria-label="Indicadores principales" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className={cn(cardClass(), 'flex flex-col justify-between gap-3 p-5 transition hover:border-primary')}
            >
              <div className="flex items-center justify-between text-ink-muted">
                <span className="text-sm font-medium">{card.label}</span>
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-3xl font-bold tabular-nums">{card.value}</p>
                <p className="mt-1 text-xs text-ink-muted">{card.sub}</p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Fila 1 de gráficos: Actividad 7 días (8 cols) + Donut Rangos (4 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className={cn(cardClass(), 'flex flex-col gap-4 p-5 lg:col-span-8')}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Actividad de los últimos 7 días</h2>
              <p className="text-xs text-ink-muted">
                {activeDay
                  ? `${activeDay.label}: ${activeDay.publications} publicaciones · ${activeDay.coupons} cupones · ${activeDay.newUsers} altas`
                  : 'Pasa el cursor sobre un día para ver el detalle exacto'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Publicaciones
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                Cupones
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                Nuevos usuarios
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 560 210" className="h-52 w-full min-w-[420px]" role="img" aria-label="Gráfico de actividad de los últimos 7 días">
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 175 - ratio * 150;
                const val = Math.round(maxActivity * ratio);
                return (
                  <g key={ratio}>
                    <line x1="36" y1={y} x2="548" y2={y} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />
                    <text x="28" y={y + 4} textAnchor="end" className="fill-ink-muted text-[10px]">
                      {val}
                    </text>
                  </g>
                );
              })}

              {activityLast7Days.map((day, i) => {
                const groupX = 48 + i * 72;
                const barW = 14;
                const hPub = (day.publications / maxActivity) * 150;
                const hCoup = (day.coupons / maxActivity) * 150;
                const hUsr = (day.newUsers / maxActivity) * 150;
                const isHovered = hoveredDay === i;

                return (
                  <g
                    key={day.date}
                    onMouseEnter={() => setHoveredDay(i)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={groupX - 6}
                      y={16}
                      width={62}
                      height={164}
                      rx={6}
                      fill="currentColor"
                      fillOpacity={isHovered ? 0.06 : 0}
                    />
                    <rect x={groupX} y={175 - hPub} width={barW} height={Math.max(hPub, day.publications > 0 ? 3 : 0)} rx={3} fill="#34d399" />
                    <rect x={groupX + 18} y={175 - hCoup} width={barW} height={Math.max(hCoup, day.coupons > 0 ? 3 : 0)} rx={3} fill="#fbbf24" />
                    <rect x={groupX + 36} y={175 - hUsr} width={barW} height={Math.max(hUsr, day.newUsers > 0 ? 3 : 0)} rx={3} fill="#38bdf8" />
                    <text x={groupX + 25} y={196} textAnchor="middle" className="fill-ink-muted text-[11px]">
                      {day.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Donut: Turistas por rango */}
        <section className={cn(cardClass(), 'flex flex-col justify-between gap-4 p-5 lg:col-span-4')}>
          <div>
            <h2 className="text-base font-bold">Turistas por rango</h2>
            <p className="text-xs text-ink-muted">Distribución por nivel alcanzado</p>
          </div>

          <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col">
            <div className="relative h-40 w-40 shrink-0">
              <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" role="img" aria-label="Distribución de turistas por rango">
                <circle cx="70" cy="70" r={radius} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="18" />
                {totalRanked > 0 &&
                  usersByRank.map((entry, idx) => {
                    const length = (entry.value / totalRanked) * circumference;
                    const offset = donutOffset;
                    donutOffset += length;
                    if (entry.value === 0) return null;
                    return (
                      <circle
                        key={entry.name}
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke={RANK_COLORS[idx % RANK_COLORS.length]}
                        strokeWidth="18"
                        strokeDasharray={`${length} ${circumference}`}
                        strokeDashoffset={-offset}
                      />
                    );
                  })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold tabular-nums">{totalRanked}</span>
                <span className="text-[11px] text-ink-muted">turistas</span>
              </div>
            </div>

            <ul className="w-full space-y-2 text-sm">
              {usersByRank.map((entry, idx) => {
                const pct = totalRanked > 0 ? Math.round((entry.value / totalRanked) * 100) : 0;
                return (
                  <li key={entry.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-ink-muted">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: RANK_COLORS[idx % RANK_COLORS.length] }}
                      />
                      {entry.name}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {entry.value} <span className="text-xs font-normal text-ink-muted">({pct}%)</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </div>

      {/* Fila 2: Misiones por categoría + Top Municipios y Comercios */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className={cn(cardClass(), 'space-y-4 p-5 lg:col-span-6')}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Misiones por categoría</h2>
              <p className="text-xs text-ink-muted">Creadas frente a completadas en el muro</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                Misiones
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />
                Completadas
              </span>
            </div>
          </div>

          {missionsByCategory.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">Aún no hay misiones registradas.</p>
          ) : (
            <div className="space-y-4">
              {missionsByCategory.map((item) => (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{item.category}</span>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {item.missions} misiones · {item.completions} completadas
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className="h-full rounded-full bg-emerald-400"
                        style={{ width: `${(item.missions / maxCategoryValue) * 100}%` }}
                      />
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className="h-full rounded-full bg-sky-400"
                        style={{ width: `${(item.completions / maxCategoryValue) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={cn(cardClass(), 'grid grid-cols-1 gap-6 p-5 sm:grid-cols-2 lg:col-span-6')}>
          {/* Top Municipios */}
          <div className="space-y-3">
            <div>
              <h2 className="text-base font-bold">Top municipios</h2>
              <p className="text-xs text-ink-muted">Con más misiones activas</p>
            </div>
            {topMunicipalities.length === 0 ? (
              <p className="text-sm text-ink-muted">Sin datos todavía.</p>
            ) : (
              <ul className="space-y-3">
                {topMunicipalities.map((m) => (
                  <li key={m.municipality} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="truncate">{m.municipality}</span>
                      <span className="font-semibold tabular-nums">{m.missions}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${(m.missions / maxMunicipalityMissions) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Top Comercios */}
          <div className="space-y-3">
            <div>
              <h2 className="text-base font-bold">Comercios más activos</h2>
              <p className="text-xs text-ink-muted">Cupones validados</p>
            </div>
            {topBusinesses.length === 0 ? (
              <p className="text-sm text-ink-muted">Sin comercios registrados.</p>
            ) : (
              <ul className="divide-y divide-line">
                {topBusinesses.map((biz) => (
                  <li key={biz._id} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{biz.name}</p>
                      <p className="truncate text-xs text-ink-muted">{biz.municipality}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                      <Coins size={12} className="text-amber-400" />
                      {biz.totalScannedCoupons}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};