import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { QrCode, PlusCircle, Ticket, CheckCircle2, PackageCheck, TrendingUp } from 'lucide-react';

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

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        // Obtenemos las recompensas para calcular métricas rápidas
        const rewardsRes = await axios.get('http://localhost:3000/api/admin/rewards', {
          headers: {
            'X-Test-Id': '65f1a2b3c4d5e6f7a8b9c0d1',
            'X-Test-Role': 'admin'
          }
        });

        const rewards = rewardsRes.data.data || [];
        const activeRewardsCount = rewards.filter((r: any) => r.isActive).length;

        setStats({
          totalRewards: rewards.length,
          totalRedeemedCoupons: 12, // Valor simulado o conectado a endpoint de métricas
          activeCoupons: activeRewardsCount
        });
      } catch (err) {
        console.error('Error al cargar datos del dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardStats();
  }, []);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Panel del Comercio</h1>
          <p className="text-sm text-gray-500">Gestiona tus promociones y valida las recompensas de los jugadores.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <Link
            to="/comercio/validar"
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-lg transition shadow-sm"
          >
            <QrCode className="w-5 h-5" /> Validar QR
          </Link>
          <Link
            to="/comercio/recompensas"
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white font-medium px-4 py-2.5 rounded-lg transition shadow-sm"
          >
            <PlusCircle className="w-5 h-5" /> Gestionar Ofertas
          </Link>
        </div>
      </div>

      {/* Tarjetas de Métricas (KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">Recompensas Activas</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{loading ? '...' : stats.activeCoupons}</h3>
          </div>
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
            <PackageCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">Cupones Canjeados</p>
            <h3 className="text-2xl font-bold text-green-600 mt-1">{loading ? '...' : stats.totalRedeemedCoupons}</h3>
          </div>
          <div className="w-12 h-12 bg-green-50 text-green-600 rounded-xl flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">Total Ofertas Creadas</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{loading ? '...' : stats.totalRewards}</h3>
          </div>
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
            <Ticket className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Accesos Rápidos y Resumen */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Banner de Acción Principal */}
        <div className="lg:col-span-2 bg-gradient-to-r from-blue-700 to-indigo-800 text-white rounded-xl p-6 shadow-md flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 bg-blue-500/30 text-blue-100 text-xs font-semibold px-3 py-1 rounded-full mb-3 border border-blue-400/30">
              <TrendingUp className="w-3.5 h-3.5" /> Atención al cliente
            </span>
            <h2 className="text-xl font-bold mb-2">¿Un cliente quiere canjear su cupón?</h2>
            <p className="text-blue-100 text-sm max-w-md">
              Escanea el código QR que se muestra en la aplicación móvil del jugador para validar la promoción en tiempo real.
            </p>
          </div>
          <div className="mt-6">
            <Link
              to="/comercio/validar"
              className="inline-flex items-center gap-2 bg-white text-blue-900 font-semibold px-5 py-2.5 rounded-lg hover:bg-blue-50 transition shadow"
            >
              <QrCode className="w-5 h-5 text-blue-700" /> Abrir Escáner de Cupones
            </Link>
          </div>
        </div>

        {/* Panel de Ayuda / Info */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-gray-900 mb-2">Estado del Comercio</h3>
            <p className="text-xs text-gray-500 mb-4">
              Asegúrate de mantener actualizado el stock de tus cupones para evitar que los jugadores intenten canjear promociones agotadas.
            </p>
          </div>
          <Link
            to="/comercio/recompensas"
            className="w-full text-center py-2 px-4 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
          >
            Ver catálogo completo
          </Link>
        </div>
      </div>
    </div>
  );
};