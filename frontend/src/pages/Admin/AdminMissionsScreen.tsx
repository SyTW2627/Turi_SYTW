import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Plus, Pencil, Trash2, MapPin, Save, X, ArrowLeft } from 'lucide-react';
import {
  setMissions,
  addMission,
  updateMissionInStore,
  deleteMissionFromStore,
  type IMission,
} from '../../store/slices/missionsSlice';
import type { RootState, AppDispatch } from '../../store';

// Componente auxiliar para capturar clics en el mapa
const LocationPicker = ({
  onSelectLocation,
}: {
  onSelectLocation: (lat: number, lng: number) => void;
}) => {
  useMapEvents({
    click(e) {
      onSelectLocation(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

const INITIAL_FORM = {
  title: '',
  description: '',
  category: 'Naturaleza',
  municipality: '',
  lat: 28.2916, // Centro aproximado de Tenerife
  lng: -16.6291,
  validationRadiusMeters: 50,
  xpReward: 100,
  coinReward: 50,
};

export const AdminMissionsScreen = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const missions = useSelector((state: RootState) => state.missions.items);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [missionToDelete, setMissionToDelete] = useState<{ id: string; title: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  // Cargar misiones si el store está vacío
  useEffect(() => {
    if (missions.length === 0) {
      axios
        .get<IMission[]>('/api/missions')
        .then((res) => dispatch(setMissions(res.data)))
        .catch((err) => console.error('Error cargando misiones:', err));
    }
  }, [dispatch, missions.length]);

  const handleSelectLocation = (lat: number, lng: number) => {
    setForm((prev) => ({
      ...prev,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    }));
  };

  const handleEditClick = (mission: IMission) => {
    setEditingId(mission._id);
    setForm({
      title: mission.title,
      description: mission.description,
      category: mission.category,
      municipality: mission.municipality,
      lng: mission.location.coordinates[0], // GeoJSON: [lng, lat]
      lat: mission.location.coordinates[1],
      validationRadiusMeters: mission.validationRadiusMeters,
      xpReward: mission.xpReward,
      coinReward: mission.coinReward,
    });
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    const payload = {
      title: form.title,
      description: form.description,
      category: form.category,
      municipality: form.municipality,
      location: {
        type: 'Point' as const,
        coordinates: [Number(form.lng), Number(form.lat)], // GeoJSON: [longitud, latitud]
      },
      validationRadiusMeters: Number(form.validationRadiusMeters),
      xpReward: Number(form.xpReward),
      coinReward: Number(form.coinReward),
    };

    try {
      if (editingId) {
        const res = await axios.put<IMission>(`/api/missions/${editingId}`, payload, {
          withCredentials: true,
        });
        dispatch(updateMissionInStore(res.data));
        setFeedback({ type: 'ok', msg: 'Misión actualizada correctamente.' });
      } else {
        const res = await axios.post<IMission>('/api/missions', payload, {
          withCredentials: true,
        });
        dispatch(addMission(res.data));
        setFeedback({ type: 'ok', msg: 'Misión creada correctamente.' });
      }
      setEditingId(null);
      setForm(INITIAL_FORM);
    } catch (err) {
      console.error('Error guardando misión:', err);
      setFeedback({ type: 'err', msg: 'Error al guardar la misión. Verifica tus permisos.' });
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!missionToDelete) return;

    try {
      await axios.delete(`/api/missions/${missionToDelete.id}`, { withCredentials: true });
      dispatch(deleteMissionFromStore(missionToDelete.id));
      if (editingId === missionToDelete.id) handleCancelEdit();
      setFeedback({ type: 'ok', msg: 'Misión eliminada.' });
    } catch (err) {
      console.error('Error eliminando misión:', err);
      setFeedback({ type: 'err', msg: 'No se pudo eliminar la misión.' });
    } finally {
      setMissionToDelete(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-24 p-5 max-w-5xl mx-auto">
      <div className="mb-6">
        <button
          onClick={() => navigate('/misiones')}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-900 mb-3 transition-colors"
        >
          <ArrowLeft size={18} />
          Volver a Misiones
        </button>

        <h1 className="text-2xl font-extrabold text-slate-900">Panel de Administración</h1>
        <p className="text-sm text-slate-500">
          Haz clic en el mapa para situar una misión o selecciona una existente para editarla.
        </p>
      </div>

      {feedback && (
        <div
          className={`mb-4 p-3 rounded-xl text-sm font-semibold ${
            feedback.type === 'ok'
              ? 'bg-green-100 text-green-800'
              : 'bg-red-100 text-red-800'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Mapa + Formulario */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Mapa interactivo */}
        <div className="bg-white p-3 rounded-3xl shadow-sm border border-slate-200 h-[380px] overflow-hidden">
          <MapContainer
            center={[form.lat, form.lng]}
            zoom={10}
            className="w-full h-full rounded-2xl z-0"
          >
            <TileLayer
              attribution="© OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <LocationPicker onSelectLocation={handleSelectLocation} />

            {/* Marcador de la misión actual en el formulario */}
            <Marker position={[form.lat, form.lng]} />
            <Circle
              center={[form.lat, form.lng]}
              radius={Number(form.validationRadiusMeters) || 50}
              pathOptions={{ color: '#16a34a', fillColor: '#22c55e', fillOpacity: 0.2 }}
            />
          </MapContainer>
        </div>

        {/* Formulario CRUD */}
        <form
          onSubmit={handleSubmit}
          className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 flex flex-col gap-3"
        >
          <div className="flex justify-between items-center mb-1">
            <h2 className="font-extrabold text-lg text-slate-800">
              {editingId ? 'Editar Misión' : 'Nueva Misión'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="text-xs flex items-center gap-1 text-slate-500 hover:text-slate-800"
              >
                <X size={14} /> Cancelar
              </button>
            )}
          </div>

          <input
            type="text"
            placeholder="Título de la misión"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
          />

          <textarea
            placeholder="Descripción del reto..."
            required
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
          />

          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-white outline-none focus:border-green-500"
            >
              <option value="Naturaleza">Naturaleza</option>
              <option value="Guachinches">Guachinches</option>
              <option value="Gastronomía">Gastronomía</option>
              <option value="Cultura">Cultura</option>
            </select>

            <input
              type="text"
              placeholder="Municipio (ej. La Orotava)"
              required
              value={form.municipality}
              onChange={(e) => setForm({ ...form, municipality: e.target.value })}
              className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-500">Latitud</label>
              <input
                type="number"
                step="any"
                required
                value={form.lat}
                onChange={(e) => setForm({ ...form, lat: Number(e.target.value) })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500">Longitud</label>
              <input
                type="number"
                step="any"
                required
                value={form.lng}
                onChange={(e) => setForm({ ...form, lng: Number(e.target.value) })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-500">Radio (m)</label>
              <input
                type="number"
                min={10}
                required
                value={form.validationRadiusMeters}
                onChange={(e) =>
                  setForm({ ...form, validationRadiusMeters: Number(e.target.value) })
                }
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500">XP</label>
              <input
                type="number"
                min={0}
                required
                value={form.xpReward}
                onChange={(e) => setForm({ ...form, xpReward: Number(e.target.value) })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500">Monedas</label>
              <input
                type="number"
                min={0}
                required
                value={form.coinReward}
                onChange={(e) => setForm({ ...form, coinReward: Number(e.target.value) })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {editingId ? <Save size={18} /> : <Plus size={18} />}
            {loading ? 'Guardando...' : editingId ? 'Guardar Cambios' : 'Crear Misión'}
          </button>
        </form>
      </div>

      {/* Listado de misiones existentes */}
      <h2 className="font-extrabold text-lg text-slate-800 mb-3">
        Misiones activas ({missions.length})
      </h2>
      <div className="flex flex-col gap-3">
        {missions.map((mission) => (
          <div
            key={mission._id}
            className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <h3 className="font-bold text-slate-800 truncate">{mission.title}</h3>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <MapPin size={12} /> {mission.municipality} · {mission.category} · +{mission.xpReward} XP · 🪙 {mission.coinReward}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleEditClick(mission)}
                className="p-2 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                title="Editar misión"
              >
                <Pencil size={16} />
              </button>
              <button
                type="button"
                onClick={() => setMissionToDelete({ id: mission._id, title: mission.title })}
                className="p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                title="Eliminar misión"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal de confirmación de borrado */}
      {missionToDelete && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-xl">
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Eliminar misión</h3>
            <p className="text-sm text-slate-500 mb-6">
              ¿Seguro que quieres eliminar{' '}
              <span className="font-bold text-slate-800">"{missionToDelete.title}"</span>? Esta
              acción no se puede deshacer.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setMissionToDelete(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl transition-colors"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};