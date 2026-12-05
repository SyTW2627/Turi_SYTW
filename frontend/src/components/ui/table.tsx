import type { ComponentProps } from 'react';
import { cn } from './cn';

export interface TableProps extends ComponentProps<'table'> {
  /** Descripción de la tabla. Da nombre a la región desplazable y al <caption> (solo lectores de pantalla). */
  caption: string;
}

/** Tabla con scroll horizontal propio: en 360 px no desborda la página y se puede desplazar con teclado. */
export function Table({ caption, className, children, ...props }: TableProps) {
  return (
    <div role="region" aria-label={caption} tabIndex={0} className="overflow-x-auto rounded-card border border-line">
      <table className={cn('w-full border-collapse text-left text-sm', className)} {...props}>
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function THead({ className, ...props }: ComponentProps<'thead'>) {
  return <thead className={cn('bg-surface-muted text-xs text-ink-muted', className)} {...props} />;
}

export function TBody(props: ComponentProps<'tbody'>) {
  return <tbody {...props} />;
}

export function TR({ className, ...props }: ComponentProps<'tr'>) {
  return <tr className={cn('border-t border-line first:border-t-0', className)} {...props} />;
}

export function TH({ className, scope = 'col', ...props }: ComponentProps<'th'>) {
  return <th scope={scope} className={cn('px-3 py-3 font-semibold whitespace-nowrap sm:px-4', className)} {...props} />;
}

export function TD({ className, ...props }: ComponentProps<'td'>) {
  return <td className={cn('px-3 py-3 align-middle sm:px-4', className)} {...props} />;
}
