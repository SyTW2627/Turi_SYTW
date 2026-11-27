import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import axios from 'axios';
import { useEffect, useState, useRef } from 'react';
import type { LatLngBoundsExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useNavigate, useLocation } from 'react-router-dom';

// Esto es necesario para que los iconos de Leaflet se muestren correctamente en React
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Configuración de los iconos de Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

interface Mission {
  _id: string;
  title: string;
  description: string;
  category: string;
  municipality: string;
  validationRadiusMeters: number;
  xpReward: number;
  coinReward: number;
  sponsorId?: string; 
  location: {
    type: string;
    coordinates: number[]; // GeoJSON: [Longitud, Latitud]
  };
}

export default function MapView() {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Guardamos las referencias de cada marcador de Leaflet para poder abrirlos por código
  const markerRefs = useRef<{ [key: string]: L.Marker | null }>({});

  const tenerifeCoords: [number, number] = [28.29156, -16.62913];
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);

  const tenerifeBounds: LatLngBoundsExpression = [
    [27.9500, -17.0000], 
    [28.6500, -16.1000]  
  ];

  // 1. Cargar las misiones desde tu backend
  useEffect(() => {
    const fetchMissions = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const response = await axios.get('/api/missions', {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        setMissions(response.data);
      } catch (error) {
        console.error("Error cargando misiones:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMissions();
  }, []);

  useEffect(() => {
    // Si ya cargaron las misiones y tenemos un openMissionId en el state
    if (!loading && missions.length > 0 && location.state?.openMissionId) {
      const missionId = location.state.openMissionId;
      const targetMarker = markerRefs.current[missionId];

      if (targetMarker) {
        // Leaflet automáticamente moverá la cámara si el pin está fuera de la pantalla.
        targetMarker.openPopup();
        
        // Limpiamos el estado de la URL para que no se vuelva a abrir solo si recargas o vuelves
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state, missions, loading]);

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-gray-100">
        <span className="text-gray-500 font-semibold">Cargando mapa...</span>
      </div>
    );
  }

  return (
    <div className="h-screen w-full relative z-0">
      <MapContainer 
        center={tenerifeCoords} 
        zoom={10}
        minZoom={10.5} 
        maxZoom={18} 
        maxBounds={tenerifeBounds} 
        maxBoundsViscosity={1.0} 
        className="h-full w-full"
      >
        <TileLayer
          attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {missions.map((mission) => {
          const [lng, lat] = mission.location.coordinates;

          return (
            <Marker 
              key={mission._id} 
              position={[lat, lng]}
              ref={(ref) => { markerRefs.current[mission._id] = ref; }}
            >
              <Popup>
                <div className="text-center p-1 min-w-[150px]">
                  <h3 className="font-bold text-lg text-gray-800">{mission.title}</h3>
                  <p className="text-sm text-gray-600 my-1">{mission.description}</p>
                  
                  <div className="flex justify-center gap-2 mt-2">
                    <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-1 rounded-full">
                      +{mission.xpReward} XP
                    </span>
                    <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-2 py-1 rounded-full">
                      +{mission.coinReward} 🪙
                    </span>
                  </div>
                  
                  <button 
                    onClick={() => navigate(`/mision/${mission._id}`)}
                    className="mt-3 w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 px-4 rounded-xl text-sm transition-colors">
                    Ver Misión
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}