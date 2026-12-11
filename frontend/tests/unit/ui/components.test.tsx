import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button, IconButton } from '../../../src/components/ui/button';
import { Field, Input, Select } from '../../../src/components/ui/field';
import { AltitudeProgress } from '../../../src/components/ui/altitude';
import { CoinBadge } from '../../../src/components/ui/badge';
import { Card, cardClass } from '../../../src/components/ui/card';
import { getCategoryMeta, getCategoryColor } from '../../../src/components/ui/category';
import { ErrorState, Notice } from '../../../src/components/ui/feedback';
import { PageHeader } from '../../../src/components/ui/page';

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

  it('IconButton pequeño usa el tamaño de 36 px', () => {
    render(<IconButton label="Volver" icon={<svg />} size="sm" />);
    expect(screen.getByRole('button', { name: 'Volver' })).toHaveClass('size-9');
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

  it('marca los campos opcionales en la etiqueta', () => {
    render(
      <Field label="Teléfono" optional>
        <Input />
      </Field>,
    );
    expect(screen.getByLabelText('Teléfono (opcional)')).toBeInTheDocument();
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

  it('con máximo 0 no divide por cero', () => {
    render(<AltitudeProgress value={10} max={0} label="Sin máximo" />);
    expect(screen.getByRole('progressbar', { name: 'Sin máximo' })).toHaveAttribute('aria-valuenow', '0');
  });
});

describe('CoinBadge', () => {
  it('nombra las monedas para lectores de pantalla en lugar del emoji', () => {
    render(<CoinBadge value={200} />);
    expect(screen.getByText(/\+200/).closest('span')).toHaveTextContent('+200 monedas');
  });
});

describe('CoinBadge sin signo', () => {
  it('muestra la cantidad tal cual (saldo, no recompensa)', () => {
    const { container } = render(<CoinBadge value={80} signed={false} />);
    expect(container).toHaveTextContent('80 monedas');
    expect(container).not.toHaveTextContent('+80');
  });
});

describe('Card', () => {
  it('renderiza la etiqueta pedida con el tono y el relleno', () => {
    render(
      <Card as="article" tone="muted" padding="lg" data-testid="card">
        Contenido
      </Card>,
    );
    const card = screen.getByTestId('card');

    expect(card.tagName).toBe('ARTICLE');
    expect(card).toHaveClass('bg-surface-muted', 'p-5');
  });

  it('por defecto es un div con borde; cardClass añade estilos interactivos', () => {
    render(<Card data-testid="card">Contenido</Card>);

    expect(screen.getByTestId('card').tagName).toBe('DIV');
    expect(screen.getByTestId('card')).toHaveClass('border', 'p-4');
    expect(cardClass()).toContain('bg-surface');
    expect(cardClass({ interactive: true })).toContain('hover:bg-surface-muted');
  });
});

describe('Categorías', () => {
  it('reconoce las categorías sin importar mayúsculas ni espacios', () => {
    expect(getCategoryMeta('  Naturaleza ').tone).toBe('nature');
    expect(getCategoryColor('Cultura')).toBe('var(--color-cat-culture)');
  });

  it('una categoría desconocida usa el aspecto neutro', () => {
    expect(getCategoryMeta('Astronomía').tone).toBe('neutral');
    expect(getCategoryColor('Astronomía')).toBe('var(--color-ink-muted)');
  });
});

describe('ErrorState y Notice', () => {
  it('ErrorState puede usar un h3 y ofrecer reintentar', () => {
    const onRetry = vi.fn();
    render(<ErrorState headingLevel={3} description="Revisa tu conexión" onRetry={onRetry} />);

    expect(screen.getByRole('heading', { level: 3, name: 'No se ha podido cargar' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('Notice muestra su título encima del mensaje', () => {
    render(
      <Notice tone="warning" title="Atención">
        Quedan pocas monedas
      </Notice>,
    );
    expect(screen.getByText('Atención')).toHaveClass('font-semibold');
    expect(screen.getByText('Quedan pocas monedas')).toBeInTheDocument();
  });
});

describe('PageHeader', () => {
  it('coloca el elemento inicial antes del título', () => {
    render(<PageHeader title="Detalle" leading={<button>Volver</button>} />);
    const back = screen.getByRole('button', { name: 'Volver' });
    const heading = screen.getByRole('heading', { level: 1, name: 'Detalle' });

    expect(back.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
