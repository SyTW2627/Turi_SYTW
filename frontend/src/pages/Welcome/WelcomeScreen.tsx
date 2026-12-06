import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { CircleCheck, Gift, MapPin, Store, Trophy } from 'lucide-react';
import type { RootState } from '../../store';
import { ContourBand } from '../../components/ui/altitude';
import { Brand } from '../../components/ui/navigation';
import { Button, buttonClass } from '../../components/ui/button';
import { cardClass } from '../../components/ui/card';
import { Field, Input } from '../../components/ui/field';
import { Modal } from '../../components/ui/modal';

const FEATURES = [
  {
    icon: MapPin,
    title: 'Conquista los 31 municipios',
    description: 'Completa misiones por toda Tenerife y registra cada rincón que descubras.',
  },
  {
    icon: Trophy,
    title: 'Sube de nivel y compite',
    description: 'Gana experiencia, desbloquea insignias y escala posiciones en el ranking insular.',
  },
  {
    icon: Gift,
    title: 'Canjea recompensas locales',
    description: 'Usa tus monedas en comercios colaboradores de la isla mediante cupones QR.',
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

const BUSINESS_FORM_ID = 'business-request';

export const WelcomeScreen = () => {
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

  const updateField = (field: keyof IBusinessRequestForm) => (e: ChangeEvent<HTMLInputElement>) =>
    setBusinessForm({ ...businessForm, [field]: e.target.value });

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      {/* Cabecera sobre curvas de nivel */}
      <header className="relative">
        <ContourBand className="h-32 sm:h-44" />
        <div className="absolute inset-x-0 top-0 mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 pt-4 sm:px-6">
          <span className="rounded-pill bg-surface px-3 py-1">
            <Brand />
          </span>
          <Link to={isAuthenticated ? appDestination : '/login'} className={buttonClass({ variant: 'secondary', size: 'sm' })}>
            {isAuthenticated ? 'Entrar a la app' : 'Iniciar sesión'}
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-8 pb-12 sm:px-6 md:pt-12">
        {/* Hero */}
        <section className="max-w-2xl">
          <h1 className="text-4xl font-extrabold tracking-tight font-stretch-expanded md:text-5xl md:leading-[1.05]">
            Descubre la isla, supera retos y gana recompensas reales
          </h1>
          <p className="mt-5 text-lg text-ink-muted">
            Convierte tu visita a Tenerife en una aventura interactiva. Completa misiones, comparte tus logros con otros
            exploradores y apoya al comercio local.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {isAuthenticated ? (
              <Link to={appDestination} className={buttonClass({ size: 'lg' })}>
                {role === 'business' ? 'Ir al panel de comercio' : 'Continuar explorando'}
              </Link>
            ) : (
              <>
                <Link to="/registro" className={buttonClass({ size: 'lg' })}>
                  Empezar aventura
                </Link>
                <Link to="/login" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
                  Ya tengo cuenta
                </Link>
              </>
            )}
          </div>
        </section>

        {/* Qué se puede hacer */}
        <section aria-labelledby="features-heading" className="mt-14 border-t border-line md:mt-20">
          <h2 id="features-heading" className="sr-only">
            Qué puedes hacer en la aplicación
          </h2>
          <ul className="grid md:grid-cols-3 md:gap-8">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex gap-4 border-b border-line py-6 md:flex-col md:gap-3 md:border-b-0 md:pt-8">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-pill border border-contour bg-surface-muted text-primary">
                  <Icon size={22} />
                </span>
                <div>
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-1 text-sm text-ink-muted">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Comercios locales (solo sin sesión) */}
        {!isAuthenticated && (
          <section
            aria-labelledby="business-heading"
            className={`${cardClass({ tone: 'muted' })} mt-10 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6`}
          >
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-pill bg-surface text-ink">
                <Store size={22} />
              </span>
              <div>
                <h2 id="business-heading" className="font-bold">
                  ¿Tienes un comercio en Tenerife?
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Solicita el alta verificada para publicar recompensas y validar cupones QR en tu local.
                </p>
              </div>
            </div>
            <Button variant="secondary" onClick={() => setShowBusinessModal(true)} className="shrink-0">
              Solicitar alta de comercio
            </Button>
          </section>
        )}
      </main>

      <footer className="mx-auto w-full max-w-5xl border-t border-line px-4 py-6 text-sm text-ink-muted sm:px-6">
        © {new Date().getFullYear()} Turi. Turismo gamificado en Canarias.
      </footer>

      {/* Solicitud de alta de comercio */}
      <Modal
        open={showBusinessModal}
        onClose={handleCloseModal}
        title={requestSubmitted ? 'Solicitud recibida' : 'Solicitar alta de comercio'}
        description={requestSubmitted ? undefined : 'Verificamos cada local antes de activar la cuenta.'}
        footer={
          requestSubmitted ? (
            <Button onClick={handleCloseModal}>Entendido</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={handleCloseModal}>
                Cancelar
              </Button>
              <Button type="submit" form={BUSINESS_FORM_ID}>
                Enviar solicitud
              </Button>
            </>
          )
        }
      >
        {requestSubmitted ? (
          <div className="flex flex-col items-center gap-4 py-2 text-center">
            <span className="flex size-14 items-center justify-center rounded-pill bg-primary-soft text-primary">
              <CircleCheck size={28} />
            </span>
            <p className="text-sm text-ink-muted">
              Hemos registrado los datos de <strong className="text-ink">{businessForm.businessName}</strong>. Nuestro equipo
              verificará la información y te contactará por correo para activar tu cuenta.
            </p>
          </div>
        ) : (
          <form id={BUSINESS_FORM_ID} onSubmit={handleBusinessRequest} className="grid grid-cols-1 gap-4">
            <Field label="Nombre del comercio">
              <Input
                data-autofocus
                required
                autoComplete="organization"
                value={businessForm.businessName}
                onChange={updateField('businessName')}
                placeholder="Ej. Guachinche El Mirador"
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="CIF / NIF">
                <Input required value={businessForm.cif} onChange={updateField('cif')} placeholder="B12345678" />
              </Field>
              <Field label="Municipio">
                <Input required value={businessForm.municipality} onChange={updateField('municipality')} placeholder="Ej. La Laguna" />
              </Field>
            </div>
            <Field label="Correo de contacto">
              <Input
                type="email"
                required
                autoComplete="email"
                value={businessForm.email}
                onChange={updateField('email')}
                placeholder="contacto@tucomercio.com"
              />
            </Field>
          </form>
        )}
      </Modal>
    </div>
  );
};
