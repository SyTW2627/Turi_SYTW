import L from 'leaflet';
import { getCategoryColor } from './ui/category';

/**
 * Pin de misión en el color de su categoría (mapa de misiones y panel de administración).
 * Es un L.divIcon con SVG, así que no depende de las imágenes por defecto de Leaflet.
 * Se crea uno por color (y tamaño) y se reutiliza entre marcadores.
 * Con selected: true el pin es más grande, para marcar la misión elegida en el mapa.
 */
const pinIcons = new Map<string, L.DivIcon>();

export function getPinIcon(category: string, selected = false) {
  const color = getCategoryColor(category);
  const key = `${color}|${selected}`;
  let icon = pinIcons.get(key);
  if (!icon) {
    const [width, height] = selected ? [44, 58] : [32, 42];
    icon = L.divIcon({
      className: 'turi-pin',
      html: `<svg width="${width}" height="${height}" viewBox="0 0 32 42" aria-hidden="true"><path d="M16 40.5S30 27.3 30 16.5a14 14 0 0 0-28 0C2 27.3 16 40.5 16 40.5z" style="fill:${color}" stroke="#fff" stroke-width="2"/><circle cx="16" cy="16.5" r="5.5" fill="#fff"/></svg>`,
      iconSize: [width, height],
      iconAnchor: [width / 2, height - 1],
      popupAnchor: [0, -(height - 4)],
    });
    pinIcons.set(key, icon);
  }
  return icon;
}

let userLocationIcon: L.DivIcon | null = null;

/** Punto azul de "estás aquí" con un halo que late (los estilos están en index.css: .turi-user-location). */
export function getUserLocationIcon() {
  userLocationIcon ??= L.divIcon({
    className: 'turi-user-location',
    html: '<span class="turi-user-location-dot"></span>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
  return userLocationIcon;
}
