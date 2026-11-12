import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { PlusCircle, Package } from 'lucide-react';

interface Reward {
  _id: string;
  title: string;
  description: string;
  costInCoins: number;
  stock: number;
  isActive: boolean;
}

export const ManageRewards: React.FC = () => {
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', costInCoins: 50, stock: 10 });

  const fetchRewards = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/admin/rewards', {
        headers: { 'X-Test-Id': '65f1a2b3c4d5e6f7a8b9c0d1', 'X-Test-Role': 'admin' }
      });
      setRewards(res.data.data);
    } catch (err) {
      console.error('Error al cargar ofertas:', err);
    }
  };

  useEffect(() => {
    fetchRewards();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:3000/api/admin/rewards', formData, {
        headers: { 'X-Test-Id': '65f1a2b3c4d5e6f7a8b9c0d1', 'X-Test-Role': 'admin' }
      });
      setShowModal(false);
      setFormData({ title: '', description: '', costInCoins: 50, stock: 10 });
      fetchRewards();
    } catch (err) {
      console.error('Error al crear oferta:', err);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Mis Recompensas y Ofertas</h1>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition font-medium"
        >
          <PlusCircle className="w-5 h-5" /> Nueva Recompensa
        </button>
      </div>

      {/* Grid de productos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rewards.map((r) => (
          <div key={r._id} className="p-4 border rounded-xl bg-white shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-gray-900">{r.title}</h3>
                <span className="text-xs px-2 py-1 bg-amber-100 text-amber-800 font-semibold rounded-full">
                  🪙 {r.costInCoins} monedas
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-4">{r.description}</p>
            </div>
            <div className="flex items-center justify-between text-xs text-gray-500 border-t pt-3">
              <span className="flex items-center gap-1">
                <Package className="w-4 h-4" /> Stock: <strong>{r.stock}</strong>
              </span>
              <span className={r.isActive ? 'text-green-600 font-semibold' : 'text-red-500'}>
                {r.isActive ? 'Activo' : 'Inactivo'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal de Creación */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl">
            <h2 className="text-xl font-bold mb-4">Crear Nueva Recompensa</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Título</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full p-2 border rounded-md"
                  placeholder="Ej: Café gratis con tu desayuno"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Descripción</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full p-2 border rounded-md"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Coste (Monedas)</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.costInCoins}
                    onChange={(e) => setFormData({ ...formData, costInCoins: Number(e.target.value) })}
                    className="w-full p-2 border rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Stock Disponible</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                    className="w-full p-2 border rounded-md"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-md text-gray-600 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};