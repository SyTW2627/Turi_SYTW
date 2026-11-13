import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../../store/slices/authSlice.js';
import axios from 'axios';

export default function RegisterScreen() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      alert('Las contraseñas no coinciden');
      return;
    }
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

      alert('Registro exitoso. Redirigiendo al inicio de sesión...');
      navigate('/login');
    } catch (error: any) {
      console.error("Error completo:", error.response || error);
      const mensajeBackend = error.response?.data?.message || 'Error de red o del servidor';
      alert(`Fallo en el registro: ${mensajeBackend}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#005b8f] flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-md bg-[#1a1f36] rounded-[32px] p-8 shadow-2xl text-white mt-10 mb-10">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Crear Cuenta</h1>
          <p className="text-gray-400 text-sm">Únete y empieza a ganar recompensas</p>
        </div>

        <form onSubmit={handleRegister} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-2 ml-2 uppercase">Nombre de usuario</label>
            <input 
              type="text" 
              name="username"
              value={formData.username}
              onChange={handleChange}
              className="w-full bg-[#2a304d] text-white rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-[#00d27f] transition-all"
              placeholder="CanariaMid"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-2 ml-2 uppercase">Email</label>
            <input 
              type="email" 
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full bg-[#2a304d] text-white rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-[#00d27f] transition-all"
              placeholder="turista@ejemplo.com"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-2 ml-2 uppercase">Contraseña</label>
            <input 
              type="password" 
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="w-full bg-[#2a304d] text-white rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-[#00d27f] transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-2 ml-2 uppercase">Repetir Contraseña</label>
            <input 
              type="password" 
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              className="w-full bg-[#2a304d] text-white rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-[#00d27f] transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          <button 
            type="submit" 
            className="w-full bg-[#00d27f] text-[#1a1f36] font-bold text-lg rounded-2xl py-4 mt-4 hover:bg-[#00e68a] active:scale-95 transition-all shadow-[0_4px_14px_rgba(0,210,127,0.4)]"
          >
            Registrarse
          </button>
        </form>

        <p className="text-center text-gray-400 text-sm mt-6">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-[#00d27f] font-semibold hover:underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  );
}