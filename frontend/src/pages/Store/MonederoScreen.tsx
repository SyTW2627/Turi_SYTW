import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket, QrCode, X, Clock, MapPin, ArrowLeft } from 'lucide-react';
import axios from 'axios';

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

const MOCK_COUPONS: ICoupon[] = [
  {
    _id: '1',
    qrCode: 'TF-8842-Q',
    status: 'Activo',
    acquiredAt: new Date().toISOString(),
    rewardId: {
      _id: 'rew1',
      title: 'Postre de Quesillo Gratis',
      description: 'Presenta este código al pedir tu menú para recibir un quesillo casero.',
      businessId: {
        _id: 'biz1',
        name: 'Guachinche El Primero',
        municipality: 'Santa Úrsula'
      }
    }
  },
  {
    _id: '2',
    qrCode: 'LP-9921-X',
    status: 'Activo',
    acquiredAt: new Date(Date.now() - 86400000).toISOString(),
    rewardId: {
      _id: 'rew2',
      title: 'Entrada Loro Parque (-20%)',
      description: 'Descuento válido para una entrada de adulto residente.',
      businessId: {
        _id: 'biz2',
        name: 'Loro Parque',
        municipality: 'Puerto de la Cruz'
      }
    }
  }
];

export const MonederoScreen = () => {
  const navigate = useNavigate();
  
  const [coupons, setCoupons] = useState<ICoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCoupon, setSelectedCoupon] = useState<ICoupon | null>(null);

  useEffect(() => {
    const fetchCoupons = async () => {
    try {
      const response = await axios.get('/api/store/my-coupons', {
        withCredentials: true,
      });
      // Si tu backend devuelve { success: true, data: [...] } usa response.data.data
      setCoupons(response.data.data || response.data);
    } catch (error) {
      console.error('Error al cargar cupones', error);
    } finally {
      setLoading(false);
    }
  };

  fetchCoupons();
}, []);

  if (loading) {
    return <div className="min-h-screen bg-[#f8f9fa] flex justify-center items-center font-medium text-slate-500">Cargando tu monedero...</div>;
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 font-sans pb-24 p-5">
      
      {/* Cabecera con botón Atrás */}
      <div className="mb-6 mt-2 px-1">
        <button 
          onClick={() => navigate(-1)} 
          className="mb-4 bg-white p-2.5 rounded-full shadow-sm inline-flex items-center justify-center active:scale-95 transition-transform"
        >
          <ArrowLeft size={20} className="text-[#2a304d]" />
        </button>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#2a304d]">Mi Monedero</h1>
        <p className="text-slate-500 text-sm font-medium mt-1">
          Tus descuentos y recompensas activas
        </p>
      </div>

      {coupons.length === 0 ? (
        <div className="bg-white p-8 rounded-3xl shadow-sm text-center flex flex-col items-center justify-center border border-slate-100 mt-10">
          <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4 text-slate-300">
            <Ticket size={32} />
          </div>
          <h3 className="font-bold text-slate-700 mb-2">Monedero Vacío</h3>
          <p className="text-sm text-slate-500">
            Aún no has canjeado ninguna recompensa. ¡Pásate por la Tienda!
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {coupons.map((coupon) => (
            <div 
              key={coupon._id}
              onClick={() => setSelectedCoupon(coupon)}
              className="bg-white p-4 rounded-3xl shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex gap-4 items-center cursor-pointer active:scale-[0.98] transition-transform"
            >
              <div className="w-14 h-14 bg-[#f0f2f5] text-[#2a304d] rounded-2xl flex items-center justify-center shrink-0">
                <QrCode size={24} />
              </div>
              
              <div className="flex-1 min-w-0">
                <h3 className="font-extrabold text-[#2a304d] text-sm leading-tight mb-1 truncate">
                  {coupon.rewardId.title}
                </h3>
                {/* LEYENDO DATOS ANIDADOS REALES */}
                <p className="text-[11px] font-medium text-slate-400 flex items-center gap-1 truncate mb-2">
                  <MapPin size={12} />
                  {coupon.rewardId.businessId.name} ({coupon.rewardId.businessId.municipality})
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold bg-green-100 text-green-700 px-2 py-0.5 rounded-md uppercase tracking-wide">
                    {coupon.status}
                  </span>
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 font-medium">
                    <Clock size={10} />
                    {new Date(coupon.acquiredAt).toLocaleDateString('es-ES')}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal del Código QR */}
      {selectedCoupon && (
        <div className="fixed inset-0 bg-[#2a304d]/60 backdrop-blur-sm z-[100] flex items-center justify-center p-5 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-[32px] p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
            
            <button 
              onClick={() => setSelectedCoupon(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 bg-slate-50 p-2 rounded-full transition-colors"
            >
              <X size={20} />
            </button>

            <h3 className="text-center font-extrabold text-[#2a304d] text-lg mb-6 pr-8">
              Tu recompensa está lista
            </h3>

            <div className="border-[2.5px] border-dashed border-[#009b73] bg-white rounded-[28px] p-5 flex flex-col items-center shadow-sm">
              
              <span className="text-[10px] font-extrabold text-[#009b73] tracking-wider mb-4 text-center">
                CUPÓN ACTIVO • MUESTRA AL ENCARGADO
              </span>
              
              <div className="w-48 h-48 bg-white border border-slate-100 rounded-2xl flex items-center justify-center p-2 mb-5 shadow-sm">
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${selectedCoupon.qrCode}`} 
                  alt="Código QR" 
                  className="w-full h-full object-contain"
                />
              </div>
              
              <h4 className="text-base font-extrabold text-[#2a304d] leading-tight text-center mb-1">
                {selectedCoupon.rewardId.title}
              </h4>
              <p className="text-xs font-medium text-slate-500 text-center leading-tight mb-5 px-2">
                {selectedCoupon.rewardId.businessId.name}
              </p>
              
              <div className="bg-[#f0f2f5] text-[#2a304d] text-sm font-extrabold px-6 py-2.5 rounded-xl tracking-wider w-full text-center">
                {selectedCoupon.qrCode}
              </div>
            </div>

            <p className="text-[11px] text-slate-400 text-center mt-5 px-4 font-medium leading-relaxed">
              {selectedCoupon.rewardId.description}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};