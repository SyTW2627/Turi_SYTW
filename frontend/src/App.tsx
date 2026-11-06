import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProfileScreen } from './pages/Profile/ProfileScreen';
import MapView from './components/mapView';
import MissionCamera from './components/missionCamera';

function App() {
  return (
<BrowserRouter>
      {/* Contenedor principal de la App */}
      <div className="w-full min-h-screen bg-gray-100 flex flex-col">
        
        {/* Renderizado dinámico de pantallas */}
        <main className="flex-grow relative z-0">
          <Routes>
            <Route path="/" element={<MapView />} />
            <Route path="/perfil" element={<ProfileScreen />} />
            <Route path="/mision/:id" element={<MissionCamera />} />
            {/* Aquí añadiremos /comunidad, /tienda, etc. */}
          </Routes>
        </main>

        {/* 
          Aquí irá tu componente <BottomNav /> 
          fijado en la parte inferior (fixed bottom-0)
        */}
      </div>
    </BrowserRouter>
  );
}

export default App;