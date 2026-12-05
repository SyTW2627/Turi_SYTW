import { useState, useRef, useEffect, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, CircleAlert, CircleCheck, RefreshCw, Send, Trophy, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import axios from 'axios';
import { updateCoins } from '../store/slices/authSlice.js';
import { cn } from './ui/cn';
import { Button } from './ui/button';
import { Field, Textarea } from './ui/field';
import { CoinBadge, XpBadge } from './ui/badge';
import { LoadingState, Notice } from './ui/feedback';
import { Modal } from './ui/modal';
import { toast } from './ui/toast';

// Pasar de DataURL a File para poder subir la imagen al backend
const dataURLtoFile = (dataurl: string, filename: string): File => {
  const arr = dataurl.split(',');  // Separar la cabecera del contenido
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';  // Obtener el tipo MIME de la cabecera
  const bstr = atob(arr[1]); // Decodificar la parte base64 a binario
  let n = bstr.length;
  const u8arr = new Uint8Array(n);  // Crear un array de bytes
  while (n--) {  // Llenar el array de bytes con los códigos de carácter
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], filename, { type: mime });  // Crear un objeto File a partir del array de bytes y el tipo MIME
};

// Fórmula de Haversine para calcular la distancia entre dos puntos geográficos
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3; // Radio de la Tierra en metros
  const calcLat1 = (lat1 * Math.PI) / 180;
  const calcLat2 = (lat2 * Math.PI) / 180;
  const deltaLat = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(calcLat1) * Math.cos(calcLat2) * Math.sin(deltaLon / 2) * Math.sin(deltaLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c); // Distancia en metros
};

export default function MissionCamera() {
  // Referencia al componente de la cámara, navegación y estado global
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { id } = useParams();
  const webcamRef = useRef<Webcam>(null);

  // Estados para manejar la ubicación del usuario, la distancia a la misión y la imagen capturada
  const [mission, setMission] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [description, setDescription] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [rewardModal, setRewardModal] = useState<any | null>(null);

  // Obtener misión desde el backend usando el ID de la URL
  useEffect(() => {
    const fetchMission = async () => {
      try {
        const response = await axios.get(`/api/missions/${id}`);
        setMission(response.data);
      } catch (error) {
        console.error('Error cargando la misión:', error);
        toast.error('No se pudo cargar la misión');
        navigate('/mapa'); // Devuelve al mapa si hay error
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchMission();
  }, [id, navigate]);

  // GPS en tiempo real
  useEffect(() => {
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setUserLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      (error) => {
        console.error('Error obteniendo la ubicación:', error);
      },
      { enableHighAccuracy: true, maximumAge: 0 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  useEffect(() => {
    // Pedimos acceso al vídeo
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((stream) => {
        // El usuario dio permiso.
        // Detenemos el stream temporal porque <Webcam> creará el suyo propio.
        stream.getTracks().forEach((track) => track.stop());
      })
      .catch((err) => {
        setCameraError('Bloqueo de cámara: ' + err.name + ' - ' + err.message);
      });
  }, []);

  // Calcular distancia cada vez que la ubicación del usuario o la misión cambien
  useEffect(() => {
    if (userLocation && mission) {
      // GeoJSON de MongoDB es [Longitud, Latitud]
      const [lng, lat] = mission.location.coordinates;
      const currentDistance = calculateDistance(userLocation.lat, userLocation.lng, lat, lng);
      setDistance(currentDistance);
    }
  }, [userLocation, mission]);

  const isWithinRadius = distance !== null && mission && distance <= mission.validationRadiusMeters;

  const captureImage = useCallback(() => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot();
      setCapturedImage(imageSrc);
    }
  }, [webcamRef]);

  // Retomar la foto
  const handleRetakePhoto = () => {
    setCapturedImage(null);
    setDescription('');
    setUploadError(null);
  };

  // Botones de prueba
  const simularUbicacion = (tipo: 'lejos' | 'cerca') => {
    if (!mission) return;
    const [lng, lat] = mission.location.coordinates;
    // Si es cerca, nos ponemos a 10 metros. Si es lejos, a 1km (aprox)
    const fakeLat = tipo === 'cerca' ? lat + 0.0001 : lat + 0.01;
    const fakeLng = tipo === 'cerca' ? lng + 0.0001 : lng + 0.01;
    setUserLocation({ lat: fakeLat, lng: fakeLng });
  };

  // Completar misión, asignar XP/monedas y subir publicación
  const handleUploadPublication = async () => {
    if (!capturedImage || !mission || submitting) return;

    if (!description.trim()) {
      setUploadError('Por favor añade una breve descripción o reseña sobre tu misión.');
      return;
    }

    try {
      setSubmitting(true);
      setUploadError(null);
      const token = localStorage.getItem('token');

      // Convertir la imagen base64 tomada a un archivo físico para Multer/Cloudinary
      const imageFile = dataURLtoFile(capturedImage, `mission-${id}-${Date.now()}.jpg`);

      const formData = new FormData();
      formData.append('missionId', mission._id);
      formData.append('descriptionPub', description.trim());
      formData.append('image', imageFile);
      if (userLocation) {
        formData.append('lat', userLocation.lat.toString());
        formData.append('lng', userLocation.lng.toString());
      }

      // Publicación en el Muro Guanche
      const response = await axios.post('/api/social/publications', formData, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      const { reward } = response.data;

      // Actualizar monedas en Redux si la respuesta lo incluye
      if (reward?.currentCoins !== undefined) {
        dispatch(updateCoins(reward.currentCoins));
      }

      // Mostrar modal de celebración con recompensas
      setRewardModal(reward);
    } catch (error: any) {
      console.error('Error subiendo la publicación:', error);
      const msg = error.response?.data?.message || 'Hubo un error al registrar la misión.';
      setUploadError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !mission) {
    return (
      <div className="flex h-app w-full items-center justify-center bg-surface-muted">
        <LoadingState label="Cargando misión..." />
      </div>
    );
  }

  const coinReward = mission.coinReward || mission.coinsReward || 25;
  const proximity = distance ? Math.max(0, 100 - (distance / mission.validationRadiusMeters) * 100) : 0;
  const canShoot = Boolean(isWithinRadius && cameraActive);

  return (
    <div className="flex h-app w-full flex-col bg-bg">
      {/* Visor: siempre oscuro, como el de una cámara */}
      <div className="relative min-h-0 flex-1 overflow-hidden bg-black text-white">
        {!cameraActive ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
            {cameraError ? (
              <Notice tone="error" title="No hay acceso a la cámara" className="max-w-xs text-left">
                <p>Permite el acceso a la cámara en tu navegador y vuelve a abrir la misión.</p>
                <p className="mt-1 text-xs">{cameraError}</p>
              </Notice>
            ) : (
              <Button size="lg" icon={<Camera size={20} />} onClick={() => setCameraActive(true)}>
                Toca para activar la cámara
              </Button>
            )}
          </div>
        ) : !capturedImage ? (
          <Webcam
            ref={webcamRef}
            audio={false}
            screenshotFormat="image/jpeg"
            videoConstraints={{ facingMode: 'environment' }}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              position: 'absolute',
              top: 0,
              left: 0,
            }}
          />
        ) : (
          <div className="relative h-full w-full">
            <img
              src={capturedImage}
              alt={`Tu foto para la misión ${mission.title}`}
              className="absolute top-0 left-0 h-full w-full object-cover"
            />
            {/* Botón para repetir la foto */}
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw size={16} />}
              onClick={handleRetakePhoto}
              className="absolute right-3 bottom-3"
            >
              Repetir Foto
            </Button>
          </div>
        )}

        {/* Cabecera sobre el visor (la sombra superior asegura el contraste del texto blanco) */}
        <div className="absolute inset-x-0 top-0 flex items-start gap-3 bg-linear-to-b from-black/80 to-transparent px-3 pt-3 pb-8">
          <button
            type="button"
            onClick={() => navigate('/mapa')}
            aria-label="Volver al mapa"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-pill bg-black/50 text-white transition-colors hover:bg-black/70"
          >
            <X size={22} />
          </button>
          <div className="min-w-0 flex-1 pt-1">
            <p className="text-xs font-semibold text-white/85">Misión con verificación de ubicación</p>
            <h1 className="line-clamp-2 text-lg font-bold leading-snug">{mission.title}</h1>
          </div>
          {/* Indicador de Rango GPS */}
          {distance !== null && (
            <span
              className={cn(
                'mt-1 inline-flex shrink-0 items-center gap-1 rounded-pill px-2.5 py-1 text-xs font-bold',
                isWithinRadius ? 'bg-primary-soft text-primary-soft-ink' : 'bg-danger-soft text-danger-soft-ink',
              )}
            >
              {isWithinRadius ? <CircleCheck size={14} /> : <CircleAlert size={14} />}
              {isWithinRadius ? 'En la zona' : 'Fuera de la zona'}
            </span>
          )}
        </div>

        {/* Panel de prueba GPS (Desarrollo) */}
        <div className="absolute bottom-3 left-3 rounded-control bg-black/70 px-2.5 py-2 font-mono text-xs">
          <p>{userLocation ? `${userLocation.lat.toFixed(4)}° N` : 'Buscando GPS...'}</p>
          <p>{userLocation ? `${userLocation.lng.toFixed(4)}° W` : '...'}</p>
          {/* Simular ubicación solo en desarrollo: en producción permitiría completar misiones desde cualquier sitio */}
          {import.meta.env.DEV && (
            <div className="mt-2 flex gap-1.5 font-sans">
              <button
                type="button"
                onClick={() => simularUbicacion('lejos')}
                className="rounded-[0.375rem] bg-danger px-2 py-1 text-xs font-bold text-on-danger"
              >
                Lejos
              </button>
              <button
                type="button"
                onClick={() => simularUbicacion('cerca')}
                className="rounded-[0.375rem] bg-primary px-2 py-1 text-xs font-bold text-on-primary"
              >
                Cerca
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Panel inferior: distancia y disparo, o reseña tras la foto */}
      <div className="border-t border-line bg-surface px-4 pt-4 pb-5">
        {!capturedImage ? (
          <div className="mx-auto max-w-md">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm text-ink-muted">Distancia al punto de interés</p>
                {distance !== null ? (
                  <p className={cn('text-xl font-bold tabular-nums', isWithinRadius ? 'text-primary' : 'text-danger')}>
                    {distance} metros
                  </p>
                ) : (
                  <p className="text-base font-semibold text-ink-muted">Calculando posición...</p>
                )}
              </div>
              <div className="flex gap-1.5 pb-1">
                <XpBadge value={mission.xpReward} />
                <CoinBadge value={coinReward} />
              </div>
            </div>

            <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-pill bg-surface-muted">
              <div
                className={cn('h-full rounded-pill transition-[width] duration-500', isWithinRadius ? 'bg-primary' : 'bg-coin')}
                style={{ width: `${proximity}%` }}
              />
            </div>
            <p role="status" className="mt-2 text-sm text-ink-muted">
              {distance === null
                ? 'Esperando tu ubicación.'
                : isWithinRadius
                  ? 'Ubicación verificada: ya puedes hacer la foto.'
                  : `Acércate más: tienes que estar a menos de ${mission.validationRadiusMeters} m.`}
            </p>

            {/* Botón Obturador de la Cámara */}
            <div className="mt-3 flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={captureImage}
                disabled={!canShoot}
                aria-label="Hacer foto"
                className={cn(
                  'flex size-18 items-center justify-center rounded-pill border-4 transition-[transform,opacity] duration-150',
                  canShoot ? 'border-primary active:scale-95' : 'cursor-not-allowed border-line-strong opacity-50',
                )}
              >
                <span className={cn('size-12 rounded-pill', canShoot ? 'bg-primary' : 'bg-surface-muted')} />
              </button>
              {!cameraActive && <p className="text-xs text-ink-muted">Activa la cámara para hacer la foto.</p>}
            </div>
          </div>
        ) : (
          /* Formulario de Reseña tras tomar la foto */
          <div className="mx-auto grid max-w-md grid-cols-1 animate-fade-in gap-3">
            {uploadError && (
              <Notice tone="error" role="alert">
                {uploadError}
              </Notice>
            )}
            <Field label="Añade una reseña para el Muro Guanche">
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="¡Cuéntale a la comunidad qué tal estuvo tu experiencia en este lugar!"
                rows={3}
              />
            </Field>

            <Button
              fullWidth
              size="lg"
              icon={<Send size={18} />}
              loading={submitting}
              disabled={!description.trim()}
              onClick={handleUploadPublication}
            >
              {submitting ? 'Publicando...' : `Publicar y reclamar +${mission.xpReward} XP`}
            </Button>
          </div>
        )}
      </div>

      {/* Celebración con las recompensas: la única salida es ir al Muro */}
      <Modal
        open={Boolean(rewardModal)}
        onClose={() => navigate('/comunidad')}
        dismissible={false}
        size="sm"
        title="¡Misión Cumplida!"
        description="Tu verificación ha sido publicada en el Muro Guanche."
        footer={
          <Button fullWidth onClick={() => navigate('/comunidad')}>
            Ver en el Muro Guanche
          </Button>
        }
      >
        {rewardModal && (
          <div className="flex flex-col items-center gap-4 text-center">
            <span className="flex size-16 items-center justify-center rounded-pill bg-coin-soft text-coin-soft-ink">
              <Trophy size={30} />
            </span>
            <div className="flex gap-2">
              <XpBadge value={rewardModal.xpAdded || mission.xpReward} className="px-3 py-1 text-sm" />
              <CoinBadge value={rewardModal.coinsAdded || 25} className="px-3 py-1 text-sm" />
            </div>
            {rewardModal.leveledUp && (
              <Notice tone="success" className="w-full text-left">
                ¡Has subido al nivel {rewardModal.newLevel}! ({rewardModal.rankName})
              </Notice>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
