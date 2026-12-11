import { useState, useRef, useEffect, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, CircleAlert, CircleCheck, ImagePlus, RefreshCw, Send, Trophy, X } from 'lucide-react';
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
import { Spinner } from './ui/spinner';
import { toast } from './ui/toast';
import {
  ACCEPTED_PHOTO_TYPES,
  MAX_PHOTO_AGE_DAYS,
  calculateDistance,
  checkPhotoFile,
  readPhotoMetadata,
  validatePhotoMetadata,
} from './photoMetadata';

/** Foto subida desde el dispositivo ya validada: se envían su archivo y las coordenadas de su EXIF. */
interface UploadedPhoto {
  file: File;
  previewUrl: string;
  lat: number;
  lng: number;
  takenAt: Date;
  distance: number;
}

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
  // Subida de una foto del dispositivo (en lugar de hacerla en el momento)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedPhoto, setUploadedPhoto] = useState<UploadedPhoto | null>(null);
  const [checkingPhoto, setCheckingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // Libera la vista previa de la foto subida al cambiarla o al salir de la pantalla
  useEffect(() => {
    return () => {
      if (uploadedPhoto) URL.revokeObjectURL(uploadedPhoto.previewUrl);
    };
  }, [uploadedPhoto]);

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

  // Retomar la foto (o elegir otra si era de la galería)
  const handleRetakePhoto = () => {
    setCapturedImage(null);
    setUploadedPhoto(null);
    setDescription('');
    setUploadError(null);
  };

  // Foto elegida del dispositivo: debe ser de los últimos días y estar hecha dentro del radio de la misión
  const handlePhotoSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // Permite volver a elegir el mismo archivo
    if (!file || !mission) return;

    setPhotoError(null);
    const fileProblem = checkPhotoFile(file);
    if (fileProblem) {
      setPhotoError(fileProblem);
      return;
    }

    try {
      setCheckingPhoto(true);
      const check = validatePhotoMetadata(await readPhotoMetadata(file), mission);
      if (!check.ok) {
        setPhotoError(check.reason);
        return;
      }
      const previewUrl = URL.createObjectURL(file);
      setUploadedPhoto({ file, previewUrl, lat: check.lat, lng: check.lng, takenAt: check.takenAt, distance: check.distance });
      setCapturedImage(previewUrl);
      setUploadError(null);
    } catch (error) {
      console.error('Error leyendo los metadatos de la foto:', error);
      setPhotoError('No se ha podido leer la información de la foto. Prueba con otra o usa la cámara de la misión.');
    } finally {
      setCheckingPhoto(false);
    }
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

      // Foto de la galería: su archivo y la ubicación de su EXIF (el backend valida el radio con ella).
      // Foto de la cámara: la imagen base64 pasada a archivo y la ubicación en vivo.
      const imageFile = uploadedPhoto?.file ?? dataURLtoFile(capturedImage, `mission-${id}-${Date.now()}.jpg`);
      const coords = uploadedPhoto ? { lat: uploadedPhoto.lat, lng: uploadedPhoto.lng } : userLocation;

      const formData = new FormData();
      formData.append('missionId', mission._id);
      formData.append('descriptionPub', description.trim());
      formData.append('image', imageFile);
      if (coords) {
        formData.append('lat', coords.lat.toString());
        formData.append('lng', coords.lng.toString());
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
        {/* Con foto (de la cámara o del dispositivo) se muestra siempre, aunque la cámara no esté activa */}
        {capturedImage ? (
          <div className="relative h-full w-full">
            <img
              src={capturedImage}
              alt={`Tu foto para la misión ${mission.title}`}
              // La foto del dispositivo se ve entera; la de la cámara llena el visor como antes
              className={cn('absolute top-0 left-0 h-full w-full', uploadedPhoto ? 'object-contain' : 'object-cover')}
            />
            {/* Botón para repetir la foto */}
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw size={16} />}
              onClick={handleRetakePhoto}
              className="absolute right-3 bottom-3"
            >
              {uploadedPhoto ? 'Cambiar Foto' : 'Repetir Foto'}
            </Button>
          </div>
        ) : !cameraActive ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
            {cameraError ? (
              <Notice tone="error" title="No hay acceso a la cámara" className="max-w-xs text-left">
                <p>Permite el acceso a la cámara en tu navegador o sube una foto del dispositivo.</p>
                <p className="mt-1 text-xs">{cameraError}</p>
              </Notice>
            ) : (
              <Button size="lg" icon={<Camera size={20} />} onClick={() => setCameraActive(true)}>
                Toca para activar la cámara
              </Button>
            )}
          </div>
        ) : (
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
          {/* Indicador de Rango GPS (en vivo; con una foto de la galería cuenta la ubicación de la foto) */}
          {distance !== null && !uploadedPhoto && (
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

            {/* Obturador en el centro y, a su izquierda, la galería (como en las apps de cámara) */}
            <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center">
              {/* Alternativa: subir una foto del dispositivo hecha en el lugar de la misión */}
              <div className="flex justify-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_PHOTO_TYPES.join(',')}
                  aria-label="Elegir una foto del dispositivo"
                  onChange={handlePhotoSelected}
                  hidden
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={checkingPhoto}
                  aria-busy={checkingPhoto || undefined}
                  className="flex flex-col items-center gap-1 rounded-control px-2 py-1 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted disabled:opacity-60"
                >
                  <span className="flex size-11 items-center justify-center rounded-pill border border-line-strong bg-surface">
                    {checkingPhoto ? <Spinner size={18} /> : <ImagePlus size={20} />}
                  </span>
                  Subir foto
                  <span className="sr-only"> del dispositivo</span>
                </button>
              </div>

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
            </div>

            <p className="mt-1.5 text-center text-xs text-ink-muted">
              {!cameraActive && 'Activa la cámara para hacer la foto o '}
              {cameraActive ? 'También puedes subir' : 'sube'} una hecha aquí en los últimos {MAX_PHOTO_AGE_DAYS} días.
            </p>
            {photoError && (
              <Notice tone="error" role="alert" className="mt-2">
                {photoError}
              </Notice>
            )}
          </div>
        ) : (
          /* Formulario de Reseña tras tomar la foto */
          <div className="mx-auto grid max-w-md grid-cols-1 animate-fade-in gap-3">
            {uploadError && (
              <Notice tone="error" role="alert">
                {uploadError}
              </Notice>
            )}
            {uploadedPhoto && (
              <Notice tone="success">
                Foto verificada: hecha el{' '}
                {uploadedPhoto.takenAt.toLocaleString('es-ES', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}{' '}
                a {uploadedPhoto.distance.toLocaleString('es-ES')} m del punto de la misión.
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
