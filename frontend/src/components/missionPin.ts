import L from 'leaflet';
import { getCategoryColor } from './ui/category';

/**
 * Pin de misión en el color de su categoría (mapa de misiones y panel de administración).
 * Es un L.divIcon con SVG, así que no depende de las imágenes por defecto de Leaflet.
 * Se crea uno por color y se reutiliza entre marcadores.
 */
const pinIcons = new Map<string, L.DivIcon>();

export function getPinIcon(category: string) {
  const color = getCategoryColor(category);
  let icon = pinIcons.get(color);
  if (!icon) {
    icon = L.divIcon({
      className: 'turi-pin',
      html: `<svg width="32" height="42" viewBox="0 0 32 42" aria-hidden="true"><path d="M16 40.5S30 27.3 30 16.5a14 14 0 0 0-28 0C2 27.3 16 40.5 16 40.5z" style="fill:${color}" stroke="#fff" stroke-width="2"/><circle cx="16" cy="16.5" r="5.5" fill="#fff"/></svg>`,
      iconSize: [32, 42],
      iconAnchor: [16, 41],
      popupAnchor: [0, -38],
    });
    pinIcons.set(color, icon);
  }
  return icon;
}
