import { useState } from 'react';
import { Camera, X, Send, Loader2, MapPin, Sparkles, Trophy, Coins } from 'lucide-react';
import axios from 'axios';

interface CreatePublicationProps {
  mission: {
    _id: string;
    title: string;
    municipality: string;
    xpReward: number;
    coinsReward?: number;
  };
  photoBlob: Blob | File; // Foto capturada en la cámara
  onClose: () => void;
  onSuccess: (rewardData: any) => void;
}

export const CreatePublicationModal = ({
  mission,
  photoBlob,
  onClose,
  onSuccess
}: CreatePublicationProps) => {
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const previewUrl = URL.createObjectURL(photoBlob);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    try {
      setUploading(true);
      const token = localStorage.getItem('token');

      const formData = new FormData();
      formData.append('missionId', mission._id);
      formData.append('descriptionPub', description);
      
      // Convertir Blob a File si es necesario para Multer
      const imageFile = photoBlob instanceof File 
        ? photoBlob 
        : new File([photoBlob], `mission-${Date.now()}.jpg`, { type: 'image/jpeg' });
        
      formData.append('image', imageFile);

      const res = await axios.post('/api/social/publications', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });

      if (res.data.success) {
        onSuccess(res.data.reward);
      }
    } catch (error) {
      console.error('Error al subir la publicación:', error);
      alert('No se pudo publicar la misión. Inténtalo de nuevo.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex justify-center items-center p-4 font-sans">
      <div className="bg-white w-full max-w-md rounded-[32px] p-5 shadow-2xl animate-in zoom-in-95 duration-150 flex flex-col">
        {/* Cabecera */}
        <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-3">
          <div>
            <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-1.5">
              <Sparkles className="text-amber-500 fill-amber-500" size={18} /> Publicar Misión
            </h3>
            <p className="text-xs text-green-600 font-semibold flex items-center gap-1">
              <MapPin size={12} /> {mission.title} ({mission.municipality})
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 bg-slate-100 rounded-full">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Vista previa de la foto tomada */}
          <div className="relative aspect-[4/3] bg-slate-100 rounded-2xl overflow-hidden border border-slate-200">
            <img src={previewUrl} alt="Foto capturada" className="w-full h-full object-cover" />
            <div className="absolute top-3 left-3 bg-[#1a1f36]/80 backdrop-blur-sm text-white text-[10px] font-extrabold px-3 py-1 rounded-full flex items-center gap-1">
              <Camera size={12} /> GPS Verificado
            </div>
          </div>

          {/* Campo para la reseña/descripción */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1">Tu experiencia / Reseña</label>
            <textarea
              placeholder="¿Qué tal la aventura? Cuéntale a la comunidad guanche tu experiencia..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-green-500 font-medium resize-none"
            />
          </div>

          {/* Resumen de Recompensas por Publicar */}
          <div className="bg-purple-50 p-3 rounded-2xl flex justify-around items-center border border-purple-100">
            <div className="flex items-center gap-1.5 text-purple-700 font-extrabold text-xs">
              <Trophy size={16} /> +{mission.xpReward} XP
            </div>
            <div className="flex items-center gap-1.5 text-amber-600 font-extrabold text-xs">
              <Coins size={16} /> +{mission.coinsReward} Monedas
            </div>
          </div>

          {/* Botón de Enviar */}
          <button
            type="submit"
            disabled={uploading || !description.trim()}
            className="w-full bg-green-500 hover:bg-green-600 text-white text-xs font-extrabold py-3.5 rounded-2xl shadow-md flex items-center justify-center gap-2 disabled:bg-slate-300 transition-all"
          >
            {uploading ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Subiendo al Muro...
              </>
            ) : (
              <>
                <Send size={16} /> Compartir y Reclamar Recompensas
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};