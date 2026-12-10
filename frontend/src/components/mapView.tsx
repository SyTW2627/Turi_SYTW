import { MapContainer, TileLayer, Marker, Circle, ZoomControl, useMapEvents } from 'react-leaflet';
import type L from 'leaflet';
import axios from 'axios';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { LatLngBoundsExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronUp, List, MapPin, Store, X } from 'lucide-react';
import type { IMission } from '../store/slices/missionsSlice';
import { cn } from './ui/cn';
import { Button, IconButton } from './ui/button';
import { CoinBadge, XpBadge } from './ui/badge';
import { CategoryIcon, CategoryLabel, getCategoryColor } from './ui/category';
import { LoadingState, Notice } from './ui/feedback';
import { getPinIcon, getUserLocationIcon } from './missionPin';
import { MissionSummary } from './missionSummary';
import { MapPlayerCard } from './mapPlayerCard';

/** Orden de los filtros; las categorías que no estén aquí van detrás, por orden alfabético. */
const CATEGORY_ORDER = ['Naturaleza', 'Cultura', 'Gastronomía', 'Guachinches', 'Ocio'];

/** Todo lo que flota sobre el mapa comparte superficie, borde y sombra. */
const floating = 'rounded-card border border-line bg-surface shadow-overlay';

const missionCount = (n: number) => (n === 1 ? '1 misión' : `${n} misiones`);

/** Pulsar en el mapa (fuera de un pin) cierra la tarjeta de la misión. */
function CloseOnMapClick({ onClose }: { onClose: () => void }) {
  useMapEvents({ click: onClose });
  return null;
}

/** Lista de misiones del panel (escritorio) y de la hoja inferior (móvil). */
function MissionList({ missions, selectedId, onSelect }: { missions: IMission[]; selectedId: string | null; onSelect: (mission: IMission) => void }) {
  return (
    <ul className="divide-y divide-line">
      {missions.map((mission) => {
        const isSelected = mission._id === selectedId;
        return (
          <li key={mission._id}>
            <button
              type="button"
              aria-current={isSelected || undefined}
              onClick={() => onSelect(mission)}
              className={cn(
                'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors focus-visible:-outline-offset-3',
                isSelected ? 'bg-primary-soft' : 'hover:bg-surface-muted',
              )}
            >
              <MissionSummary mission={mission} titleAs="span" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function MapView() {
  const navigate = useNavigate();
  const location = useLocation();
  const sheetListId = useId();
  const cardTitleId = useId();

  const mapRef = useRef<L.Map | null>(null);
  const cardTitleRef = useRef<HTMLHeadingElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const tenerifeCoords: [number, number] = [28.29156, -16.62913];
  const [missions, setMissions] = useState<IMission[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  // Reintento manual desde el aviso de error
  const [attempt, setAttempt] = useState(0);

  // Filtro por categoría (null = todas), misión elegida y hoja de la lista en móvil
  const [category, setCategory] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  // Ubicación del jugador (null si no hay GPS o no ha dado permiso: el mapa funciona igual)
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);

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

  // GPS en tiempo real (mismo enfoque que la cámara de misión) mientras el mapa está abierto
  useEffect(() => {
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => setUserLocation({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
      // Sin permiso o sin señal: no se muestra el punto
      () => setUserLocation(null),
      { enableHighAccuracy: true, maximumAge: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  const categories = useMemo(() => {
    const unique = [...new Set(missions.map((m) => m.category))];
    const rank = (c: string) => (CATEGORY_ORDER.includes(c) ? CATEGORY_ORDER.indexOf(c) : CATEGORY_ORDER.length);
    return unique.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'es'));
  }, [missions]);

  const visibleMissions = category ? missions.filter((m) => m.category === category) : missions;
  // Si el filtro oculta la misión elegida, su tarjeta desaparece con ella
  const selected = visibleMissions.find((m) => m._id === selectedId) ?? null;

  // 2. Elegir una misión (pin, lista o desde la pantalla Misiones): centrar el mapa y mostrar su tarjeta
  const selectMission = useCallback((mission: IMission) => {
    setSelectedId(mission._id);
    setListOpen(false);

    const map = mapRef.current;
    if (!map) return;
    const [lng, lat] = mission.location.coordinates;
    const zoom = Math.max(map.getZoom(), 13);

    // Desde 768 px la columna flotante tapa la izquierda: el pin se centra en la zona libre del mapa
    const panelWidth = window.matchMedia?.('(width >= 48rem)').matches ? (panelRef.current?.offsetWidth ?? 0) : 0;
    const center = map.unproject(map.project([lat, lng], zoom).subtract([panelWidth / 2, 0]), zoom);

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      map.setView(center, zoom, { animate: false });
    } else {
      map.flyTo(center, zoom, { duration: 0.6 });
    }
  }, []);

  const closeMission = () => {
    setSelectedId(null);
    mapRef.current?.getContainer().focus();
  };

  // Al abrir una misión, el foco pasa a su tarjeta (la lista de la hoja se cierra en móvil)
  useEffect(() => {
    if (selectedId) cardTitleRef.current?.focus({ preventScroll: true });
  }, [selectedId]);

  // 3. Si venimos de la pantalla Misiones con una misión concreta, la abrimos
  useEffect(() => {
    const missionId = location.state?.openMissionId;
    if (loading || !missionId) return;

    const mission = missions.find((m) => m._id === missionId);
    if (mission) {
      selectMission(mission);
      // Limpiamos el estado de la URL para que no se vuelva a abrir solo si recargas o vuelves
      window.history.replaceState({}, document.title);
    }
  }, [location.state, missions, loading, selectMission]);

  const hasMissions = !loading && !loadFailed && missions.length > 0;

  return (
    <div className="turi-map relative h-app w-full overflow-hidden">
      <h1 className="sr-only">Mapa de misiones</h1>
      <MapContainer
        ref={mapRef}
        center={tenerifeCoords}
        zoom={10}
        minZoom={10.5}
        maxZoom={18}
        maxBounds={tenerifeBounds}
        maxBoundsViscosity={1.0}
        zoomControl={false}
        className="absolute inset-0 z-0"
      >
        <TileLayer
          attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ZoomControl position="topright" />
        <CloseOnMapClick onClose={() => setSelectedId(null)} />

        {/* Ubicación del jugador: no es interactiva, así que no tapa los clics de los pines */}
        {userLocation && (
          <>
            <Circle
              center={[userLocation.lat, userLocation.lng]}
              radius={userLocation.accuracy}
              interactive={false}
              pathOptions={{ className: 'turi-user-accuracy', weight: 1 }}
            />
            <Marker
              position={[userLocation.lat, userLocation.lng]}
              icon={getUserLocationIcon()}
              interactive={false}
              keyboard={false}
              title="Tu ubicación"
              zIndexOffset={-1000}
            />
          </>
        )}

        {visibleMissions.map((mission) => {
          const [lng, lat] = mission.location.coordinates;
          const isSelected = mission._id === selected?._id;

          return (
            <Marker
              key={mission._id}
              position={[lat, lng]}
              icon={getPinIcon(mission.category, isSelected)}
              title={mission.title}
              zIndexOffset={isSelected ? 1000 : 0}
              eventHandlers={{ click: () => selectMission(mission) }}
            />
          );
        })}
      </MapContainer>

      {loading && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-surface-muted/70">
          <LoadingState label="Cargando mapa..." />
        </div>
      )}

      {/* Columna flotante: jugador, filtros y (desde 768 px) la lista de misiones */}
      <div ref={panelRef} className="pointer-events-none absolute inset-x-0 top-0 z-[1000] flex flex-col gap-2 p-3 md:bottom-7 md:w-[24rem]">
        <MapPlayerCard className="pointer-events-auto" />

        {loadFailed && (
          <Notice tone="error" role="alert" className="pointer-events-auto shadow-overlay">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>No se han podido cargar las misiones.</span>
              <Button size="sm" variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
                Reintentar
              </Button>
            </div>
          </Notice>
        )}
        {!loading && !loadFailed && missions.length === 0 && (
          <Notice tone="info" role="status" className="pointer-events-auto shadow-overlay">
            Aún no hay misiones en el mapa.
          </Notice>
        )}

        {hasMissions && (
          <>
            {/* Filtros: en móvil se desplazan en horizontal; en escritorio saltan de línea */}
            <div
              role="group"
              aria-label="Filtrar misiones por categoría"
              className="pointer-events-auto -mx-3 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
            >
              {[null, ...categories].map((value) => {
                const active = category === value;
                return (
                  <button
                    key={value ?? 'todas'}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(value)}
                    className={cn(
                      'inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-pill border px-3 text-sm font-semibold shadow-overlay transition-colors',
                      active ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface text-ink hover:bg-surface-muted',
                    )}
                  >
                    {value ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="size-2.5 rounded-pill ring-2 ring-surface"
                          style={{ background: getCategoryColor(value) }}
                        />
                        {value}
                      </>
                    ) : (
                      `Todas (${missions.length})`
                    )}
                  </button>
                );
              })}
            </div>

            <section
              aria-label="Lista de misiones"
              className={cn(floating, 'pointer-events-auto hidden min-h-0 flex-1 flex-col overflow-hidden md:flex')}
            >
              <p role="status" className="border-b border-line px-4 py-2.5 text-sm font-semibold text-ink-muted">
                {missionCount(visibleMissions.length)}
              </p>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <MissionList missions={visibleMissions} selectedId={selected?._id ?? null} onSelect={selectMission} />
              </div>
            </section>
          </>
        )}
      </div>

      {/* Parte inferior: tarjeta de la misión elegida o, en móvil, la hoja con la lista.
          Queda por encima de la atribución de OpenStreetMap (bottom-7). */}
      <div className="pointer-events-none absolute inset-x-0 bottom-7 z-[1000] px-3 md:right-3 md:left-[24rem] md:px-0 lg:right-auto lg:w-[26rem]">
        {selected ? (
          <section
            key={selected._id}
            aria-labelledby={cardTitleId}
            onKeyDown={(e) => e.key === 'Escape' && closeMission()}
            className={cn(floating, 'pointer-events-auto relative animate-sheet-up p-4')}
          >
            <IconButton
              label="Cerrar misión"
              size="sm"
              icon={<X size={18} />}
              onClick={closeMission}
              className="absolute top-2 right-2"
            />

            <div className="flex items-start gap-3 pr-8">
              <CategoryIcon category={selected.category} size="lg" />
              <div className="min-w-0">
                <CategoryLabel category={selected.category} />
                <h2
                  id={cardTitleId}
                  ref={cardTitleRef}
                  tabIndex={-1}
                  className="text-lg font-bold leading-snug focus:outline-none"
                >
                  {selected.title}
                </h2>
                <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-muted">
                  <MapPin size={14} className="shrink-0" />
                  {selected.municipality}
                </p>
                {selected.sponsorId?.name && (
                  <p className="flex items-center gap-1 text-sm text-ink-muted">
                    <Store size={14} className="shrink-0" />
                    {selected.sponsorId.name}
                  </p>
                )}
              </div>
            </div>

            <p className="mt-3 line-clamp-2 text-sm">{selected.description}</p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <XpBadge value={selected.xpReward} />
              <CoinBadge value={selected.coinReward} />
            </div>

            <Button fullWidth className="mt-3" onClick={() => navigate(`/mision/${selected._id}`)}>
              Ver Misión
            </Button>
          </section>
        ) : (
          hasMissions && (
            <section
              aria-label="Lista de misiones"
              onKeyDown={(e) => e.key === 'Escape' && setListOpen(false)}
              className={cn(floating, 'pointer-events-auto overflow-hidden md:hidden')}
            >
              <button
                type="button"
                aria-expanded={listOpen}
                aria-controls={sheetListId}
                onClick={() => setListOpen((open) => !open)}
                className="flex min-h-12 w-full items-center justify-between gap-3 px-4 font-bold focus-visible:-outline-offset-3"
              >
                <span className="flex items-center gap-2">
                  <List size={18} className="text-primary" />
                  {missionCount(visibleMissions.length)}
                </span>
                <ChevronUp size={20} className={cn('text-ink-muted transition-transform duration-200', listOpen && 'rotate-180')} />
              </button>
              {listOpen && (
                <div id={sheetListId} className="max-h-[45dvh] overflow-y-auto border-t border-line">
                  <MissionList missions={visibleMissions} selectedId={null} onSelect={selectMission} />
                </div>
              )}
            </section>
          )
        )}
      </div>
    </div>
  );
}
