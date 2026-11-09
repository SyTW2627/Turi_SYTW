import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/mainLayout';
import LoginScreen from './pages/auth/LoginScreen';
import RegisterScreen from './pages/auth/RegisterScreen';
import { ProfileScreen } from './pages/Profile/ProfileScreen';
import { TiendaScreen } from './pages/Store/StoreScreen';
import MapView from './components/mapView';
import MissionCamera from './components/missionCamera';
import { MonederoScreen } from './pages/Store/MonederoScreen';
import { MissionsScreen } from './pages/Missions/MissionScreen';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas Públicas / Autenticación (No llevan la barra inferior) */}
        <Route path="/login" element={<LoginScreen />} />
        <Route path="/registro" element={<RegisterScreen />} />

        {/* Rutas Privadas / Principales (Envueltas en MainLayout para tener BottomNav) */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<MapView />} />
          <Route path="/perfil" element={<ProfileScreen />} />
          <Route path="/mision/:id" element={<MissionCamera />} />
          
          {/* Aquí añadiremos las futuras pantallas */}
          {/* <Route path="/comunidad" element={<ComunidadScreen />} /> */}
          <Route path="/misiones" element={<MissionsScreen />} />
          <Route path="/tienda" element={<TiendaScreen />} />
          <Route path="/monedero" element={<MonederoScreen />} />
        </Route>

        {/* Ruta comodín: Si el usuario escribe una URL que no existe, lo mandamos al mapa */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;