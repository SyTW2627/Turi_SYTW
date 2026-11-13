import axios from 'axios';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { loginSuccess, updateCoins } from '../../store/slices/authSlice.js';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await axios.post('/api/auth/login', { email, password }, {withCredentials: true});
      
      // Guardar información inofensive para la UI en el localStorage
      dispatch(loginSuccess({ 
        userId: response.data.user.id || response.data.user._id,
        role: response.data.user.role
      }));

      dispatch(updateCoins(response.data.user.coins || 0)); // Actualiza el estado de monedas en Redux

      navigate('/');
    } catch (error) {
        alert('Error al iniciar sesión. Por favor, verifica tus credenciales.');
    }
  };

  return (
    <div className="min-h-screen bg-[#005b8f] flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-md bg-[#1a1f36] rounded-[32px] p-8 shadow-2xl text-white">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Bienvenido</h1>
          <p className="text-gray-400 text-sm">Inicia sesión para continuar tu aventura</p>
        </div>

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-2 ml-2 uppercase">Email</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#2a304d] text-white rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-[#00d27f] transition-all"
              placeholder="turista@ejemplo.com"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-2 ml-2 uppercase">Contraseña</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#2a304d] text-white rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-[#00d27f] transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          <button 
            type="submit" 
            className="w-full bg-[#00d27f] text-[#1a1f36] font-bold text-lg rounded-2xl py-4 mt-4 hover:bg-[#00e68a] active:scale-95 transition-all shadow-[0_4px_14px_rgba(0,210,127,0.4)]"
          >
            Entrar
          </button>
        </form>

        <p className="text-center text-gray-400 text-sm mt-6">
          ¿No tienes cuenta?{' '}
          <Link to="/registro" className="text-[#00d27f] font-semibold hover:underline">
            Regístrate aquí
          </Link>
        </p>
      </div>
    </div>
  );
}