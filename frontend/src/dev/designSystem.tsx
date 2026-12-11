/*
 * Muestrario del sistema de diseño (solo desarrollo, ver design-system.html).
 * No es una ruta de la app ni entra en el build de producción.
 */
import { StrictMode, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Link, MemoryRouter } from 'react-router-dom';
import { Inbox, List, Map, MessageSquare, Plus, Search, ShoppingBag, Trash2, User } from 'lucide-react';
import '../index.css';
import { initTheme, ThemeSwitcher } from '../components/ui/theme';
import { Toaster, toast } from '../components/ui/toast';
import { Button, IconButton, buttonClass } from '../components/ui/button';
import { Field, Input, Select, Textarea } from '../components/ui/field';
import { Card, cardClass } from '../components/ui/card';
import { Badge, CoinBadge, XpBadge } from '../components/ui/badge';
import { CategoryIcon, CategoryLabel } from '../components/ui/category';
import { Table, TBody, TD, TH, THead, TR } from '../components/ui/table';
import { Modal } from '../components/ui/modal';
import { EmptyState, ErrorState, LoadingState, Notice, Skeleton } from '../components/ui/feedback';
import { AltitudeProgress, ContourBand } from '../components/ui/altitude';
import { Brand, NavLinks, TabBar } from '../components/ui/navigation';
import type { NavItem } from '../components/ui/navigation';
import { PageContainer, PageHeader } from '../components/ui/page';

const NAV: NavItem[] = [
  { to: '/mapa', label: 'Mapa', icon: Map },
  { to: '/misiones', label: 'Misiones', icon: List },
  { to: '/comunidad', label: 'Comunidad', icon: MessageSquare },
  { to: '/tienda', label: 'Tienda', icon: ShoppingBag },
  { to: '/perfil', label: 'Perfil', icon: User },
];

const MISSIONS = [
  { title: 'Sendero Bosque de los Enigmas', municipality: 'La Laguna', category: 'Naturaleza', xp: 300, coins: 200 },
  { title: 'Foto en el Drago Milenario', municipality: 'Icod de los Vinos', category: 'Cultura', xp: 200, coins: 100 },
  { title: 'Un buen Escaldón', municipality: 'La Orotava', category: 'Gastronomía', xp: 150, coins: 250 },
];

const COLOR_GROUPS: Array<[string, Array<[string, string]>]> = [
  ['Superficies y texto', [['bg', 'Fondo'], ['surface', 'Superficie'], ['surface-muted', 'Superficie atenuada'], ['ink', 'Tinta'], ['ink-muted', 'Texto secundario'], ['line', 'Línea'], ['line-strong', 'Borde de control']]],
  ['Acción y estados', [['primary', 'Laurisilva: acción, éxito, XP'], ['primary-soft', 'Laurisilva suave'], ['danger', 'Volcánico: error, borrar'], ['danger-soft', 'Volcánico suave'], ['info', 'Atlántico: info, foco'], ['warning-soft', 'Ocre: aviso'], ['coin', 'Azufre: monedas']]],
  ['Categorías', [['cat-nature', 'Naturaleza'], ['cat-culture', 'Cultura'], ['cat-food', 'Gastronomía'], ['cat-leisure', 'Ocio']]],
  ['Relieve (solo progreso)', [['alt-sea', 'Mar'], ['alt-laurel', 'Laurisilva'], ['alt-cone', 'Cono'], ['alt-pumice', 'Pumita'], ['alt-summit', 'Cumbre'], ['contour', 'Curva de nivel']]],
];

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-10 first:border-t-0">
      <h2 className="text-xl font-bold font-stretch-semi-expanded">{title}</h2>
      {description && <p className="mt-1 max-w-prose text-sm text-ink-muted">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

function MissionRow({ mission }: { mission: (typeof MISSIONS)[number] }) {
  return (
    <li>
      <Link to="/mision/demo" className={`${cardClass({ interactive: true })} flex items-center gap-3 p-3`}>
        <CategoryIcon category={mission.category} />
        <span className="min-w-0 flex-1">
          <CategoryLabel category={mission.category} />
          <span className="block font-bold leading-snug">{mission.title}</span>
          <span className="block text-sm text-ink-muted">{mission.municipality}</span>
          <span className="mt-1.5 flex flex-wrap gap-1.5">
            <XpBadge value={mission.xp} />
            <CoinBadge value={mission.coins} />
          </span>
        </span>
      </Link>
    </li>
  );
}

function DesignSystem() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-(--header-h) max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Brand suffix="Sistema de diseño" />
          <NavLinks items={NAV} />
        </div>
      </header>

      <main className="pb-[calc(var(--tabbar-h)+env(safe-area-inset-bottom))] md:pb-0">
        <PageContainer width="lg">
          <PageHeader
            title="Altitud"
            description="Tokens en src/index.css y componentes en src/components/ui. Cambia el tema para revisar los dos modos."
            actions={<ThemeSwitcher className="w-72 max-w-full" />}
          />

          <Section title="Color" description="Cada color tiene un solo nombre y dos valores, claro y oscuro. Texto ≥ 4,5:1 y bordes de controles ≥ 3:1 en ambos.">
            <div className="grid gap-8 lg:grid-cols-2">
              {COLOR_GROUPS.map(([group, colors]) => (
                <div key={group}>
                  <h3 className="mb-3 text-sm font-semibold">{group}</h3>
                  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {colors.map(([token, use]) => (
                      <li key={token} className="text-xs">
                        <span className="block h-12 rounded-control border border-line" style={{ background: `var(--color-${token})` }} />
                        <code className="mt-1.5 block font-semibold">{token}</code>
                        <span className="text-ink-muted">{use}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Tipografía" description="Archivo variable. Ancho expandido para títulos, normal para texto y semicondensado para etiquetas. Nada por debajo de 13 px.">
            <div className="space-y-3">
              <p className="text-4xl font-extrabold tracking-tight font-stretch-expanded">Explora Tenerife</p>
              <p className="text-3xl font-extrabold tracking-tight font-stretch-expanded">Roques de García</p>
              <p className="text-2xl font-bold">Nivel 12 · Explorador</p>
              <p className="text-xl font-bold">Recompensas cerca de ti</p>
              <p className="text-lg">Acércate a menos de 50 m del punto y haz la foto para completar la misión.</p>
              <p className="text-base">Texto base de 16 px para formularios y lectura.</p>
              <p className="text-sm text-ink-muted">Texto secundario de 14 px: municipios, fechas, ayudas.</p>
              <p className="text-xs font-semibold font-stretch-semi-condensed">Etiqueta de 13 px semicondensada · Gastronomía</p>
            </div>
          </Section>

          <Section title="Botones" description="Una acción principal por pantalla. El foco se ve siempre (3 px Atlántico); hover solo cambia el fondo.">
            <div className="flex flex-wrap items-center gap-3">
              <Button>Canjear cupón</Button>
              <Button variant="secondary">Ver en el mapa</Button>
              <Button variant="ghost">Cancelar</Button>
              <Button variant="danger" icon={<Trash2 size={18} />}>
                Eliminar
              </Button>
              <Button icon={<Plus size={18} />}>Nueva misión</Button>
              <Button loading>Guardando</Button>
              <Button disabled>No disponible</Button>
              <Button size="sm" variant="secondary">
                Pequeño
              </Button>
              <IconButton label="Buscar" icon={<Search size={20} />} variant="secondary" />
              <Link to="/tienda" className={buttonClass({ variant: 'secondary' })}>
                Enlace con aspecto de botón
              </Link>
            </div>
          </Section>

          <Section title="Formularios" description="Etiqueta siempre visible y asociada; la ayuda y el error se anuncian con el campo.">
            <Card padding="lg" className="grid max-w-xl gap-5">
              <Field label="Correo electrónico" hint="Lo usarás para iniciar sesión.">
                <Input type="email" name="email" autoComplete="email" placeholder="tu@correo.com" />
              </Field>
              <Field label="Contraseña" error="Debe tener al menos 6 caracteres.">
                <Input type="password" name="password" autoComplete="new-password" defaultValue="123" />
              </Field>
              <Field label="Buscar misión">
                <Input icon={<Search />} type="search" placeholder="Buscar por nombre o municipio…" />
              </Field>
              <Field label="Categoría">
                <Select defaultValue="Naturaleza">
                  <option>Naturaleza</option>
                  <option>Guachinches</option>
                  <option>Gastronomía</option>
                  <option>Cultura</option>
                </Select>
              </Field>
              <Field label="Descripción" optional>
                <Textarea placeholder="Cuenta qué hay que hacer para completarla…" />
              </Field>
              <Field label="Municipio">
                <Input disabled defaultValue="La Orotava" />
              </Field>
            </Card>
          </Section>

          <Section title="Insignias y categorías" description="XP siempre verde, monedas siempre azufre. La categoría se nombra en texto; el icono acompaña.">
            <div className="flex flex-wrap items-center gap-2">
              <XpBadge value={300} />
              <CoinBadge value={200} />
              <CoinBadge value={1250} signed={false} />
              <Badge tone="primary">Activo</Badge>
              <Badge>Reclamado</Badge>
              <Badge tone="danger">Caducado</Badge>
              <Badge tone="info">Nuevo</Badge>
              <Badge tone="warning">Te faltan 50</Badge>
            </div>
            <ul className="mt-6 flex flex-wrap gap-6">
              {['Naturaleza', 'Cultura', 'Gastronomía', 'Ocio', 'Merchandising'].map((category) => (
                <li key={category} className="flex items-center gap-2">
                  <CategoryIcon category={category} />
                  <CategoryLabel category={category} />
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Tarjetas" description="Bordes finos y sin sombra. Las que llevan a otra pantalla son enlaces enteros, no div con onClick.">
            <div className="grid gap-6 lg:grid-cols-2">
              <ul className="space-y-3">
                {MISSIONS.map((mission) => (
                  <MissionRow key={mission.title} mission={mission} />
                ))}
              </ul>
              <div className="space-y-3">
                <Card as="article" padding="lg">
                  <CategoryLabel category="Gastronomía" />
                  <h3 className="mt-1 text-lg font-bold">Escaldón de gofio en Casa Pancho</h3>
                  <p className="mt-1 text-sm text-ink-muted">Válido en La Orotava hasta el 31 de enero.</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <CoinBadge value={150} signed={false} />
                    <Button size="sm">Canjear</Button>
                  </div>
                </Card>
                <Card tone="muted">
                  <p className="text-sm">Tarjeta atenuada para resúmenes y datos secundarios.</p>
                </Card>
              </div>
            </div>
          </Section>

          <Section title="Tabla" description="Encabezado atenuado y scroll horizontal propio en pantallas estrechas.">
            <Table caption="Ranking de exploradores">
              <THead>
                <TR>
                  <TH>Puesto</TH>
                  <TH>Explorador</TH>
                  <TH>Nivel</TH>
                  <TH className="text-right">XP</TH>
                </TR>
              </THead>
              <TBody>
                {[
                  [1, 'ayoze', 14, '4.120'],
                  [2, 'explorador_norte', 12, '3.250'],
                  [3, 'senderista_sur', 9, '2.010'],
                ].map(([position, name, level, xp]) => (
                  <TR key={name}>
                    <TD className="font-bold tabular-nums">{position}</TD>
                    <TD>{name}</TD>
                    <TD className="tabular-nums">{level}</TD>
                    <TD className="text-right tabular-nums">{xp}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </Section>

          <Section title="Progreso de altitud" description="La firma visual de Turi: el nivel es la subida del mar a la cumbre del Teide.">
            <div className="grid gap-6 sm:grid-cols-3">
              {[
                [300, 3250, 'Nivel 2'],
                [1250, 3250, 'Nivel 12'],
                [3250, 3250, 'Nivel 20'],
              ].map(([value, max, label]) => (
                <div key={label}>
                  <p className="mb-2 flex justify-between text-sm">
                    <b>{label}</b>
                    <span className="text-ink-muted tabular-nums">
                      {Number(value).toLocaleString('es-ES')} / {Number(max).toLocaleString('es-ES')} XP
                    </span>
                  </p>
                  <AltitudeProgress value={Number(value)} max={Number(max)} label={`Progreso del ${label}`} />
                </div>
              ))}
            </div>
            <ContourBand className="mt-8 rounded-card border border-line" />
          </Section>

          <Section title="Estados" description="Carga con la forma del contenido, vacío con siguiente paso, error con reintento y mensajes en línea.">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <LoadingState label="Cargando misiones…" />
              </Card>
              <Card className="space-y-3">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex items-center gap-3">
                    <Skeleton className="size-11 rounded-pill" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                  </div>
                ))}
              </Card>
              <Card>
                <EmptyState
                  icon={<Inbox />}
                  title="Aún no tienes cupones"
                  description="Canjea tus monedas en la tienda y tus cupones aparecerán aquí."
                  action={
                    <Link to="/tienda" className={buttonClass()}>
                      Ir a la tienda
                    </Link>
                  }
                />
              </Card>
              <Card>
                <ErrorState description="Revisa tu conexión y vuelve a intentarlo." onRetry={() => toast.info('Reintentando…')} />
              </Card>
              <div className="space-y-3 lg:col-span-2">
                <Notice tone="success" title="Misión completada">
                  Has ganado 300 XP y 200 monedas.
                </Notice>
                <Notice tone="error">El correo o la contraseña no son correctos.</Notice>
                <Notice tone="info">Necesitas estar a menos de 50 m del punto para hacer la foto.</Notice>
                <Notice tone="warning">Te faltan 50 monedas para este cupón.</Notice>
              </div>
            </div>
          </Section>

          <Section title="Modales y avisos" description="Modal con foco atrapado y Escape; en móvil sale como hoja inferior. Los avisos sustituyen a alert().">
            <div className="flex flex-wrap gap-3">
              <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                Eliminar misión…
              </Button>
              <Button variant="secondary" onClick={() => setFormOpen(true)}>
                Nueva recompensa…
              </Button>
              <Button variant="secondary" onClick={() => toast.success('Cupón añadido a tu monedero')}>
                Aviso de éxito
              </Button>
              <Button variant="secondary" onClick={() => toast.error('No tienes monedas suficientes')}>
                Aviso de error
              </Button>
              <Button variant="secondary" onClick={() => toast.info('Tu publicación se ha compartido', { title: 'Comunidad' })}>
                Aviso informativo
              </Button>
            </div>
          </Section>
        </PageContainer>
      </main>

      <TabBar items={NAV} />

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="¿Eliminar «Roques de García»?"
        description="La misión desaparecerá del mapa. Esta acción no se puede deshacer."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmOpen(false);
                toast.success('Misión eliminada');
              }}
            >
              Eliminar
            </Button>
          </>
        }
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Nueva recompensa"
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="demo-reward">
              Crear recompensa
            </Button>
          </>
        }
      >
        <form
          id="demo-reward"
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            setFormOpen(false);
            toast.success('Recompensa creada');
          }}
        >
          <Field label="Título">
            <Input data-autofocus placeholder="Ej.: Café y barraquito" />
          </Field>
          <Field label="Coste en monedas">
            <Input type="number" inputMode="numeric" min={1} defaultValue={100} />
          </Field>
          <Field label="Categoría">
            <Select defaultValue="Gastronomía">
              <option>Gastronomía</option>
              <option>Ocio</option>
              <option>Merchandising</option>
            </Select>
          </Field>
        </form>
      </Modal>
    </>
  );
}

initTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MemoryRouter initialEntries={['/misiones']}>
      <DesignSystem />
    </MemoryRouter>
    <Toaster />
  </StrictMode>,
);
