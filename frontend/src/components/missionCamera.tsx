import { useState, useRef, useEffect, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, X, MapPin, CheckCircle, AlertCircle } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { updateCoins } from '../store/slices/authSlice.js';
import type { RootState } from '../store';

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
  const { userId } = useSelector((state: RootState) => state.auth);

  // Estados para manejar la ubicación del usuario, la distancia a la misión y la imagen capturada
  const [mission, setMission] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  // Obtener misión desde el backend usando el ID de la URL
  useEffect(() => {
    const fetchMission = async () => {
      try {
        const response = await axios.get(`/api/missions/${id}`);
        setMission(response.data);
      } catch (error) {
        console.error('Error cargando la misión:', error);
        alert('No se pudo cargar la misión');
        navigate('/'); // Devuelve al mapa si hay error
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

      // TODO: Logica de cola offline
    }
  }, [webcamRef]);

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

    const currentUserId = userId || localStorage.getItem('userId');
    if (!currentUserId) {
      alert('Debes iniciar sesión para recibir recompensas.');
      return;
    }

    try {
      setSubmitting(true);
      const response = await axios.post(`/api/missions/${id}/complete`, {
        userId: currentUserId,
        imageUrl: capturedImage,
      });

      const { reward } = response.data;
      if (reward?.totalCoins !== undefined) {
        dispatch(updateCoins(reward.totalCoins));
      }

      if (reward?.leveledUp) {
        alert(
          `🎉 ¡SUBISTE AL NIVEL ${reward.newLevel} (${reward.rankName})!\nGanaste +${reward.xpAdded} XP y +${reward.coinsAdded} monedas.`
        );
      } else {
        alert(
          `✅ ¡Misión completada!\nHas ganado +${reward.xpAdded} XP y +${reward.coinsAdded} monedas.`
        );
      }

      navigate('/');
    } catch (error) {
      console.error('Error subiendo publicación:', error);
      alert('Hubo un error al registrar la misión.');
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
    <div className="h-[100dvh] w-full bg-slate-950 flex flex-col relative overflow-hidden text-white z-50">
      <div className="absolute top-0 w-full p-6 flex items-center justify-between z-10 bg-gradient-to-b from-black/70 to-transparent">
        <button onClick={() => navigate('/')} className="bg-white/20 p-2 rounded-full backdrop-blur-md">
          <X size={24} />
        </button>
        <div className="text-center">
          <p className="text-emerald-400 text-xs font-bold tracking-widest uppercase">
            Verificación Geoespacial
          </p>
          <h2 className="text-xl font-bold">{mission.title}</h2>
        </div>
        <div className="w-10"></div>
      </div>

      <div className="flex-auto relative rounded-b-3xl overflow-hidden shadow-2xl min-h-[40vh]">
        {!cameraActive ? (
          <div className="h-full w-full flex items-center justify-center bg-slate-800">
            <button
              onClick={() => setCameraActive(true)}
              className="bg-emerald-500 text-white font-bold py-3 px-6 rounded-full flex items-center gap-2"
            >
              <Camera size={20} />
              Toca para encender cámara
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
          <img
            src={capturedImage}
            alt="Captura"
            className="absolute top-0 left-0 h-full w-full object-cover"
          />
        )}

        <div className="absolute top-24 left-4 bg-black/50 backdrop-blur-sm p-2 rounded-lg font-mono text-xs z-20">
          <p>{userLocation ? `${userLocation.lat.toFixed(4)}° N` : 'Buscando GPS...'}</p>
          <p>{userLocation ? `${userLocation.lng.toFixed(4)}° W` : '...'}</p>
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => simularUbicacion('lejos')}
              className="bg-red-500 text-white px-2 py-1 rounded"
            >
              Lejos
            </button>
            <button
              onClick={() => simularUbicacion('cerca')}
              className="bg-emerald-500 text-white px-2 py-1 rounded"
            >
              Cerca
            </button>
          </div>
        </div>

        {distance !== null && (
          <div
            className={`absolute top-24 right-4 backdrop-blur-sm px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 z-20 ${
              isWithinRadius ? 'bg-emerald-500/80' : 'bg-red-500/80'
            }`}
          >
            {isWithinRadius ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
            {isWithinRadius ? 'RADIO OK' : 'FUERA DE ZONA'}
          </div>
        )}
      </div>

      <div className="bg-slate-900 p-6 pb-8 rounded-t-3xl -mt-6 relative z-10 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
        <div className="text-center mb-6">
          <p className="text-slate-400 text-sm mb-1">Distancia al punto de interés</p>
          {distance !== null ? (
            <p className={`text-lg font-bold ${isWithinRadius ? 'text-emerald-400' : 'text-red-400'}`}>
              {distance} metros {isWithinRadius ? '(Válido)' : '(Acércate)'}
            </p>
          ) : (
            <p className="text-slate-400">Calculando...</p>
          )}
          <div className="w-full bg-slate-800 h-2 rounded-full mt-3 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                isWithinRadius ? 'bg-emerald-500' : 'bg-yellow-500'
              }`}
              style={{
                width: distance
                  ? `${Math.max(0, 100 - (distance / mission.validationRadiusMeters) * 100)}%`
                  : '0%',
              }}
            ></div>
          </div>
        </div>

        <div className="flex justify-between items-center bg-slate-800/50 p-4 rounded-2xl mb-8">
          <span className="text-slate-300">Recompensa al publicar:</span>
          <div className="flex gap-2">
            <span className="bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-sm font-bold">
              +{mission.xpReward} XP
            </span>
            <span className="bg-yellow-500/20 text-yellow-400 px-3 py-1 rounded-full text-sm font-bold">
              +{mission.coinReward} 🪙
            </span>
          </div>
        </div>

        <div className="flex justify-center mb-4">
          {!capturedImage ? (
            <button
              onClick={captureImage}
              disabled={!isWithinRadius}
              className={`w-20 h-20 rounded-full border-4 flex items-center justify-center transition-all ${
                isWithinRadius
                  ? 'border-emerald-400 bg-emerald-400/20 active:bg-emerald-400/50'
                  : 'border-slate-600 bg-slate-800 opacity-50 cursor-not-allowed'
              }`}
            >
              <div
                className={`w-14 h-14 rounded-full ${
                  isWithinRadius ? 'bg-white' : 'bg-slate-600'
                }`}
              ></div>
            </button>
          ) : (
            <button
              onClick={handleUploadPublication}
              disabled={submitting}
              className="w-full bg-emerald-500 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-emerald-600 disabled:bg-slate-600 disabled:cursor-not-allowed transition"
            >
              <MapPin size={20} />
              {submitting ? 'Enviando...' : 'Subir al Feed'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}