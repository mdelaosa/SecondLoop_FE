import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Articulo } from '../../../models/articulo';
import { ArticulosApiService } from '../../../services/articulos-api.service';
import { AuthSessionService } from '../../../services/auth-session.service';
import {
  AccionModeracionApi,
  ModeracionApi,
  ReporteApi,
  ReportesApiService,
} from '../../../services/reportes-api.service';

type FiltroReportes = 'TODOS' | 'PRIORIDAD_ALTA';
type ActividadReciente = { report: ReporteApi; moderation: ModeracionApi };

@Component({
  selector: 'app-moderacion-reportes',
  imports: [RouterLink],
  templateUrl: './moderacion-reportes.html',
  styleUrl: './moderacion-reportes.scss',
})
export class ModeracionReportes {
  private readonly route = inject(ActivatedRoute);
  private readonly reportesApi = inject(ReportesApiService);
  private readonly articulosApi = inject(ArticulosApiService);
  private readonly session = inject(AuthSessionService);
  private readonly destroyRef = inject(DestroyRef);
  private articleRequestId = 0;
  private successToastTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly reports = signal<ReporteApi[]>([]);
  protected readonly selectedReportId = signal<number | null>(null);
  protected readonly articleDetail = signal<Articulo | null>(null);
  protected readonly articleLoading = signal(false);
  protected readonly articleError = signal<string | null>(null);
  protected readonly filterMenuOpen = signal(false);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly moderatorNote = signal('');
  protected readonly moderatingReportId = signal<number | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly actionSuccess = signal<string | null>(null);
  protected readonly activity = signal<ActividadReciente[]>([]);
  protected readonly activityLoading = signal(true);
  protected readonly activityError = signal<string | null>(null);
  protected readonly role = this.session.role;
  protected readonly historyRoute =
    this.route.parent?.routeConfig?.path === 'administracion'
      ? '/administracion/historial'
      : '/moderacion/historial';

  constructor() {
    this.destroyRef.onDestroy(() => this.clearSuccessToast());
    void this.loadPendingReports();
    void this.loadActivity();
  }

  protected readonly filteredReports = () => this.reports();
  protected readonly selectedReport = () =>
    this.reports().find((report) => report.id === this.selectedReportId()) ?? null;

  protected async loadPendingReports(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);

    try {
      const receivedReports = await this.reportesApi.getPendingReports();
      const reports = [
        ...new Map(receivedReports.map((report) => [report.id, report])).values(),
      ].sort((left, right) => right.id - left.id);
      this.reports.set(reports);
      const selectedReport =
        reports.find((report) => report.id === this.selectedReportId()) ?? reports[0] ?? null;
      this.selectedReportId.set(selectedReport?.id ?? null);
      void this.loadArticleDetails(selectedReport);
    } catch (error) {
      this.loadError.set(this.getErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected async loadActivity(): Promise<void> {
    this.activityLoading.set(true);
    this.activityError.set(null);

    try {
      const allReports = await this.reportesApi.getAllReports();
      const uniqueReports = [...new Map(allReports.map((report) => [report.id, report])).values()];
      const activityGroups = await Promise.all(
        uniqueReports.map(async (report) => {
          const history = await this.reportesApi.getModerationHistory(report.id);
          return history.map((moderation) => ({ report, moderation }));
        }),
      );
      this.activity.set(
        activityGroups
          .flat()
          .sort(
            (left, right) =>
              new Date(right.moderation.creado_en).getTime() -
              new Date(left.moderation.creado_en).getTime(),
          )
          .slice(0, 5),
      );
    } catch (error) {
      this.activityError.set(this.getErrorMessage(error));
    } finally {
      this.activityLoading.set(false);
    }
  }

  protected selectReport(reportId: number): void {
    this.actionError.set(null);
    this.moderatorNote.set('');
    this.selectedReportId.set(reportId);
    void this.loadArticleDetails(this.reports().find((report) => report.id === reportId) ?? null);
  }

  protected toggleFilterMenu(): void {
    this.filterMenuOpen.update((open) => !open);
  }

  protected setFilter(filter: FiltroReportes): void {
    if (filter === 'PRIORIDAD_ALTA') {
      return;
    }
    this.filterMenuOpen.set(false);
  }

  protected targetLabel(report: ReporteApi): string {
    if (report.tipo_reporte === 'Articulo') {
      return `Artículo #${report.articulo_id ?? '—'} · ${report.articulo ?? 'Sin título'}`;
    }
    const username = report.usuario_reportado_username;
    return username
      ? `Usuario @${username.replace(/^@+/, '')}`
      : `Usuario #${report.usuario_reportado_id ?? '—'}`;
  }

  protected targetTitle(report: ReporteApi): string {
    if (report.tipo_reporte === 'Articulo') {
      const selectedArticleTitle =
        report.id === this.selectedReportId() ? this.articleDetail()?.titulo : null;
      return report.articulo ?? selectedArticleTitle ?? `Artículo #${report.articulo_id ?? '—'}`;
    }
    return report.usuario_reportado_username
      ? `@${report.usuario_reportado_username.replace(/^@+/, '')}`
      : `Usuario #${report.usuario_reportado_id ?? '—'}`;
  }

  protected imageForReport(report: ReporteApi): string | null {
    const selectedArticleImage =
      report.id === this.selectedReportId() ? this.articleDetail()?.fotos[0]?.imagen : null;
    return report.url_foto ?? selectedArticleImage ?? null;
  }

  protected profileName(report: ReporteApi): string {
    if (report.tipo_reporte === 'Articulo') {
      const article = this.articleDetail();
      return article?.vendedor_username ?? article?.vendedor_nombre ?? 'Vendedor del artículo';
    }
    return report.usuario_reportado_username
      ? `@${report.usuario_reportado_username.replace(/^@+/, '')}`
      : 'Usuario reportado';
  }

  protected profileInitials(report: ReporteApi): string {
    const name = this.profileName(report).replace(/^@/, '').trim();
    const words = name.split(/[\s._-]+/).filter(Boolean);
    return words.length > 1
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();
  }

  protected profileImage(report: ReporteApi): string | null {
    return report.tipo_reporte === 'Articulo'
      ? (this.articleDetail()?.vendedor_foto ?? null)
      : report.url_foto;
  }

  protected profileId(report: ReporteApi): number | null {
    return report.tipo_reporte === 'Articulo'
      ? (this.articleDetail()?.vendedor_id ?? null)
      : report.usuario_reportado_id;
  }

  protected profileMeta(report: ReporteApi): string {
    if (report.tipo_reporte === 'Articulo') {
      return this.articleDetail()?.localizacion || 'Vendedor del artículo';
    }
    return 'El emisor del reporte permanece confidencial.';
  }

  protected reportPrice(): string {
    const price = Number(this.articleDetail()?.precio);
    return Number.isFinite(price)
      ? new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(price)
      : '';
  }

  protected isRemovalAction(accion: AccionModeracionApi): boolean {
    return accion === 'RETIRAR_ARTICULO' || accion === 'BLOQUEAR_USUARIO';
  }

  protected statusLabel(): string {
    return 'En revisión';
  }

  protected canModerate(): boolean {
    const role = this.role();
    return role === 'ADMINISTRADOR' || role === 'MODERADOR';
  }

  protected setModeratorNote(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement) {
      this.moderatorNote.set(target.value);
    }
  }

  protected async moderateReport(report: ReporteApi, accion: AccionModeracionApi): Promise<void> {
    if (this.moderatingReportId() !== null || !this.canModerate()) {
      return;
    }

    this.moderatingReportId.set(report.id);
    this.actionError.set(null);
    this.clearSuccessToast();

    try {
      await this.reportesApi.moderateReport({
        accion,
        detalle: this.moderatorNote().trim() || null,
        reporte_id: report.id,
      });
      this.reports.update((reports) => reports.filter((item) => item.id !== report.id));
      const nextReport = this.reports()[0] ?? null;
      this.selectedReportId.set(nextReport?.id ?? null);
      void this.loadArticleDetails(nextReport);
      this.moderatorNote.set('');
      this.showSuccessToast('La resolución se ha registrado correctamente.');
      await this.loadActivity();
    } catch (error) {
      this.actionError.set(this.getErrorMessage(error));
    } finally {
      this.moderatingReportId.set(null);
    }
  }

  protected formatDate(date: string): string {
    const parsedDate = new Date(date);
    return Number.isNaN(parsedDate.getTime())
      ? 'Fecha no disponible'
      : parsedDate.toLocaleString('es-ES');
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

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Inicia sesión para consultar o resolver reportes.';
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

  private showSuccessToast(message: string): void {
    this.clearSuccessToast();
    this.actionSuccess.set(message);
    this.successToastTimer = setTimeout(() => {
      this.actionSuccess.set(null);
      this.successToastTimer = null;
    }, 3000);
  }

  private clearSuccessToast(): void {
    if (this.successToastTimer !== null) {
      clearTimeout(this.successToastTimer);
      this.successToastTimer = null;
    }
    this.actionSuccess.set(null);
  }

  private async loadArticleDetails(report: ReporteApi | null): Promise<void> {
    const requestId = ++this.articleRequestId;
    this.articleDetail.set(null);
    this.articleError.set(null);

    if (!report || report.tipo_reporte !== 'Articulo' || report.articulo_id === null) {
      this.articleLoading.set(false);
      return;
    }

    this.articleLoading.set(true);
    try {
      const article = await firstValueFrom(this.articulosApi.obtenerPorId(report.articulo_id));
      if (requestId === this.articleRequestId) {
        this.articleDetail.set(article);
      }
    } catch {
      if (requestId === this.articleRequestId) {
        this.articleError.set('No se pudieron cargar los detalles adicionales del artículo.');
      }
    } finally {
      if (requestId === this.articleRequestId) {
        this.articleLoading.set(false);
      }
    }
  }
}
