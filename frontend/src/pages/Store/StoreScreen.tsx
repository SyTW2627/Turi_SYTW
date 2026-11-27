import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { updateCoins } from '../../store/slices/authSlice.js';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../../store';
import { ShoppingBag, X, AlertCircle, Ticket, ChevronRight } from 'lucide-react';
import axios from 'axios';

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

export const TiendaScreen = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  // 1. Fuente única de verdad: Redux
  const userCoins = useSelector((state: RootState) => state.auth.coins ?? 0);
  
  const [rewards, setRewards] = useState<IReward[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedReward, setSelectedReward] = useState<IReward | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        // Cargar catálogo de ofertas
        const response = await axios.post('/api/store/rewards', {}, { headers });
        setRewards(response.data.data);

        // Actualizar las monedas globales en Redux con los datos más recientes del perfil
        if (token) {
          const profileRes = await axios.get('/api/users/profile', { headers });
          if (profileRes.data?.coins !== undefined) {
            dispatch(updateCoins(profileRes.data.coins));
          }
        }
      } catch (error) {
        console.error('Error al obtener recompensas o perfil:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [dispatch]);

  const getCategoryTheme = (category: string) => {
    switch (category) {
      case 'Gastronomía':
        return { tag: 'bg-orange-100/80 text-[#b37700]', button: 'bg-[#009b73]' };
      case 'Ocio':
        return { tag: 'bg-blue-100/80 text-[#0066cc]', button: 'bg-[#1a1f36]' };
      default:
        return { tag: 'bg-purple-100/80 text-purple-600', button: 'bg-slate-800' };
    }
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
      alert('¡Compra exitosa! Revisa tu Monedero para ver el cupón.');

    } catch (error: any) {
      setErrorMsg(error.response?.data?.message || 'Error al procesar la compra');
    } finally {
      setIsPurchasing(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-[#f8f9fa] flex justify-center items-center text-slate-500 font-medium">Cargando recompensas...</div>;
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 font-sans pb-24 p-5">
      
      {/* Tarjeta de Saldo Superior */}
      <div className="bg-gradient-to-br from-[#12a16d] to-[#0a5240] rounded-[28px] p-6 text-white shadow-lg mb-6 mt-2 relative">
        <p className="text-[10px] font-bold tracking-wider text-white/80 mb-1">
          SALDO DISPONIBLE
        </p>
        <div className="flex items-baseline gap-2 mb-8">
          <span className="text-5xl font-extrabold tracking-tight">{userCoins}</span>
          <span className="text-sm font-bold text-[#ffc107]">Monedas (🪙)</span>
        </div>
        <p className="text-[11px] font-medium text-white/90 leading-tight w-[85%]">
          Apoya el comercio local de Tenerife canjeando tus puntos en PYMEs adheridas.
        </p>
      </div>

      {/* Botón para ir a Mis Cupones */}
      <button 
        onClick={() => navigate('/monedero')}
        className="w-full bg-white border border-slate-200 rounded-[24px] p-4 flex items-center justify-between mb-8 shadow-[0_2px_10px_rgba(0,0,0,0.03)] active:scale-95 transition-transform"
      >
        <div className="flex items-center gap-4">
          <div className="bg-blue-50 text-[#0066cc] w-12 h-12 rounded-xl flex items-center justify-center shrink-0">
            <Ticket size={24} />
          </div>
          <div className="text-left">
            <h3 className="font-extrabold text-[#2a304d] text-[15px] leading-tight mb-0.5">Mis Cupones</h3>
            <p className="text-[11px] font-medium text-slate-400">Ver recompensas activas</p>
          </div>
        </div>
        <div className="w-8 h-8 bg-slate-50 rounded-full flex items-center justify-center text-slate-400">
          <ChevronRight size={18} />
        </div>
      </button>

      <h2 className="text-lg font-extrabold text-[#2a304d] mb-4 tracking-tight px-1">
        Descuentos en Comercios Locales
      </h2>

      {/* Grid de Recompensas */}
      {rewards.length === 0 ? (
        <div className="text-center py-10 text-slate-400 font-medium">No hay ofertas disponibles en este momento.</div>
      ) : (
        <div className="grid grid-cols-2 gap-4 mb-4">
          {rewards.map((reward) => {
            const theme = getCategoryTheme(reward.category);

            return (
              <div 
                key={reward._id}
                className="bg-white p-4 rounded-3xl shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex flex-col h-full min-h-[220px]"
              >
                <div>
                  <span className={`inline-block px-3 py-1 rounded-xl text-[10px] font-extrabold mb-3 ${theme.tag}`}>
                    {reward.category}
                  </span>
                  
                  <h3 className="font-extrabold text-[#2a304d] text-[15px] leading-tight mb-1">
                    {reward.title}
                  </h3>
                  
                  <p className="text-[10px] font-medium text-slate-400 leading-tight mb-2 truncate">
                    {reward.businessId?.name || 'Comercio'} • {reward.businessId?.municipality || 'Tenerife'}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedReward(reward)}
                  className={`w-full py-2.5 mt-auto rounded-xl text-xs font-bold text-white shadow-sm active:scale-95 transition-transform ${theme.button}`}
                >
                  Canjear {reward.costInCoins} 🪙
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Confirmación */}
      {selectedReward && (
        <div className="fixed inset-0 bg-[#2a304d]/40 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-4 pb-20 sm:pb-4">
          <div className="bg-white w-full max-w-sm rounded-[32px] p-6 shadow-2xl relative animate-in slide-in-from-bottom-8 duration-200">
            
            <button 
              onClick={() => { setSelectedReward(null); setErrorMsg(null); }}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 bg-slate-50 p-2 rounded-full"
            >
              <X size={20} />
            </button>

            <div className="flex flex-col items-center text-center mt-2 mb-6">
              <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mb-4 ${getCategoryTheme(selectedReward.category).button} text-white shadow-lg`}>
                <ShoppingBag size={36} />
              </div>
              <h3 className="text-xl font-extrabold text-[#2a304d] mb-2">{selectedReward.title}</h3>
              <p className="text-sm font-medium text-slate-500 px-2 mb-5">
                ¿Estás seguro de que quieres canjear este descuento?
              </p>
              
              <div className="bg-slate-50 border border-slate-100 px-6 py-3 rounded-2xl flex items-center gap-2 mb-2">
                <span className="font-bold text-slate-400">Coste:</span>
                <span className="font-extrabold text-2xl text-[#2a304d]">{selectedReward.costInCoins} 🪙</span>
              </div>

              {errorMsg && (
                <div className="flex items-center gap-1.5 text-red-500 bg-red-50 px-3 py-2 rounded-lg text-xs font-bold mt-2">
                  <AlertCircle size={14} />
                  {errorMsg}
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => { setSelectedReward(null); setErrorMsg(null); }}
                className="flex-1 bg-slate-100 text-slate-500 font-bold py-4 rounded-2xl active:scale-95 transition-all"
              >
                Cancelar
              </button>
              <button 
                onClick={handlePurchase}
                disabled={isPurchasing}
                className="flex-1 bg-[#009b73] text-white font-bold py-4 rounded-2xl active:scale-95 transition-all flex justify-center items-center shadow-md"
              >
                {isPurchasing ? 'Procesando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};