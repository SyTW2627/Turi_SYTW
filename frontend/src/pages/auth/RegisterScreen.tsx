import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../../store/slices/authSlice.js';
import axios from 'axios';
import { AuthShell } from './AuthShell';
import { Button, textLinkClass } from '../../components/ui/button';
import { Field, Input } from '../../components/ui/field';
import { Notice } from '../../components/ui/feedback';
import { toast } from '../../components/ui/toast';

export default function RegisterScreen() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const confirmRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [passwordMismatch, setPasswordMismatch] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (e.target.name === 'password' || e.target.name === 'confirmPassword') setPasswordMismatch(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (formData.password !== formData.confirmPassword) {
      setPasswordMismatch(true);
      confirmRef.current?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const response = await axios.post('/api/auth/register', {
        username: formData.username,
        email: formData.email,
        password: formData.password
      }, {withCredentials: true});

      dispatch(loginSuccess({
        userId: response.data.user.id || response.data.user._id,
        role: response.data.user.role
      }));

      toast.success('Cuenta creada. Ya puedes iniciar sesión.');
      navigate('/login');
    } catch (error: any) {
      console.error("Error completo:", error.response || error);
      const mensajeBackend = error.response?.data?.message || 'Error de red o del servidor';
      setServerError(`Fallo en el registro: ${mensajeBackend}`);
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Crear Cuenta"
      description="Únete y empieza a ganar recompensas"
      footer={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className={textLinkClass}>
            Inicia sesión
          </Link>
        </>
      }
    >
      <form onSubmit={handleRegister} className="grid grid-cols-1 gap-5">
        {serverError && (
          <Notice tone="error" role="alert">
            {serverError}
          </Notice>
        )}

        <Field label="Nombre de usuario" hint="Es el nombre que verán otros exploradores.">
          <Input
            type="text"
            name="username"
            autoComplete="username"
            value={formData.username}
            onChange={handleChange}
            placeholder="CanariaMid"
            required
          />
        </Field>

        <Field label="Correo electrónico">
          <Input
            type="email"
            name="email"
            autoComplete="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="turista@ejemplo.com"
            required
          />
        </Field>

        <Field label="Contraseña">
          <Input
            type="password"
            name="password"
            autoComplete="new-password"
            value={formData.password}
            onChange={handleChange}
            placeholder="••••••••"
            required
          />
        </Field>

        <Field label="Repetir contraseña" error={passwordMismatch ? 'Las contraseñas no coinciden' : undefined}>
          <Input
            ref={confirmRef}
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="••••••••"
            required
          />
        </Field>

        <Button type="submit" size="lg" fullWidth loading={submitting} className="mt-2">
          Registrarse
        </Button>
      </form>
    </AuthShell>
  );
}
