import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import axios from 'axios';
import { useEffect, useState, useRef } from 'react';
import type { LatLngBoundsExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useNavigate, useLocation } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { Button } from './ui/button';
import { CoinBadge, XpBadge } from './ui/badge';
import { CategoryLabel, getCategoryColor } from './ui/category';
import { LoadingState, Notice } from './ui/feedback';
import { getPinIcon } from './missionPin';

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

/** Categorías de la leyenda (Guachinches comparte color con Gastronomía). */
const LEGEND = ['Naturaleza', 'Cultura', 'Gastronomía', 'Ocio'];

export default function MapView() {
  const navigate = useNavigate();
  const location = useLocation();

  // Guardamos las referencias de cada marcador de Leaflet para poder abrirlos por código
  const markerRefs = useRef<{ [key: string]: L.Marker | null }>({});

  const tenerifeCoords: [number, number] = [28.29156, -16.62913];
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  // Reintento manual desde el aviso de error
  const [attempt, setAttempt] = useState(0);

  const tenerifeBounds: LatLngBoundsExpression = [
    [27.9500, -17.0000],
    [28.6500, -16.1000]
  ];

  // 1. Cargar las misiones desde tu backend
  useEffect(() => {
    const fetchMissions = async () => {
      try {
        setLoading(true);
        setLoadFailed(false);
        const token = localStorage.getItem('token');
        const response = await axios.get('/api/missions', {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        setMissions(response.data);
      } catch (error) {
        console.error("Error cargando misiones:", error);
        setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    };

    fetchMissions();
  }, [attempt]);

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
      <div className="flex h-app w-full items-center justify-center bg-surface-muted">
        <LoadingState label="Cargando mapa..." />
      </div>
    );
  }

  return (
    <div className="h-app w-full relative z-0">
      <h1 className="sr-only">Mapa de misiones</h1>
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
              icon={getPinIcon(mission.category)}
              title={mission.title}
              ref={(ref) => { markerRefs.current[mission._id] = ref; }}
            >
              <Popup>
                <div className="w-56">
                  <CategoryLabel category={mission.category} />
                  <h2 className="pr-6 text-base font-bold leading-snug">{mission.title}</h2>
                  <div className="mt-0.5 flex items-center gap-1 text-ink-muted">
                    <MapPin size={14} className="shrink-0" />
                    {mission.municipality}
                  </div>
                  <div className="mt-2 line-clamp-3">{mission.description}</div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <XpBadge value={mission.xpReward} />
                    <CoinBadge value={mission.coinReward} />
                  </div>

                  <Button fullWidth className="mt-3" onClick={() => navigate(`/mision/${mission._id}`)}>
                    Ver Misión
                  </Button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Avisos sobre el mapa: error de carga o mapa sin misiones */}
      {(loadFailed || missions.length === 0) && (
        <div className="absolute inset-x-0 top-3 z-[1000] flex justify-center px-14">
          {loadFailed ? (
            <Notice tone="error" role="alert" className="w-full max-w-sm items-center shadow-overlay">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>No se han podido cargar las misiones.</span>
                <Button size="sm" variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
                  Reintentar
                </Button>
              </div>
            </Notice>
          ) : (
            <Notice tone="info" role="status" className="w-full max-w-sm shadow-overlay">
              Aún no hay misiones en el mapa.
            </Notice>
          )}
        </div>
      )}

      {/* Leyenda de colores de los pines */}
      <div className="absolute bottom-6 left-2.5 z-[1000] rounded-control border border-line bg-surface px-3 py-2 shadow-overlay">
        <p className="sr-only">Colores de los pines por categoría</p>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold font-stretch-semi-condensed">
          {LEGEND.map((category) => (
            <li key={category} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2.5 rounded-pill" style={{ background: getCategoryColor(category) }} />
              {category}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
