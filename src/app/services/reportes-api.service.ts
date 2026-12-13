import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CrearReporteRequest, EstadoReporte } from '../models/moderacion';
import { Rol } from '../models/rol';
import { API_BASE_URL } from './api-url';

const MAX_DETALLE_API = 255;

export type AccionModeracionApi =
  'RETIRAR_ARTICULO' | 'BLOQUEAR_USUARIO' | 'CIERRE_SIN_INFRACCION' | 'REABRIR_REPORTE';

export interface ReporteApi {
  id: number;
  motivo: string;
  detalle: string | null;
  estado: EstadoReporte;
  creado_en: string;
  usuario_reportado_id: number | null;
  emisor_id: number;
  articulo_id: number | null;
  tipo_reporte: 'Articulo' | 'Usuario';
  articulo: string | null;
  usuario_reportado_username: string | null;
  url_foto: string | null;
}

export interface ModeracionApi {
  id: number;
  accion: AccionModeracionApi;
  detalle: string | null;
  creado_en: string;
  reporte_id: number;
  moderador_id: number;
  responsable_nombre?: string | null;
  responsable_rol?: Rol | null;
}

export function moderationResponsibleLabel(moderation: ModeracionApi): string {
  const name = moderation.responsable_nombre?.trim();
  if (name) {
    return name;
  }
  if (moderation.responsable_rol === 'ADMINISTRADOR') {
    return `Administrador #${moderation.moderador_id}`;
  }
  if (moderation.responsable_rol === 'MODERADOR') {
    return `Moderador #${moderation.moderador_id}`;
  }
  return `Responsable #${moderation.moderador_id}`;
}

@Injectable({ providedIn: 'root' })
export class ReportesApiService {
  private readonly http = inject(HttpClient);
  private readonly pendingReportCountState = signal<number | null>(null);
  private readonly pendingCountErrorState = signal(false);

  readonly pendingReportCount = this.pendingReportCountState.asReadonly();
  readonly pendingCountError = this.pendingCountErrorState.asReadonly();

  async createReport(report: CrearReporteRequest): Promise<void> {
    if ((report.detalle?.length ?? 0) > MAX_DETALLE_API) {
      throw new Error(
        `El servidor actual solo admite ${MAX_DETALLE_API} caracteres en el detalle.`,
      );
    }

    await firstValueFrom(
      this.http.post(`${API_BASE_URL}/reportes`, report, {
        headers: this.authorizationHeaders(),
      }),
    );
  }

  async getPendingReports(): Promise<ReporteApi[]> {
    try {
      const reports = await this.getReports('EN_REVISION');
      const uniqueReports = [...new Map(reports.map((report) => [report.id, report])).values()];
      this.pendingReportCountState.set(uniqueReports.length);
      this.pendingCountErrorState.set(false);
      return uniqueReports;
    } catch (error) {
      this.pendingCountErrorState.set(true);
      throw error;
    }
  }

  getReviewedReports(): Promise<ReporteApi[]> {
    return this.getReports('REVISADO');
  }

  getAllReports(): Promise<ReporteApi[]> {
    return this.getReports();
  }

  async moderateReport(request: {
    accion: AccionModeracionApi;
    detalle: string | null;
    reporte_id: number;
  }): Promise<void> {
    await firstValueFrom(
      this.http.post(`${API_BASE_URL}/moderaciones`, request, {
        headers: this.authorizationHeaders(),
      }),
    );
    this.pendingReportCountState.update((count) => {
      if (count === null) {
        return null;
      }

      const countChange = request.accion === 'REABRIR_REPORTE' ? 1 : -1;
      return Math.max(0, count + countChange);
    });
    this.pendingCountErrorState.set(false);
  }

  async getModerationHistory(reportId: number): Promise<ModeracionApi[]> {
    const response = await firstValueFrom(
      this.http.get<{ historial: ModeracionApi[] | null }>(
        `${API_BASE_URL}/moderaciones/reporte/${reportId}`,
        { headers: this.authorizationHeaders() },
      ),
    );

    if (response.historial === null) {
      return [];
    }
    if (!Array.isArray(response.historial)) {
      throw new Error('El servidor devolvió un historial de moderación con formato no válido.');
    }
    return response.historial;
  }

  private async getReports(estado?: EstadoReporte): Promise<ReporteApi[]> {
    let params = new HttpParams();
    if (estado) {
      params = params.set('estado', estado);
    }

    const response = await firstValueFrom(
      this.http.get<{ reportes: ReporteApi[] | null }>(`${API_BASE_URL}/reportes`, {
        headers: this.authorizationHeaders(),
        params,
      }),
    );

    if (response.reportes === null) {
      return [];
    }
    if (!Array.isArray(response.reportes)) {
      throw new Error('El servidor devolvió una lista de reportes con formato no válido.');
    }

    return response.reportes;
  }

  private authorizationHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Inicia sesión para enviar un reporte.');
    }
    return new HttpHeaders({ authorization: token });
  }
}
