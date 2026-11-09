import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Search, Star, Navigation, Compass, Coffee, Camera } from 'lucide-react';

interface IMission {
  _id: string;
  title: string;
  description: string;
  category: string;
  municipality: string;
  location: {
    type: 'Point';
    coordinates: number[]; // [longitud, latitud]
  };
  validationRadiusMeters: number;
  xpReward: number;
  coinReward: number;
  sponsorId?: {
    _id: string;
    name: string;
  };
}

// Mock de misiones (Hasta que conectemos con GET /api/missions)
const MOCK_MISSIONS: IMission[] = [
  {
    _id: '6aeda5285f903791dc0f4acf',
    title: 'Caminante TF',
    description: 'Saca una foto del Teide desde los Roques de García.',
    category: 'Naturaleza',
    municipality: 'La Orotava',
    validationRadiusMeters: 100,
    xpReward: 250,
    coinReward: 150,
    location: { type: 'Point', coordinates: [-16.629, 28.224] }
  },
  {
    _id: '6aeda5285f903791dc0f4ad0',
    title: 'Cata de Vino Local',
    description: 'Tómate un cuarto de vino en El Cubano.',
    category: 'Guachinches',
    municipality: 'La Orotava',
    validationRadiusMeters: 50,
    xpReward: 100,
    coinReward: 300,
    sponsorId: {
      _id: '6aeda5285f903791dc0f4acd',
      name: 'Guachinche El Cubano'
    },
    location: { type: 'Point', coordinates: [-16.522, 28.391] }
  }
];

export const MissionsScreen = () => {
  const navigate = useNavigate();
  const [missions, setMissions] = useState<IMission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // Aquí irá el fetch real al backend: GET /api/missions
    const fetchMissions = async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 500));
        setMissions(MOCK_MISSIONS);
      } catch (error) {
        console.error('Error al cargar misiones', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMissions();
  }, []);

  // Asignar iconos dinámicos según la categoría
  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'naturaleza': return <Compass size={24} className="text-green-500" />;
      case 'guachinches':
      case 'gastronomía': return <Coffee size={24} className="text-orange-500" />;
      case 'cultura': return <Camera size={24} className="text-purple-500" />;
      default: return <Star size={24} className="text-blue-500" />;
    }
  };

  const getCategoryBg = (category: string) => {
    switch (category.toLowerCase()) {
      case 'naturaleza': return 'bg-green-50';
      case 'guachinches':
      case 'gastronomía': return 'bg-orange-50';
      case 'cultura': return 'bg-purple-50';
      default: return 'bg-blue-50';
    }
  };

  const filteredMissions = missions.filter(m => 
    m.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.municipality.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="min-h-screen bg-slate-50 flex justify-center items-center text-slate-500 font-medium">Buscando misiones cercanas...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-24 p-5">
      
      {/* Cabecera y Buscador */}
      <div className="mb-6 mt-2 px-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Explora Tenerife</h1>
        <p className="text-slate-500 text-sm font-medium mt-1 mb-6">
          Completa retos y gana recompensas
        </p>

        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search size={18} className="text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Buscar por nombre o municipio..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white border border-slate-200 text-slate-800 rounded-2xl pl-11 pr-4 py-3.5 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 shadow-sm transition-all"
          />
        </div>
      </div>

      {/* Lista de Misiones */}
      <div className="flex flex-col gap-4">
        {filteredMissions.length === 0 ? (
          <div className="text-center py-10 text-slate-400 font-medium">
            No se encontraron misiones.
          </div>
        ) : (
          filteredMissions.map((mission) => (
            <div 
              key={mission._id}
              onClick={() => navigate('/', { state: { openMissionId: mission._id } })}
              className="bg-white p-4 rounded-3xl shadow-[0_2px_10px_rgba(0,0,0,0.03)] border border-transparent hover:border-slate-100 flex gap-4 cursor-pointer active:scale-[0.98] transition-all"
            >
              {/* Icono de Categoría */}
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${getCategoryBg(mission.category)}`}>
                {getCategoryIcon(mission.category)}
              </div>
              
              {/* Información Central */}
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                <h3 className="font-extrabold text-slate-800 text-[15px] leading-tight mb-1 truncate">
                  {mission.title}
                </h3>
                
                <div className="flex items-center gap-1.5 text-slate-500 mb-2.5">
                  <MapPin size={12} className="shrink-0" />
                  <span className="text-[11px] font-medium truncate">
                    {mission.municipality}
                    {mission.sponsorId && (
                      <span className="text-orange-500 font-bold ml-1">
                        • {mission.sponsorId.name}
                      </span>
                    )}
                  </span>
                </div>

                {/* Recompensas Píldoras */}
                <div className="flex gap-2">
                  <span className="bg-green-100 text-green-700 px-2.5 py-1 rounded-lg text-[10px] font-extrabold shadow-sm flex items-center gap-1">
                    +{mission.xpReward} XP
                  </span>
                  <span className="bg-yellow-100 text-yellow-700 px-2.5 py-1 rounded-lg text-[10px] font-extrabold shadow-sm flex items-center gap-1">
                    🪙 +{mission.coinReward}
                  </span>
                </div>
              </div>

              {/* Icono de Acción (Flecha) */}
              <div className="flex items-center justify-center text-slate-300 pl-2">
                <Navigation size={18} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};