import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  MapPin,
  Trophy,
  Gift,
  Store,
  ArrowRight,
  Compass,
  X,
  CheckCircle2,
} from 'lucide-react';
import type { RootState } from '../../store';

const FEATURES = [
  {
    icon: MapPin,
    title: 'Conquista los 31 municipios',
    description: 'Completa misiones por toda Tenerife y registra cada rincón que descubras.',
    color: 'bg-emerald-100 text-emerald-700',
  },
  {
    icon: Trophy,
    title: 'Sube de nivel y compite',
    description: 'Gana experiencia, desbloquea insignias y escala posiciones en el ranking insular.',
    color: 'bg-amber-100 text-amber-700',
  },
  {
    icon: Gift,
    title: 'Canjea recompensas locales',
    description: 'Usa tus monedas en comercios colaboradores de la isla mediante cupones QR.',
    color: 'bg-blue-100 text-blue-700',
  },
];

interface IBusinessRequestForm {
  businessName: string;
  cif: string;
  municipality: string;
  email: string;
}

const INITIAL_BUSINESS_FORM: IBusinessRequestForm = {
  businessName: '',
  cif: '',
  municipality: '',
  email: '',
};

export const WelcomeScreen = () => {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useSelector((state: RootState) => state.auth);

  const [showBusinessModal, setShowBusinessModal] = useState(false);
  const [requestSubmitted, setRequestSubmitted] = useState(false);
  const [businessForm, setBusinessForm] = useState<IBusinessRequestForm>(INITIAL_BUSINESS_FORM);

  const appDestination = role === 'business' ? '/comercio' : '/comunidad';

  const handleCloseModal = () => {
    setShowBusinessModal(false);
    setRequestSubmitted(false);
    setBusinessForm(INITIAL_BUSINESS_FORM);
  };

  const handleBusinessRequest = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Conectar con el endpoint de solicitudes de alta de comercio (revisión por admin)
    setRequestSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 via-white to-slate-50 text-slate-900 flex flex-col">
      {/* Barra superior */}
      <header className="w-full max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="bg-emerald-600 text-white p-2 rounded-xl shadow-sm">
            <Compass size={22} aria-hidden="true" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            Turi<span className="text-emerald-600">Tenerife</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate(isAuthenticated ? appDestination : '/login')}
          className="text-sm font-bold text-slate-700 hover:text-emerald-700 px-3 py-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
        >
          {isAuthenticated ? 'Entrar a la app' : 'Iniciar sesión'}
        </button>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-8 md:py-14 flex flex-col justify-center">
        {/* Hero */}
        <section className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-bold px-3.5 py-1.5 rounded-full mb-5">
            <MapPin size={14} aria-hidden="true" />
            Explora Tenerife de forma diferente
          </span>

          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight mb-4">
            Descubre la isla, supera retos y{' '}
            <span className="text-emerald-600">gana recompensas reales</span>
          </h1>

          <p className="text-base md:text-lg text-slate-600 leading-relaxed mb-8">
            Convierte tu visita a Tenerife en una aventura interactiva. Completa misiones,
            comparte tus logros con otros exploradores y apoya al comercio local.
          </p>

          {/* Botones de acción principales */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => navigate(appDestination)}
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base px-8 py-3.5 rounded-2xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
              >
                {role === 'business' ? 'Ir al panel de comercio' : 'Continuar explorando'}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/registro')}
                  className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base px-7 py-3.5 rounded-2xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                >
                  Empezar aventura
                  <ArrowRight size={18} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="w-full sm:w-auto bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-base px-7 py-3.5 rounded-2xl transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
                >
                  Ya tengo cuenta
                </button>
              </>
            )}
          </div>
        </section>

        {/* Tarjetas de características */}
        <section aria-labelledby="features-heading" className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
          <h2 id="features-heading" className="sr-only">
            Qué puedes hacer en la aplicación
          </h2>

          {FEATURES.map(({ icon: Icon, title, description, color }) => (
            <article
              key={title}
              className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col items-start text-left"
            >
              <div className={`p-3 rounded-xl mb-4 ${color}`}>
                <Icon size={22} aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">{title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
            </article>
          ))}
        </section>

        {/* Banner para comercios locales (solo si no está logueado) */}
        {!isAuthenticated && (
          <section className="bg-slate-900 text-white rounded-2xl p-6 md:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="bg-white/10 p-3 rounded-xl shrink-0">
                <Store size={24} className="text-emerald-400" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold">¿Tienes un comercio en Tenerife?</h2>
                <p className="text-sm text-slate-300 mt-0.5">
                  Solicita el alta verificada para publicar recompensas y validar cupones QR en tu local.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowBusinessModal(true)}
              className="w-full sm:w-auto shrink-0 bg-white text-slate-900 hover:bg-emerald-50 font-bold text-sm px-5 py-3 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
            >
              Solicitar alta de comercio
            </button>
          </section>
        )}
      </main>

      {/* Pie de página */}
      <footer className="w-full max-w-5xl mx-auto px-6 py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} TuriTenerife · Turismo gamificado en Canarias
      </footer>

      {/* Modal de solicitud de alta de comercio */}
      {showBusinessModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="business-modal-title"
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-xl relative">
            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="Cerrar ventana"
              className="absolute top-4 right-4 text-slate-500 hover:text-slate-700 bg-slate-100 p-2 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <X size={18} />
            </button>

            {requestSubmitted ? (
              <div className="text-center py-4">
                <div className="bg-emerald-100 text-emerald-700 w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 size={28} aria-hidden="true" />
                </div>
                <h2 id="business-modal-title" className="text-xl font-bold text-slate-900 mb-2">
                  Solicitud recibida
                </h2>
                <p className="text-sm text-slate-600 mb-6">
                  Hemos registrado los datos de <strong>{businessForm.businessName}</strong>.
                  Nuestro equipo verificará la información y te contactará por correo para activar tu cuenta.
                </p>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  Entendido
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-5">
                  <div className="bg-emerald-100 text-emerald-700 p-2.5 rounded-xl">
                    <Store size={22} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 id="business-modal-title" className="text-lg font-bold text-slate-900">
                      Solicitar alta de comercio
                    </h2>
                    <p className="text-xs text-slate-500">
                      Verificamos cada local antes de activar la cuenta
                    </p>
                  </div>
                </div>

                <form onSubmit={handleBusinessRequest} className="space-y-4">
                  <div>
                    <label htmlFor="business-name" className="block text-xs font-bold text-slate-700 mb-1">
                      Nombre del comercio
                    </label>
                    <input
                      id="business-name"
                      type="text"
                      required
                      value={businessForm.businessName}
                      onChange={(e) => setBusinessForm({ ...businessForm, businessName: e.target.value })}
                      placeholder="Ej. Guachinche El Mirador"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="business-cif" className="block text-xs font-bold text-slate-700 mb-1">
                        CIF / NIF
                      </label>
                      <input
                        id="business-cif"
                        type="text"
                        required
                        value={businessForm.cif}
                        onChange={(e) => setBusinessForm({ ...businessForm, cif: e.target.value })}
                        placeholder="B12345678"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                      />
                    </div>

                    <div>
                      <label htmlFor="business-municipality" className="block text-xs font-bold text-slate-700 mb-1">
                        Municipio
                      </label>
                      <input
                        id="business-municipality"
                        type="text"
                        required
                        value={businessForm.municipality}
                        onChange={(e) => setBusinessForm({ ...businessForm, municipality: e.target.value })}
                        placeholder="Ej. La Laguna"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="business-email" className="block text-xs font-bold text-slate-700 mb-1">
                      Correo de contacto
                    </label>
                    <input
                      id="business-email"
                      type="email"
                      required
                      value={businessForm.email}
                      onChange={(e) => setBusinessForm({ ...businessForm, email: e.target.value })}
                      placeholder="contacto@tucomercio.com"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-3 rounded-xl transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                  >
                    Enviar solicitud
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};