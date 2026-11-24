import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Html5Qrcode } from 'html5-qrcode';
import { QrCode, CheckCircle, XCircle, Camera, CameraOff } from 'lucide-react';

export const ScanCoupon: React.FC = () => {
  const [qrCode, setQrCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  const scannerRef = useRef<Html5Qrcode | null>(null);

  // Función centralizada para validar tanto desde cámara como desde input manual
  const validateCode = async (codeToValidate: string) => {
    if (!codeToValidate.trim() || loading) return;

    setLoading(true);
    setMessage(null);

    try {
      const response = await axios.post(
        'http://localhost:3000/api/admin/coupons/validate',
        { qrCode: codeToValidate.trim() },
        { withCredentials: true }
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

  // Manejo del ciclo de vida de la cámara
  useEffect(() => {
    if (isScanning) {
      const html5QrCode = new Html5Qrcode('qr-reader');
      scannerRef.current = html5QrCode;

      html5QrCode
        .start(
          { facingMode: 'environment' }, // Prioriza la cámara trasera en móviles
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText: string) => {
            // Al detectar un QR, detenemos la cámara y validamos
            stopScanner();
            setQrCode(decodedText);
            validateCode(decodedText);
          },
          () => {
            // Ignoramos errores continuos de lectura mientras busca el código
          }
        )
        .catch((err) => {
          console.error('Error al iniciar cámara:', err);
          setMessage({
            type: 'error',
            text: 'No se pudo acceder a la cámara. Verifica los permisos del navegador.'
          });
          setIsScanning(false);
        });
    }

    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, [isScanning]);

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      await scannerRef.current.stop();
    }
    setIsScanning(false);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    validateCode(qrCode);
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-xl shadow-md border mt-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <QrCode className="w-8 h-8 text-blue-600" />
          <h2 className="text-xl font-bold text-gray-800">Validar Cupón</h2>
        </div>

        <button
          type="button"
          onClick={() => (isScanning ? stopScanner() : setIsScanning(true))}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
            isScanning
              ? 'bg-red-100 text-red-700 hover:bg-red-200'
              : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
          }`}
        >
          {isScanning ? (
            <>
              <CameraOff className="w-4 h-4" /> Cerrar Cámara
            </>
          ) : (
            <>
              <Camera className="w-4 h-4" /> Escanear QR
            </>
          )}
        </button>
      </div>

      {/* Visor de la cámara */}
      {isScanning && (
        <div className="mb-6 overflow-hidden rounded-lg border-2 border-blue-500 bg-black">
          <div id="qr-reader" className="w-full" />
        </div>
      )}

      {/* Formulario manual */}
      <form onSubmit={handleManualSubmit} className="space-y-4">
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
        <div
          className={`mt-4 p-4 rounded-lg flex items-center gap-3 ${
            message.type === 'success'
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
          ) : (
            <XCircle className="w-5 h-5 flex-shrink-0" />
          )}
          <p className="text-sm font-medium">{message.text}</p>
        </div>
      )}
    </div>
  );
};