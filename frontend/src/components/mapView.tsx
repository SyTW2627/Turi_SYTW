import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import axios from 'axios';
import { useEffect, useState } from 'react';
import type { LatLngBoundsExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useNavigate } from 'react-router-dom'; //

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
  sponsorId?: string; // Opcional, ya que no todas las misiones están patrocinadas
  location: {
    type: string;
    coordinates: number[]; // GeoJSON: [Longitud, Latitud]
  };
}

export default function MapView() {

  const navigate = useNavigate();
  // Coordenadas centrales de Tenerife [Latitud, Longitud]
  const tenerifeCoords: [number, number] = [28.29156, -16.62913];
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);

  const tenerifeBounds: LatLngBoundsExpression = [
    [27.9500, -17.0000], // Esquina inferior izquierda [Lat, Lng]
    [28.6500, -16.1000]  // Esquina superior derecha [Lat, Lng]
  ];

  useEffect(() => {
    const fetchMissions = async () => {
      try {
        const response = await axios.get('/api/missions');
        setMissions(response.data);
      } catch (error) {
        console.error("Error cargando misiones:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMissions();
  }, []);

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-gray-100">
        <span className="text-gray-500 font-semibold">Cargando mapa...</span>
      </div>
    );
  }


  return (
    <div className="h-screen w-full relative z-0">
      {/* Mapa de Tenerife */}
      <MapContainer 
        center={tenerifeCoords} 
        zoom={10}
        minZoom={10.5} // Impide alejar el zoom más allá de la vista de la isla
        maxZoom={18} // Permite acercarse hasta ver las calles
        maxBounds={tenerifeBounds} // Bloquea el desplazamiento del usuario dentro de la caja
        maxBoundsViscosity={1.0} // Evita el efecto de "goma elástica" al chocar con el borde
        className="h-full w-full"
      >
        { /* Capa de OpenStreetMap */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Un marcador de prueba para una Misión */}

        {missions.map((mission) => {
          // Extraemos de GeoJSON [Longitud, Latitud] a Leaflet [Latitud, Longitud]
          const [lng, lat] = mission.location.coordinates;

          return (
            <Marker key={mission._id} position={[lat, lng]}>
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