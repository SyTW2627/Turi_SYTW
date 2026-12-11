import { describe, it, expect, afterEach, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { Modal } from '../../../src/components/ui/modal';
import { Button } from '../../../src/components/ui/button';
import { Toaster, toast, dismissToast } from '../../../src/components/ui/toast';

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Abrir</button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Eliminar misión"
        description="Esta acción no se puede deshacer."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button variant="danger">Eliminar</Button>
          </>
        }
      >
        <p>Roques de García</p>
      </Modal>
    </>
  );
}

function openModal() {
  const opener = screen.getByRole('button', { name: 'Abrir' });
  opener.focus();
  fireEvent.click(opener);
  return { opener, dialog: screen.getByRole('dialog', { name: 'Eliminar misión' }) };
}

describe('Modal', () => {
  it('abre un diálogo con nombre y descripción y mueve el foco dentro', () => {
    render(<ModalHarness />);
    const { dialog } = openModal();

    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription('Esta acción no se puede deshacer.');
    expect(dialog).toHaveFocus();
  });

  it('Escape lo cierra y devuelve el foco al botón que lo abrió', () => {
    render(<ModalHarness />);
    const { opener, dialog } = openModal();

    fireEvent.keyDown(dialog, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('atrapa el foco: Tab en el último control vuelve al primero y Mayús+Tab al revés', () => {
    render(<ModalHarness />);
    const { dialog } = openModal();
    const close = screen.getByRole('button', { name: 'Cerrar' });
    const confirm = screen.getByRole('button', { name: 'Eliminar' });

    confirm.focus();
    fireEvent.keyDown(dialog, { key: 'Tab' });
    expect(close).toHaveFocus();

    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
    expect(confirm).toHaveFocus();
  });

  it('mantiene la estructura que usan los e2e: div[role="dialog"] dentro de un div .fixed', () => {
    render(<ModalHarness />);
    const { dialog } = openModal();

    expect(dialog.tagName).toBe('DIV');
    expect(dialog.closest('div.fixed')).not.toBeNull();
  });

  it('Mayús+Tab con el foco en el propio diálogo va al último control; Tab en medio no interviene', () => {
    render(<ModalHarness />);
    const { dialog } = openModal();
    const cancel = screen.getByRole('button', { name: 'Cancelar' });
    const confirm = screen.getByRole('button', { name: 'Eliminar' });

    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
    expect(confirm).toHaveFocus();

    cancel.focus();
    fireEvent.keyDown(dialog, { key: 'Tab' });
    fireEvent.keyDown(dialog, { key: 'Enter' });
    expect(cancel).toHaveFocus();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('sin controles enfocables Tab no saca el foco; si no se puede descartar, Escape no lo cierra', () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Procesando" dismissible={false}>
        <p>Espera un momento</p>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Procesando' });

    expect(dialog).not.toHaveAttribute('aria-describedby');
    expect(fireEvent.keyDown(dialog, { key: 'Tab' })).toBe(false);
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog).toHaveFocus();
  });

  it('si al abrir el foco no está en un elemento HTML, no intenta devolverlo al cerrar', () => {
    const activeElement = vi.spyOn(document, 'activeElement', 'get').mockReturnValue(null);
    const { rerender } = render(<Modal open onClose={() => {}} title="Aviso" />);
    activeElement.mockRestore();

    rerender(<Modal open={false} onClose={() => {}} title="Aviso" />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Toaster', () => {
  const ids: number[] = [];

  afterEach(() => {
    act(() => ids.splice(0).forEach(dismissToast));
    vi.useRealTimers();
  });

  it('anuncia los éxitos como status y los errores como alert', () => {
    render(<Toaster />);
    act(() => {
      ids.push(toast.success('Cupón añadido a tu monedero'));
      ids.push(toast.error('No tienes monedas suficientes'));
    });

    expect(screen.getByRole('status')).toHaveTextContent('Cupón añadido a tu monedero');
    expect(screen.getByRole('alert')).toHaveTextContent('No tienes monedas suficientes');
  });

  it('se cierra con su botón o cuando pasa su tiempo', () => {
    vi.useFakeTimers();
    render(<Toaster />);

    act(() => {
      ids.push(toast.info('Misión guardada'));
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar aviso' }));
    expect(screen.queryByText('Misión guardada')).not.toBeInTheDocument();

    act(() => {
      ids.push(toast.success('Perfil actualizado'));
    });
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByText('Perfil actualizado')).not.toBeInTheDocument();
  });

  it('muestra el título y no se cierra mientras el ratón o el foco están encima', () => {
    vi.useFakeTimers();
    render(<Toaster />);
    act(() => {
      ids.push(toast.error('No se ha podido guardar', { title: 'Error' }));
    });
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Error');

    fireEvent.mouseEnter(alert);
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByRole('alert')).toBeInTheDocument();

    fireEvent.mouseLeave(alert);
    fireEvent.focus(alert);
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByRole('alert')).toBeInTheDocument();

    fireEvent.blur(alert);
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
