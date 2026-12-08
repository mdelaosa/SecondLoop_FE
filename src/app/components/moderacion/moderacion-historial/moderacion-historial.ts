import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  AccionModeracionApi,
  ModeracionApi,
  ReporteApi,
  ReportesApiService,
} from '../../../services/reportes-api.service';

type ActividadModeracion = { report: ReporteApi; moderation: ModeracionApi };

@Component({
  selector: 'app-moderacion-historial',
  imports: [],
  templateUrl: './moderacion-historial.html',
  styleUrl: './moderacion-historial.scss',
})
export class ModeracionHistorial {
  private readonly reportesApi = inject(ReportesApiService);

  protected readonly activity = signal<ActividadModeracion[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly actionSuccess = signal<string | null>(null);
  protected readonly openActionMenuId = signal<number | null>(null);
  protected readonly undoingModerationId = signal<number | null>(null);

  constructor() {
    void this.loadHistory();
  }

  protected async loadHistory(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);

    try {
      const reports = await this.reportesApi.getAllReports();
      const uniqueReports = [...new Map(reports.map((report) => [report.id, report])).values()];
      const groups = await Promise.all(
        uniqueReports.map(async (report) => {
          const history = await this.reportesApi.getModerationHistory(report.id);
          return history.map((moderation) => ({ report, moderation }));
        }),
      );
      this.activity.set(
        groups
          .flat()
          .sort(
            (left, right) =>
              new Date(right.moderation.creado_en).getTime() -
              new Date(left.moderation.creado_en).getTime(),
          ),
      );
    } catch (error) {
      this.loadError.set(this.getErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected targetLabel(report: ReporteApi): string {
    if (report.tipo_reporte === 'Articulo') {
      return report.articulo
        ? `Artículo: ${report.articulo}`
        : `Artículo #${report.articulo_id ?? '—'}`;
    }
    const username = report.usuario_reportado_username;
    return username
      ? `Usuario @${username.replace(/^@+/, '')}`
      : `Usuario #${report.usuario_reportado_id ?? '—'}`;
  }

  protected actionLabel(accion: AccionModeracionApi): string {
    switch (accion) {
      case 'RETIRAR_ARTICULO':
        return 'Artículo retirado';
      case 'BLOQUEAR_USUARIO':
        return 'Usuario bloqueado';
      case 'CIERRE_SIN_INFRACCION':
        return 'Cerrado sin infracción';
      case 'REABRIR_REPORTE':
        return 'Reporte reabierto';
    }
  }

  protected isRemovalAction(accion: AccionModeracionApi): boolean {
    return accion === 'RETIRAR_ARTICULO' || accion === 'BLOQUEAR_USUARIO';
  }

  protected moderatorLabel(moderation: ModeracionApi): string {
    return `Moderador #${moderation.moderador_id}`;
  }

  protected canUndo(item: ActividadModeracion): boolean {
    if (item.report.estado !== 'REVISADO' || item.moderation.accion === 'REABRIR_REPORTE') {
      return false;
    }

    const latestModeration = this.activity()
      .filter((entry) => entry.report.id === item.report.id)
      .reduce<ModeracionApi | null>(
        (latest, entry) =>
          latest === null || entry.moderation.id > latest.id ? entry.moderation : latest,
        null,
      );

    return latestModeration?.id === item.moderation.id;
  }

  protected toggleActionMenu(moderationId: number): void {
    if (this.openActionMenuId() === moderationId) {
      this.openActionMenuId.set(null);
      return;
    }

    const item = this.activity().find((entry) => entry.moderation.id === moderationId);
    this.openActionMenuId.set(item && this.canUndo(item) ? moderationId : null);
  }

  protected async undoActivity(item: ActividadModeracion): Promise<void> {
    if (!this.canUndo(item) || this.undoingModerationId() !== null) {
      return;
    }

    this.undoingModerationId.set(item.moderation.id);
    this.openActionMenuId.set(null);
    this.actionError.set(null);
    this.actionSuccess.set(null);

    try {
      await this.reportesApi.moderateReport({
        accion: 'REABRIR_REPORTE',
        detalle: null,
        reporte_id: item.report.id,
      });
      this.actionSuccess.set(`El reporte REP-${item.report.id} se ha reabierto.`);
      await this.loadHistory();
    } catch (error) {
      this.actionError.set(this.getErrorMessage(error));
    } finally {
      this.undoingModerationId.set(null);
    }
  }

  protected formatDate(date: string): string {
    const parsedDate = new Date(date);
    return Number.isNaN(parsedDate.getTime())
      ? 'Fecha no disponible'
      : parsedDate.toLocaleString('es-ES');
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Inicia sesión para consultar o modificar el historial de moderación.';
      }
      if (error.status === 403) {
        return 'Tu cuenta no tiene permisos para realizar esta acción.';
      }
      const message = error.error?.message;
      return typeof message === 'string'
        ? message
        : 'No se pudo completar la operación. Inténtalo de nuevo más tarde.';
    }
    return error instanceof Error ? error.message : 'No se pudo completar la operación.';
  }
}
