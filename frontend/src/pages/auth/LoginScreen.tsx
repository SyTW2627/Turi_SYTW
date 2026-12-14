import axios from 'axios';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { loginSuccess, updateCoins } from '../../store/slices/authSlice.js';
import { AuthShell } from './AuthShell';
import { Button, textLinkClass } from '../../components/ui/button';
import { Field, Input } from '../../components/ui/field';
import { Notice } from '../../components/ui/feedback';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response = await axios.post('/api/auth/login', { email, password }, { withCredentials: true });
      const { user } = response.data;

      dispatch(loginSuccess({
        userId: user.id || user._id,
        role: user.role,
      }));

      dispatch(updateCoins(user.coins || 0));

      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (user.role === 'business') {
        navigate('/comercio', { replace: true });
      } else {
        navigate('/comunidad', { replace: true });
      }
    } catch {
      setError('Error al iniciar sesión. Por favor, verifica tus credenciales.');
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Bienvenido"
      description="Inicia sesión para continuar tu aventura"
      footer={
        <>
          ¿No tienes cuenta?{' '}
          <Link to="/registro" className={textLinkClass}>
            Regístrate aquí
          </Link>
        </>
      }
    >
      <form onSubmit={handleLogin} className="grid grid-cols-1 gap-5">
        {error && (
          <Notice tone="error" role="alert">
            {error}
          </Notice>
        )}

        <Field label="Correo electrónico">
          <Input
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="turista@ejemplo.com"
            required
          />
        </Field>

        <Field label="Contraseña">
          <Input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </Field>

        <Button type="submit" size="lg" fullWidth loading={submitting} className="mt-2">
          Entrar
        </Button>
      </form>
    </AuthShell>
  );
}
