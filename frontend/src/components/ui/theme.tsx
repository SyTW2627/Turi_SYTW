import { useId, useSyncExternalStore } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { cn } from './cn';

export type ThemePreference = 'light' | 'dark' | 'system';

/** Misma clave y lógica que el script en línea de index.html, que aplica el tema antes de pintar. */
const STORAGE_KEY = 'turi-theme';

function darkQuery() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
}

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system';
  }
}

function applyTheme(preference: ThemePreference) {
  const dark = preference === 'dark' || (preference === 'system' && darkQuery()?.matches === true);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f1714' : '#ffffff');
}

let preference: ThemePreference = readPreference();
let initialized = false;
const listeners = new Set<() => void>();

/** Se llama una vez al arrancar (main.tsx): aplica el tema y sigue al sistema si la preferencia es "Sistema". */
export function initTheme() {
  if (initialized) return;
  initialized = true;
  applyTheme(preference);
  darkQuery()?.addEventListener('change', () => {
    if (preference === 'system') applyTheme('system');
  });
}

export function setThemePreference(next: ThemePreference) {
  preference = next;
  try {
    if (next === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* sin almacenamiento: la elección dura hasta recargar */
  }
  applyTheme(next);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useThemePreference() {
  const current = useSyncExternalStore(subscribe, () => preference, () => 'system' as const);
  return [current, setThemePreference] as const;
}

const OPTIONS = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Oscuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
] as const;

/** Selector de tema (grupo de radios con aspecto de control segmentado). */
export function ThemeSwitcher({ className }: { className?: string }) {
  const [current, setCurrent] = useThemePreference();
  const name = useId();

  return (
    <fieldset className={cn('min-w-0', className)}>
      <legend className="mb-2 text-sm font-semibold text-ink">Tema</legend>
      <div className="grid grid-cols-3 gap-1 rounded-control bg-surface-muted p-1">
        {OPTIONS.map(({ value, label, icon: Icon }) => (
          <label
            key={value}
            className={cn(
              'flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[calc(var(--radius-control)-0.25rem)] text-sm font-semibold text-ink-muted transition-colors duration-150',
              'hover:text-ink has-checked:bg-surface has-checked:text-ink has-checked:ring-1 has-checked:ring-line-strong',
              'has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
            )}
          >
            <input
              type="radio"
              name={name}
              value={value}
              checked={current === value}
              onChange={() => setCurrent(value)}
              className="sr-only"
            />
            <Icon size={16} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
