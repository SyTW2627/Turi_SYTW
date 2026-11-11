import React, { useState } from 'react';
import axios from 'axios';
import { QrCode, CheckCircle, XCircle } from 'lucide-react';

export const ScanCoupon: React.FC = () => {
  const [qrCode, setQrCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleValidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrCode.trim()) return;

    setLoading(true);
    setMessage(null);

    try {
      const response = await axios.post(
        'http://localhost:3000/api/admin/coupons/validate',
        { qrCode: qrCode.trim() },
        {
          headers: {
            'X-Test-Id': '65f1a2b3c4d5e6f7a8b9c0d1', // ID del comercio o admin en testing
            'X-Test-Role': 'admin'
          }
        }
      );

      setMessage({ type: 'success', text: response.data.message || '¡Cupón canjeado con éxito!' });
      setQrCode('');
    } catch (err: any) {
      const errorText = err.response?.data?.message || 'Error al validar el cupón';
      setMessage({ type: 'error', text: errorText });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-xl shadow-md border mt-8">
      <div className="flex items-center gap-3 mb-6">
        <QrCode className="w-8 h-8 text-blue-600" />
        <h2 className="text-xl font-bold text-gray-800">Validar Cupón de Cliente</h2>
      </div>

      <form onSubmit={handleValidate} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Código QR o Hash del Cupón
          </label>
          <input
            type="text"
            value={qrCode}
            onChange={(e) => setQrCode(e.target.value)}
            placeholder="Ej: b7c29e41-0a44-4e4b-9e3e-4d5e6f7a8b9c"
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !qrCode.trim()}
          className="w-full bg-blue-600 text-white font-semibold py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition"
        >
          {loading ? 'Validando...' : 'Canjear Cupón'}
        </button>
      </form>

      {message && (
        <div className={`mt-4 p-4 rounded-lg flex items-center gap-3 ${
          message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {message.type === 'success' ? <CheckCircle className="w-5 h-5 flex-shrink-0" /> : <XCircle className="w-5 h-5 flex-shrink-0" />}
          <p className="text-sm font-medium">{message.text}</p>
        </div>
      )}
    </div>
  );
};