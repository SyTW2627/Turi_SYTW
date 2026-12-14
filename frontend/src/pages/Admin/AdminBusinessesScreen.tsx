import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Loader2, MapPin, Pencil, Plus, Search, Store, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/button';
import { EmptyState, Notice } from '../../components/ui/feedback';
import { Field, Input } from '../../components/ui/field';
import { Modal } from '../../components/ui/modal';
import { PageHeader } from '../../components/ui/page';
import { Table, TBody, TD, TH, THead, TR } from '../../components/ui/table';

interface BusinessItem {
  _id: string;
  name: string;
  cif: string;
  municipality: string;
  address: string;
  totalScannedCoupons?: number;
}

const INITIAL_FORM = {
  name: '',
  cif: '',
  municipality: '',
  address: '',
};

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ message?: string }>(err) && err.response?.data?.message) {
    return err.response.data.message;
  }
  return fallback;
};

export const AdminBusinessesScreen = () => {
  const [businesses, setBusinesses] = useState<BusinessItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBiz, setEditingBiz] = useState<BusinessItem | null>(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [bizToDelete, setBizToDelete] = useState<BusinessItem | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const loadBusinesses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get<{ success: boolean; data: BusinessItem[] }>('/api/admin/businesses');
      setBusinesses(res.data.data);
    } catch (err) {
      setFeedback({ type: 'err', msg: getErrorMessage(err, 'No se pudieron cargar los comercios.') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBusinesses();
  }, [loadBusinesses]);

  const filteredBusinesses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return businesses;
    return businesses.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.cif.toLowerCase().includes(q) ||
        b.municipality.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q),
    );
  }, [businesses, search]);

  const openCreateModal = () => {
    setEditingBiz(null);
    setForm(INITIAL_FORM);
    setFeedback(null);
    setModalOpen(true);
  };

  const openEditModal = (biz: BusinessItem) => {
    setEditingBiz(biz);
    setForm({
      name: biz.name,
      cif: biz.cif ?? '',
      municipality: biz.municipality,
      address: biz.address,
    });
    setFeedback(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      if (editingBiz) {
        await axios.put(`/api/admin/businesses/${editingBiz._id}`, form);
        setFeedback({ type: 'ok', msg: 'Comercio actualizado correctamente.' });
      } else {
        await axios.post('/api/admin/businesses', form);
        setFeedback({ type: 'ok', msg: 'Comercio creado correctamente.' });
      }
      setModalOpen(false);
      await loadBusinesses();
    } catch (err) {
      setFeedback({ type: 'err', msg: getErrorMessage(err, 'No se pudo guardar el comercio.') });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!bizToDelete) return;
    try {
      setDeleting(true);
      await axios.delete(`/api/admin/businesses/${bizToDelete._id}`);
      setFeedback({ type: 'ok', msg: `Comercio «${bizToDelete.name}» eliminado.` });
      setBizToDelete(null);
      await loadBusinesses();
    } catch (err) {
      setFeedback({ type: 'err', msg: getErrorMessage(err, 'No se pudo eliminar el comercio.') });
      setBizToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Gestión de Empresas"
          description="Da de alta, edita o elimina los comercios locales adheridos a Turi."
        />
        <Button icon={<Plus size={18} />} onClick={openCreateModal}>
          Nueva empresa
        </Button>
      </div>

      <div className="relative max-w-xl">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
        <Input
          type="search"
          placeholder="Buscar por nombre, CIF, municipio o dirección..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {feedback && (
        <Notice tone={feedback.type === 'ok' ? 'success' : 'error'} role={feedback.type === 'ok' ? 'status' : 'alert'}>
          {feedback.msg}
        </Notice>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-ink-muted">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Cargando empresas...</span>
        </div>
      ) : filteredBusinesses.length === 0 ? (
        <EmptyState
          icon={<Store />}
          title="No hay comercios que mostrar"
          description="Crea la primera empresa adherida con el botón superior."
          headingLevel={2}
        />
      ) : (
        <Table caption="Listado de empresas adheridas">
          <THead>
            <TR>
              <TH>Empresa</TH>
              <TH>CIF</TH>
              <TH>Municipio</TH>
              <TH>Dirección</TH>
              <TH className="text-right">Cupones validados</TH>
              <TH className="text-right">Acciones</TH>
            </TR>
          </THead>
          <TBody>
            {filteredBusinesses.map((biz) => (
              <TR key={biz._id}>
                <TD className="font-semibold">{biz.name}</TD>
                <TD className="font-mono text-xs text-ink-muted">{biz.cif}</TD>
                <TD>
                  <span className="inline-flex items-center gap-1 text-ink-muted">
                    <MapPin size={14} className="shrink-0" />
                    {biz.municipality}
                  </span>
                </TD>
                <TD className="text-ink-muted">{biz.address}</TD>
                <TD className="text-right font-semibold tabular-nums">{biz.totalScannedCoupons ?? 0}</TD>
                <TD className="text-right">
                  <div className="inline-flex items-center gap-1">
                    <IconButton
                      label={`Editar ${biz.name}`}
                      title="Editar empresa"
                      icon={<Pencil size={17} />}
                      onClick={() => openEditModal(biz)}
                    />
                    <IconButton
                      label={`Eliminar ${biz.name}`}
                      title="Eliminar empresa"
                      icon={<Trash2 size={17} />}
                      onClick={() => setBizToDelete(biz)}
                      className="text-danger"
                    />
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}

      {/* Modal Crear / Editar */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        dismissible={!saving}
        title={editingBiz ? `Editar empresa: ${editingBiz.name}` : 'Nueva empresa'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" form="admin-business-form" loading={saving}>
              {editingBiz ? 'Guardar cambios' : 'Crear empresa'}
            </Button>
          </>
        }
      >
        <form id="admin-business-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
          <Field label="Nombre del comercio">
            <Input
              required
              placeholder="Ej. Guachinche El Cubano"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="CIF">
              <Input
                required
                placeholder="B12345678"
                value={form.cif}
                onChange={(e) => setForm({ ...form, cif: e.target.value })}
              />
            </Field>
            <Field label="Municipio">
              <Input
                required
                placeholder="La Orotava"
                value={form.municipality}
                onChange={(e) => setForm({ ...form, municipality: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Dirección">
            <Input
              required
              placeholder="Calle, número..."
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </Field>
        </form>
      </Modal>

      {/* Modal Confirmación Borrado */}
      <Modal
        open={Boolean(bizToDelete)}
        onClose={() => setBizToDelete(null)}
        dismissible={!deleting}
        size="sm"
        title="Eliminar empresa"
        description={
          bizToDelete && (
            <>
              ¿Seguro que quieres eliminar «<strong className="font-semibold text-ink">{bizToDelete.name}</strong>»?
              También se eliminarán sus recompensas y se desvincularán sus usuarios asociados.
            </>
          )
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setBizToDelete(null)} disabled={deleting}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={confirmDelete} loading={deleting}>
              Eliminar
            </Button>
          </>
        }
      />
    </div>
  );
};