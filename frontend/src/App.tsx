import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import MainLayout from './components/mainLayout';
import LoginScreen from './pages/auth/LoginScreen';
import RegisterScreen from './pages/auth/RegisterScreen';
import { ProfileScreen } from './pages/Profile/ProfileScreen';
import { TiendaScreen } from './pages/Store/StoreScreen';
import MapView from './components/mapView';
import MissionCamera from './components/missionCamera';
import { MonederoScreen } from './pages/Store/MonederoScreen';
import { MissionsScreen } from './pages/Missions/MissionScreen';
import { ScanCoupon } from './pages/Business/ScanCoupon';
import { ManageRewards } from './pages/Business/ManageRewards';
import { BusinessDashboard } from './pages/Business/BusinessDashboard';
import { AdminMissionsScreen } from './pages/Admin/AdminMissionsScreen';
import { SocialFeed } from './pages/Social/SocialFeed';
import { UserProfileScreen } from './pages/Profile/UserProfileScreen';
import { LeaderboardScreen } from './pages/Ranking/LeaderboardScreen';
import { useSelector } from 'react-redux';
import { store, type RootState } from './store';
import { logoutSuccess } from './store/slices/authSlice';
import { AdminLayout } from './components/adminLayout';
import { AdminDashboardScreen } from './pages/Admin/AdminDashboardScreen';
import { AdminUsersScreen } from './pages/Admin/AdminUsersScreen';
import { AdminBusinessesScreen } from './pages/Admin/AdminBusinessesScreen';

import axios from 'axios';
import { WelcomeScreen } from './pages/Welcome/WelcomeScreen';
import { BusinessLayout } from './components/businessLayout';

axios.defaults.withCredentials = true;

// Si la cookie de sesión expira, automáticamente hacemos logout en el frontend
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      store.dispatch(logoutSuccess());
    }
    return Promise.reject(error);
  }
);

const PrivateRoute = () => {
  const { isAuthenticated, role } = useSelector((state: RootState) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  if (role === 'business') {
    return <Navigate to="/comercio" replace />;
  }

  return <Outlet />;
};

const BusinessRoute = () => {
  const { isAuthenticated, role } = useSelector((state: RootState) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (role !== 'business') {
    return <Navigate to={role === 'admin' ? '/admin' : '/comunidad'} replace />;
  }

  return <Outlet />;
};

const AdminRoute = () => {
  const { isAuthenticated, role } = useSelector((state: RootState) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (role !== 'admin') {
    return <Navigate to={role === 'business' ? '/comercio' : '/comunidad'} replace />;
  }

  return <Outlet />;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas Públicas / Autenticación (No llevan la barra inferior) */}
        <Route path="/" element={<WelcomeScreen />} />
        <Route path="/login" element={<LoginScreen />} />
        <Route path="/registro" element={<RegisterScreen />} />

        {/* Rutas del Panel de Comercio */}
        <Route element={<BusinessRoute />}>
          <Route element={<BusinessLayout />}>
            <Route path="/comercio" element={<BusinessDashboard />} />
            <Route path="/comercio/validar" element={<ScanCoupon />} />
            <Route path="/comercio/recompensas" element={<ManageRewards />} />
            <Route path="/comercio/perfil" element={<ProfileScreen />} />
          </Route>
        </Route>

        {/* Rutas exclusivas de Administración */}
        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardScreen />} />
            <Route path="/admin/missions" element={<AdminMissionsScreen />} />
            <Route path="/admin/usuarios" element={<AdminUsersScreen />} />
            <Route path="/admin/empresas" element={<AdminBusinessesScreen />} />
            <Route path="/admin/perfil" element={<ProfileScreen />} />
          </Route>
        </Route>

        {/* Rutas Privadas / Principales del Jugador */}
        <Route element={<PrivateRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/mapa" element={<MapView />} />
            <Route path="/perfil" element={<ProfileScreen />} />
            <Route path="/perfil/:id" element={<UserProfileScreen />} />
            <Route path="/mision/:id" element={<MissionCamera />} />
            <Route path="/misiones" element={<MissionsScreen />} />
            <Route path="/tienda" element={<TiendaScreen />} />
            <Route path="/monedero" element={<MonederoScreen />} />
            <Route path="/comunidad" element={<SocialFeed />} />
            <Route path="/ranking" element={<LeaderboardScreen />} />
          </Route>
        </Route>

        {/* Ruta comodín */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;