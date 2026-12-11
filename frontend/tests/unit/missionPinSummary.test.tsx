import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { getPinIcon, getUserLocationIcon } from '../../src/components/missionPin';
import { MissionSummary } from '../../src/components/missionSummary';
import type { IMission } from '../../src/store/slices/missionsSlice';

describe('getPinIcon', () => {
  it('crea un pin del color de la categoría y lo reutiliza', () => {
    const icon = getPinIcon('Naturaleza');

    expect(icon.options.className).toBe('turi-pin');
    expect(icon.options.iconSize).toEqual([32, 42]);
    expect(icon.options.html).toContain('var(--color-cat-nature)');
    expect(getPinIcon('naturaleza')).toBe(icon);
  });

  it('el pin seleccionado es más grande y es otro icono', () => {
    const selected = getPinIcon('Naturaleza', true);

    expect(selected.options.iconSize).toEqual([44, 58]);
    expect(selected).not.toBe(getPinIcon('Naturaleza'));
  });
});

describe('getUserLocationIcon', () => {
  it('es un punto centrado en la ubicación y se crea una sola vez', () => {
    const icon = getUserLocationIcon();

    expect(icon.options.className).toBe('turi-user-location');
    expect(icon.options.iconAnchor).toEqual([11, 11]);
    expect(getUserLocationIcon()).toBe(icon);
  });
});

describe('MissionSummary', () => {
  const mission: IMission = {
    _id: 'm1',
    title: 'Un buen Escaldón',
    description: 'Prueba el escaldón de gofio',
    category: 'Gastronomía',
    municipality: 'Candelaria',
    location: { type: 'Point', coordinates: [-16.52, 28.39] },
    validationRadiusMeters: 50,
    xpReward: 80,
    coinReward: 20,
  };

  it('muestra el comercio patrocinador si lo hay', () => {
    render(<MissionSummary mission={{ ...mission, sponsorId: { _id: 's1', name: 'Guachinche El Lagar' } }} titleAs="span" />);

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByText('Un buen Escaldón').tagName).toBe('SPAN');
    expect(screen.getByText('Guachinche El Lagar')).toBeInTheDocument();
  });

  it('sin patrocinador no muestra esa línea', () => {
    render(<MissionSummary mission={mission} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Un buen Escaldón' })).toBeInTheDocument();
    expect(screen.queryByText('Guachinche El Lagar')).not.toBeInTheDocument();
  });
});
