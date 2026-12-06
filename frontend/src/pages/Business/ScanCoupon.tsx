import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff } from 'lucide-react';
import { cn } from '../../components/ui/cn';
import { Button } from '../../components/ui/button';
import { Field, Input } from '../../components/ui/field';
import { cardClass } from '../../components/ui/card';
import { Notice } from '../../components/ui/feedback';
import { PageContainer, PageHeader } from '../../components/ui/page';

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
        '/api/admin/coupons/validate',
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
    <PageContainer width="sm" className="grid grid-cols-1 gap-6">
      <PageHeader title="Validar Cupón" description="Escanea el QR que muestra el cliente o escribe su código." />

      <section className={cn(cardClass(), 'grid grid-cols-1 gap-5 p-5 sm:p-6')}>
        <Button
          variant={isScanning ? 'secondary' : 'primary'}
          size="lg"
          fullWidth
          icon={isScanning ? <CameraOff size={20} /> : <Camera size={20} />}
          onClick={() => (isScanning ? stopScanner() : setIsScanning(true))}
        >
          {isScanning ? 'Cerrar Cámara' : 'Escanear QR'}
        </Button>

        {/* Visor de la cámara */}
        {isScanning && (
          <div className="animate-fade-in overflow-hidden rounded-control border-2 border-primary bg-black">
            <div id="qr-reader" className="w-full" />
          </div>
        )}

        {/* Separador entre escáner y código manual */}
        <div className="flex items-center gap-3 text-sm text-ink-muted">
          <span className="h-px flex-1 bg-line" />
          o escribe el código
          <span className="h-px flex-1 bg-line" />
        </div>

        {/* Formulario manual */}
        <form onSubmit={handleManualSubmit} className="grid grid-cols-1 gap-4">
          <Field label="Código QR o Hash del Cupón">
            <Input
              type="text"
              value={qrCode}
              onChange={(e) => setQrCode(e.target.value)}
              placeholder="Ej: b7c29e41-0a44-4e4b-9e3e-4d5e6f7a8b9c"
              autoComplete="off"
              spellCheck={false}
              className="font-mono text-sm"
            />
          </Field>

          <Button type="submit" fullWidth loading={loading} disabled={!qrCode.trim()}>
            {loading ? 'Validando...' : 'Canjear Cupón'}
          </Button>
        </form>

        {message && (
          <Notice
            tone={message.type}
            role={message.type === 'error' ? 'alert' : 'status'}
            title={message.type === 'success' ? 'Cupón canjeado' : 'No se ha podido canjear'}
          >
            {message.text}
          </Notice>
        )}
      </section>
    </PageContainer>
  );
};
