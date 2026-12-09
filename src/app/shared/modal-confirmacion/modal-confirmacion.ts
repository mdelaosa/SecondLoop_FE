import { Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';

let siguienteId = 0;

/** Ventana de confirmación (sustituye a window.confirm). Se muestra mientras esté en el DOM. */
@Component({
  selector: 'app-modal-confirmacion',
  templateUrl: './modal-confirmacion.html',
  styleUrl: './modal-confirmacion.scss',
  host: { '(document:keydown.escape)': 'cancelar.emit()' },
})
export class ModalConfirmacion {
  readonly titulo = input.required<string>();
  readonly mensaje = input.required<string>();
  readonly textoConfirmar = input('Confirmar');
  /** Botón de confirmar en rojo (acciones destructivas). */
  readonly peligro = input(false);

  readonly confirmar = output<void>();
  readonly cancelar = output<void>();

  protected readonly idTitulo = `modal-confirmacion-${++siguienteId}`;
  private readonly botonCancelar = viewChild<ElementRef<HTMLButtonElement>>('botonCancelar');

  constructor() {
    // El foco va a la opción segura: un Enter despistado no borra nada.
    afterNextRender(() => this.botonCancelar()?.nativeElement.focus());
  }

  protected clicFondo(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cancelar.emit();
    }
  }
}
