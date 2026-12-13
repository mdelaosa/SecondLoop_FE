import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  MOTIVOS_REPORTE_ARTICULO,
  MOTIVOS_REPORTE_USUARIO,
  MotivoReporteArticulo,
  MotivoReporteUsuario,
  TipoReporte,
} from '../../models/moderacion';
import { ReportesApiService } from '../../services/reportes-api.service';
import { urlImagen } from '../../utils/imagen';

export interface ArticuloReporteTarget {
  id: number;
  titulo: string;
  imagen: string | null;
  precio: string;
  conservacion: string;
}

export interface UsuarioReporteTarget {
  id: number;
  username: string | null;
  foto: string | null;
  valoracion: number | null;
  numValoraciones: number;
}

@Component({
  selector: 'app-report-dialog',
  imports: [ReactiveFormsModule],
  templateUrl: './report-dialog.html',
  styleUrl: './report-dialog.scss',
})
export class ReportDialog {
  readonly articulo = input<ArticuloReporteTarget | null>(null);
  readonly usuario = input.required<UsuarioReporteTarget>();
  readonly tipoInicial = input<TipoReporte>('articulo');
  readonly close = output<void>();
  readonly submitted = output<TipoReporte>();

  protected readonly activeType = signal<TipoReporte>('articulo');
  protected readonly sending = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly fotoArticuloRota = signal(false);
  protected readonly fotoUsuarioRota = signal(false);
  protected readonly urlImagen = urlImagen;
  protected readonly motivos = () =>
    this.activeType() === 'usuario' ? MOTIVOS_REPORTE_USUARIO : MOTIVOS_REPORTE_ARTICULO;

  private readonly reportApi = inject(ReportesApiService);

  protected readonly form = new FormGroup({
    motivo: new FormControl<MotivoReporteArticulo | MotivoReporteUsuario | null>(
      null,
      Validators.required,
    ),
    detalle: new FormControl('', Validators.maxLength(500)),
  });

  constructor() {
    effect(() => {
      this.activeType.set(this.tipoInicial());
      this.articulo();
      this.usuario();
      this.fotoArticuloRota.set(false);
      this.fotoUsuarioRota.set(false);
    });
  }

  protected selectType(type: TipoReporte): void {
    if (this.sending() || (type === 'articulo' && !this.articulo())) {
      return;
    }

    this.activeType.set(type);
    this.errorMessage.set(null);
    this.form.reset({ motivo: null, detalle: '' });
  }

  protected requestClose(): void {
    if (!this.sending()) {
      this.close.emit();
    }
  }

  protected detailExceedsBackendLimit(): boolean {
    return (this.form.controls.detalle.value?.length ?? 0) > 255;
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid || this.sending()) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.detailExceedsBackendLimit()) {
      this.errorMessage.set('El servidor actual solo admite 255 caracteres en el detalle.');
      return;
    }

    const { motivo, detalle } = this.form.getRawValue();
    if (!motivo) {
      return;
    }

    const type = this.activeType();
    const articulo = this.articulo();
    const usuario = this.usuario();
    if (type === 'articulo' && !articulo) {
      return;
    }

    this.sending.set(true);
    this.errorMessage.set(null);
    try {
      await this.reportApi.createReport({
        motivo,
        detalle: detalle?.trim() || null,
        articulo_id: type === 'articulo' ? articulo!.id : null,
        usuario_reportado_id: type === 'usuario' ? usuario.id : null,
      });
      this.submitted.emit(type);
    } catch (error) {
      this.errorMessage.set(this.getErrorMessage(error));
    } finally {
      this.sending.set(false);
    }
  }

  protected userInitials(): string {
    const username = this.usuario().username ?? '';
    const initials = username
      .replace(/^@/, '')
      .split(/[.\s]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
    return initials || 'U';
  }

  protected userLabel(): string {
    const username = (this.usuario().username ?? '').replace(/^@+/, '');
    return username ? `@${username}` : `Usuario #${this.usuario().id}`;
  }

  protected userRating(): string | null {
    const { valoracion, numValoraciones } = this.usuario();
    if (valoracion === null || numValoraciones === 0) {
      return null;
    }
    return `${new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(valoracion)} · ${numValoraciones} valoraciones`;
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if ([401, 403].includes(error.status)) {
        return 'Inicia sesión para enviar un reporte.';
      }
      const message = error.error?.message;
      return typeof message === 'string'
        ? message
        : 'No se pudo enviar el reporte. Inténtalo de nuevo.';
    }
    return error instanceof Error
      ? error.message
      : 'No se pudo enviar el reporte. Inténtalo de nuevo.';
  }
}
