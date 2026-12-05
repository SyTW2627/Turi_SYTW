import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button, IconButton } from '../../../src/components/ui/button';
import { Field, Input, Select } from '../../../src/components/ui/field';
import { AltitudeProgress } from '../../../src/components/ui/altitude';
import { CoinBadge } from '../../../src/components/ui/badge';

describe('Button', () => {
  it('es type="button" por defecto y deja el texto como hijo directo (los e2e buscan por text())', () => {
    render(<Button>Eliminar</Button>);
    const button = screen.getByRole('button', { name: 'Eliminar' });

    expect(button).toHaveAttribute('type', 'button');
    const textNodes = Array.from(button.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE);
    expect(textNodes.map((node) => node.textContent)).toContain('Eliminar');
  });

  it('mientras carga está desactivado, marcado como ocupado y no responde al clic', () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Guardar
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Guardar' });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('IconButton tiene nombre accesible aunque no tenga texto visible', () => {
    render(<IconButton label="Cerrar" icon={<svg />} />);
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeInTheDocument();
  });
});

describe('Field', () => {
  it('asocia la etiqueta y anuncia la ayuda y el error', () => {
    render(
      <Field label="Correo" hint="Lo usarás para entrar" error="Escribe un correo válido">
        <Input name="email" />
      </Field>,
    );
    const input = screen.getByLabelText('Correo');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Lo usarás para entrar Escribe un correo válido');
  });

  it('sin error no marca el campo como inválido; también con icono y con Select', () => {
    render(
      <>
        <Field label="Buscar">
          <Input icon={<svg />} placeholder="Buscar por nombre o municipio..." />
        </Field>
        <Field label="Categoría">
          <Select defaultValue="Ocio">
            <option>Naturaleza</option>
            <option>Ocio</option>
          </Select>
        </Field>
      </>,
    );

    expect(screen.getByLabelText('Buscar')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByRole('combobox', { name: 'Categoría' })).toHaveValue('Ocio');
  });
});

describe('AltitudeProgress', () => {
  it('expone el progreso como progressbar con su lectura', () => {
    render(<AltitudeProgress value={1250} max={3250} label="Progreso hasta el nivel 13" valueText="1.250 de 3.250 XP" />);
    const bar = screen.getByRole('progressbar', { name: 'Progreso hasta el nivel 13' });

    expect(bar).toHaveAttribute('aria-valuenow', '1250');
    expect(bar).toHaveAttribute('aria-valuemax', '3250');
    expect(bar).toHaveAttribute('aria-valuetext', '1.250 de 3.250 XP');
  });

  it('limita el valor al rango', () => {
    render(
      <>
        <AltitudeProgress value={5000} max={3250} label="Por encima" />
        <AltitudeProgress value={-20} max={3250} label="Por debajo" />
      </>,
    );

    expect(screen.getByRole('progressbar', { name: 'Por encima' })).toHaveAttribute('aria-valuenow', '3250');
    expect(screen.getByRole('progressbar', { name: 'Por debajo' })).toHaveAttribute('aria-valuenow', '0');
  });
});

describe('CoinBadge', () => {
  it('nombra las monedas para lectores de pantalla en lugar del emoji', () => {
    render(<CoinBadge value={200} />);
    expect(screen.getByText(/\+200/).closest('span')).toHaveTextContent('+200 monedas');
  });
});
