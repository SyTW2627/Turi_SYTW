import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowLeft, MapPin, MousePointerClick, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import {
  setMissions,
  addMission,
  updateMissionInStore,
  deleteMissionFromStore,
  type IMission,
} from '../../store/slices/missionsSlice';
import type { RootState, AppDispatch } from '../../store';
import { cn } from '../../components/ui/cn';
import { Button, IconButton } from '../../components/ui/button';
import { Field, Input, Select, Textarea } from '../../components/ui/field';
import { cardClass } from '../../components/ui/card';
import { CoinBadge, XpBadge } from '../../components/ui/badge';
import { CategoryLabel } from '../../components/ui/category';
import { EmptyState, Notice } from '../../components/ui/feedback';
import { Modal } from '../../components/ui/modal';
import { PageContainer, PageHeader } from '../../components/ui/page';
import { getPinIcon } from '../../components/missionPin';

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

/** Color del radio de validación (primary del tema claro: Leaflet no lee variables CSS). */
const RADIUS_COLOR = '#1d5e3c';

export const AdminMissionsScreen = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const missions = useSelector((state: RootState) => state.missions.items);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [missionToDelete, setMissionToDelete] = useState<{ id: string; title: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // `where` coloca el aviso junto a la acción que lo provocó: el formulario o el listado
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string; where: 'form' | 'list' } | null>(null);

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
        setFeedback({ type: 'ok', msg: 'Misión actualizada correctamente.', where: 'form' });
      } else {
        const res = await axios.post<IMission>('/api/missions', payload, {
          withCredentials: true,
        });
        dispatch(addMission(res.data));
        setFeedback({ type: 'ok', msg: 'Misión creada correctamente.', where: 'form' });
      }
      setEditingId(null);
      setForm(INITIAL_FORM);
    } catch (err) {
      console.error('Error guardando misión:', err);
      setFeedback({ type: 'err', msg: 'Error al guardar la misión. Verifica tus permisos.', where: 'form' });
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!missionToDelete) return;

    try {
      setDeleting(true);
      await axios.delete(`/api/missions/${missionToDelete.id}`, { withCredentials: true });
      dispatch(deleteMissionFromStore(missionToDelete.id));
      if (editingId === missionToDelete.id) handleCancelEdit();
      setFeedback({ type: 'ok', msg: 'Misión eliminada.', where: 'list' });
    } catch (err) {
      console.error('Error eliminando misión:', err);
      setFeedback({ type: 'err', msg: 'No se pudo eliminar la misión.', where: 'list' });
    } finally {
      setDeleting(false);
      setMissionToDelete(null);
    }
  };

  const renderFeedback = (where: 'form' | 'list') =>
    feedback?.where === where && (
      <Notice tone={feedback.type === 'ok' ? 'success' : 'error'} role={feedback.type === 'ok' ? 'status' : 'alert'}>
        {feedback.msg}
      </Notice>
    );

  return (
    <PageContainer width="lg" className="grid grid-cols-1 gap-6">
      <div>
        <Button variant="ghost" size="sm" icon={<ArrowLeft size={18} />} onClick={() => navigate('/misiones')} className="-ml-3 mb-2">
          Volver a Misiones
        </Button>
        <PageHeader
          title="Panel de Administración"
          description="Haz clic en el mapa para situar una misión o selecciona una existente para editarla."
        />
      </div>

      {/* Mapa + Formulario */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Mapa interactivo */}
        <section aria-label="Ubicación de la misión" className={cn(cardClass(), 'flex flex-col overflow-hidden lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start')}>
          <div className="h-80 sm:h-96">
            <MapContainer center={[form.lat, form.lng]} zoom={10} className="z-0 h-full w-full">
              <TileLayer
                attribution="© OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <LocationPicker onSelectLocation={handleSelectLocation} />

              {/* Marcador de la misión actual en el formulario */}
              <Marker position={[form.lat, form.lng]} icon={getPinIcon(form.category)} />
              <Circle
                center={[form.lat, form.lng]}
                radius={Number(form.validationRadiusMeters) || 50}
                pathOptions={{ color: RADIUS_COLOR, fillColor: RADIUS_COLOR, fillOpacity: 0.15, weight: 2 }}
              />
            </MapContainer>
          </div>
          <p className="flex items-center gap-2 border-t border-line px-4 py-3 text-sm text-ink-muted">
            <MousePointerClick size={16} className="shrink-0" />
            Haz clic en el mapa para mover el pin. El círculo es el radio de validación.
          </p>
        </section>

        {/* Formulario CRUD */}
        <form onSubmit={handleSubmit} className={cn(cardClass(), 'grid grid-cols-1 gap-4 p-5 sm:p-6', editingId && 'ring-2 ring-primary')}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">{editingId ? 'Editar Misión' : 'Nueva Misión'}</h2>
            {editingId && (
              <Button variant="ghost" size="sm" icon={<X size={16} />} onClick={handleCancelEdit} className="-mr-2">
                Cancelar
              </Button>
            )}
          </div>

          <Field label="Título">
            <Input
              type="text"
              placeholder="Título de la misión"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </Field>

          <Field label="Descripción">
            <Textarea
              placeholder="Descripción del reto..."
              required
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
            <Field label="Categoría">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="Naturaleza">Naturaleza</option>
                <option value="Guachinches">Guachinches</option>
                <option value="Gastronomía">Gastronomía</option>
                <option value="Cultura">Cultura</option>
              </Select>
            </Field>

            <Field label="Municipio">
              <Input
                type="text"
                placeholder="Municipio (ej. La Orotava)"
                required
                value={form.municipality}
                onChange={(e) => setForm({ ...form, municipality: e.target.value })}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Latitud">
              <Input
                type="number"
                step="any"
                required
                value={form.lat}
                onChange={(e) => setForm({ ...form, lat: Number(e.target.value) })}
                className="tabular-nums"
              />
            </Field>
            <Field label="Longitud">
              <Input
                type="number"
                step="any"
                required
                value={form.lng}
                onChange={(e) => setForm({ ...form, lng: Number(e.target.value) })}
                className="tabular-nums"
              />
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Radio (m)">
              <Input
                type="number"
                min={10}
                required
                value={form.validationRadiusMeters}
                onChange={(e) =>
                  setForm({ ...form, validationRadiusMeters: Number(e.target.value) })
                }
              />
            </Field>
            <Field label="XP">
              <Input
                type="number"
                min={0}
                required
                value={form.xpReward}
                onChange={(e) => setForm({ ...form, xpReward: Number(e.target.value) })}
              />
            </Field>
            <Field label="Monedas">
              <Input
                type="number"
                min={0}
                required
                value={form.coinReward}
                onChange={(e) => setForm({ ...form, coinReward: Number(e.target.value) })}
              />
            </Field>
          </div>

          {renderFeedback('form')}

          <Button
            type="submit"
            fullWidth
            loading={loading}
            icon={editingId ? <Save size={18} /> : <Plus size={18} />}
            className="mt-1"
          >
            {loading ? 'Guardando...' : editingId ? 'Guardar Cambios' : 'Crear Misión'}
          </Button>
        </form>
      </div>

      {/* Listado de misiones existentes */}
      <section aria-labelledby="misiones-activas" className="grid grid-cols-1 gap-3">
        <h2 id="misiones-activas" className="text-lg font-bold">
          Misiones activas ({missions.length})
        </h2>

        {renderFeedback('list')}

        {missions.length === 0 ? (
          <EmptyState
            icon={<MapPin />}
            title="Aún no hay misiones"
            description="Crea la primera con el formulario de arriba."
            headingLevel={3}
          />
        ) : (
          <ul className="grid grid-cols-1 gap-3">
            {missions.map((mission) => (
              <li key={mission._id}>
                {/* Estructura card > div > h3: el e2e localiza los botones desde el h3 */}
                <div
                  className={cn(
                    cardClass(),
                    'flex items-center justify-between gap-4 p-4',
                    editingId === mission._id && 'ring-2 ring-primary',
                  )}
                >
                  <div className="min-w-0">
                    <CategoryLabel category={mission.category} />
                    <h3 className="line-clamp-2 font-bold leading-snug">{mission.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <span className="flex items-center gap-1 text-sm text-ink-muted">
                        <MapPin size={14} className="shrink-0" />
                        {mission.municipality}
                      </span>
                      <span className="flex gap-1.5">
                        <XpBadge value={mission.xpReward} />
                        <CoinBadge value={mission.coinReward} />
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <IconButton
                      label={`Editar ${mission.title}`}
                      title="Editar misión"
                      icon={<Pencil size={18} />}
                      onClick={() => handleEditClick(mission)}
                    />
                    <IconButton
                      label={`Eliminar ${mission.title}`}
                      title="Eliminar misión"
                      icon={<Trash2 size={18} />}
                      onClick={() => setMissionToDelete({ id: mission._id, title: mission.title })}
                      className="text-danger"
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Modal de confirmación de borrado */}
      <Modal
        open={Boolean(missionToDelete)}
        onClose={() => setMissionToDelete(null)}
        dismissible={!deleting}
        size="sm"
        title="Eliminar misión"
        description={
          missionToDelete && (
            <>
              ¿Seguro que quieres eliminar «<strong className="font-semibold text-ink">{missionToDelete.title}</strong>»? Esta
              acción no se puede deshacer.
            </>
          )
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setMissionToDelete(null)} disabled={deleting}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={confirmDelete} loading={deleting}>
              Eliminar
            </Button>
          </>
        }
      />
    </PageContainer>
  );
};
