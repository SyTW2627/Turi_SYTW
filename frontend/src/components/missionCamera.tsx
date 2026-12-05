import { useState, useRef, useEffect, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, X, CheckCircle, AlertCircle, RefreshCw, Send, Loader2, Sparkles } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import axios from 'axios';
import { updateCoins } from '../store/slices/authSlice.js';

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
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [description, setDescription] = useState<string>('');
  const [rewardModal, setRewardModal] = useState<any | null>(null);

  // Obtener misión desde el backend usando el ID de la URL
  useEffect(() => {
    const fetchMission = async () => {
      try {
        const response = await axios.get(`/api/missions/${id}`);
        setMission(response.data);
      } catch (error) {
        console.error('Error cargando la misión:', error);
        alert('No se pudo cargar la misión');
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
        alert('Bloqueo de cámara: ' + err.name + ' - ' + err.message);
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
      alert('Por favor añade una breve descripción o reseña sobre tu misión.');
      return;
    }

    try {
      setSubmitting(true);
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
      alert(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !mission) {
    return (
      <div className="h-full w-full bg-slate-950 flex items-center justify-center text-white">
        Cargando misión...
      </div>
    );
  }

  return (
    <div className="h-[100dvh] w-full bg-slate-950 flex flex-col relative overflow-hidden text-white z-50 font-sans">
      {/* Top Header */}
      <div className="absolute top-0 w-full p-6 flex items-center justify-between z-10 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
        <button onClick={() => navigate('/mapa')} aria-label="Volver al mapa" className="bg-white/20 p-2 rounded-full backdrop-blur-md hover:bg-white/30 transition-colors">
          <X size={24} />
        </button>
        <div className="text-center">
          <p className="text-emerald-400 text-[10px] font-extrabold tracking-widest uppercase flex items-center justify-center gap-1">
            <Sparkles size={12} /> Verificación Geoespacial
          </p>
          <h2 className="text-lg font-bold line-clamp-1">{mission.title}</h2>
        </div>
        <div className="w-10"></div>
      </div>

      {/* Visor de Cámara o Previsualización */}
      <div className="flex-auto relative rounded-b-3xl overflow-hidden shadow-2xl min-h-[40vh]">
        {!cameraActive ? (
          <div className="h-full w-full flex items-center justify-center bg-slate-900 p-6">
            <button
              onClick={() => setCameraActive(true)}
              className="bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold py-3.5 px-6 rounded-full flex items-center gap-2 shadow-lg transition-transform active:scale-95"
            >
              <Camera size={20} />
              Toca para activar la cámara
            </button>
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
              alt="Captura"
              className="absolute top-0 left-0 h-full w-full object-cover"
            />
            {/* Botón para repetir la foto */}
            <button
              onClick={handleRetakePhoto}
              className="absolute bottom-4 right-4 bg-slate-900/80 backdrop-blur-md text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-md border border-white/10 hover:bg-slate-900"
            >
              <RefreshCw size={14} /> Repetir Foto
            </button>
          </div>
        )}

        {/* Panel de prueba GPS (Desarrollo) */}
        <div className="absolute top-24 left-4 bg-black/60 backdrop-blur-md p-2.5 rounded-xl font-mono text-[11px] z-20 border border-white/10">
          <p>{userLocation ? `${userLocation.lat.toFixed(4)}° N` : 'Buscando GPS...'}</p>
          <p>{userLocation ? `${userLocation.lng.toFixed(4)}° W` : '...'}</p>
          {/* Simular ubicación solo en desarrollo: en producción permitiría completar misiones desde cualquier sitio */}
          {import.meta.env.DEV && (
            <div className="mt-2 flex gap-1.5">
              <button
                onClick={() => simularUbicacion('lejos')}
                className="bg-red-500/80 text-white px-2 py-0.5 rounded text-[10px] font-bold"
              >
                Lejos
              </button>
              <button
                onClick={() => simularUbicacion('cerca')}
                className="bg-emerald-500/80 text-white px-2 py-0.5 rounded text-[10px] font-bold"
              >
                Cerca
              </button>
            </div>
          )}
        </div>

        {/* Indicador de Rango GPS */}
        {distance !== null && (
          <div
            className={`absolute top-24 right-4 backdrop-blur-md px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 z-20 border ${
              isWithinRadius ? 'bg-emerald-500/80 border-emerald-400' : 'bg-red-500/80 border-red-400'
            }`}
          >
            {isWithinRadius ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
            {isWithinRadius ? 'RADIO OK' : 'FUERA DE ZONA'}
          </div>
        )}
      </div>

      {/* Contenedor Inferior: Disparo o Reseña */}
      <div className="bg-slate-900 p-5 pb-8 rounded-t-3xl -mt-6 relative z-10 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] border-t border-slate-800">
        {!capturedImage ? (
          <>
            <div className="text-center mb-4">
              <p className="text-slate-400 text-xs mb-1">Distancia al punto de interés</p>
              {distance !== null ? (
                <p className={`text-base font-extrabold ${isWithinRadius ? 'text-emerald-400' : 'text-red-400'}`}>
                  {distance} metros {isWithinRadius ? '(Ubicación Verificada)' : '(Acércate más)'}
                </p>
              ) : (
                <p className="text-slate-400 text-xs">Calculando posición...</p>
              )}
              <div className="w-full bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    isWithinRadius ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  style={{
                    width: distance
                      ? `${Math.max(0, 100 - (distance / mission.validationRadiusMeters) * 100)}%`
                      : '0%',
                  }}
                ></div>
              </div>
            </div>

            <div className="flex justify-between items-center bg-slate-800/60 p-3.5 rounded-2xl mb-5 border border-slate-700/50">
              <span className="text-slate-300 text-xs font-semibold">Recompensas de la misión:</span>
              <div className="flex gap-2">
                <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-xs font-extrabold">
                  +{mission.xpReward} XP
                </span>
                <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2.5 py-0.5 rounded-full text-xs font-extrabold">
                  +{mission.coinReward || mission.coinsReward || 25} 🪙
                </span>
              </div>
            </div>

            {/* Botón Obturador de la Cámara */}
            <div className="flex justify-center mb-2">
              <button
                onClick={captureImage}
                disabled={!isWithinRadius || !cameraActive}
                className={`w-18 h-18 rounded-full border-4 flex items-center justify-center transition-all ${
                  isWithinRadius && cameraActive
                    ? 'border-emerald-400 bg-emerald-400/20 active:scale-95 cursor-pointer'
                    : 'border-slate-700 bg-slate-800 opacity-40 cursor-not-allowed'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-full ${
                    isWithinRadius && cameraActive ? 'bg-white' : 'bg-slate-600'
                  }`}
                ></div>
              </button>
            </div>
          </>
        ) : (
          /* Formulario de Reseña tras tomar la foto */
          <div className="space-y-3 animate-in fade-in duration-200">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Añade una reseña para el Muro Guanche:
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="¡Cuéntale a la comunidad qué tal estuvo tu experiencia en este lugar!"
                rows={3}
                className="w-full bg-slate-800/90 border border-slate-700 rounded-2xl p-3 text-xs text-white placeholder-slate-400 outline-none focus:ring-2 focus:ring-emerald-500 resize-none font-medium"
              />
            </div>

            <button
              onClick={handleUploadPublication}
              disabled={submitting || !description.trim()}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold py-3.5 rounded-2xl flex items-center justify-center gap-2 disabled:bg-slate-700 disabled:text-slate-400 transition-all text-xs shadow-lg"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Subiendo a Cloudinary...
                </>
              ) : (
                <>
                  <Send size={16} /> Publicar y Reclamar +{mission.xpReward} XP
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Modal de Recompensas (Celebración) */}
      {rewardModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[100] flex justify-center items-center p-4">
          <div className="bg-white text-slate-900 rounded-[32px] p-6 max-w-sm w-full text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-amber-100 text-amber-500 rounded-full flex items-center justify-center mx-auto text-2xl shadow-inner">
              🏆
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-800">¡Misión Cumplida!</h2>
              <p className="text-xs text-slate-500 mt-1">Tu verificación ha sido publicada en el Muro Guanche.</p>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex justify-center gap-3">
              <span className="bg-purple-100 text-purple-700 text-xs font-extrabold px-3 py-1.5 rounded-xl">
                +{rewardModal.xpAdded || mission.xpReward} XP
              </span>
              <span className="bg-amber-100 text-amber-700 text-xs font-extrabold px-3 py-1.5 rounded-xl">
                +{rewardModal.coinsAdded || 25} 🪙
              </span>
            </div>

            {rewardModal.leveledUp && (
              <div className="bg-green-50 border border-green-200 p-3 rounded-2xl text-green-700 font-extrabold text-xs animate-bounce">
                ¡HAS SUBIDO AL NIVEL {rewardModal.newLevel}! ({rewardModal.rankName})
              </div>
            )}

            <button
              onClick={() => navigate('/comunidad')}
              className="w-full bg-[#1a1f36] hover:bg-slate-800 text-white font-extrabold py-3.5 rounded-2xl text-xs transition-colors"
            >
              Ver en el Muro Guanche
            </button>
          </div>
        </div>
      )}
    </div>
  );
}