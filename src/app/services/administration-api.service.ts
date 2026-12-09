import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Rol } from '../models/rol';
import { API_BASE_URL } from './api-url';

export interface AdministrationStatistics {
  articulos_publicados: number;
  articulos_vendidos: number;
  usuarios_activos: number;
  reportes_gestionados: number;
  porcentaje_contenido_seguro: number;
  valoracion_media: number;
  grafica_ultimos_6_meses: AdministrationMonthlyStatistic[];
}

export interface AdministrationMonthlyStatistic {
  mes: string;
  publicados: number;
  vendidos: number;
}

export interface AdministrationCategory {
  id: number;
  nombre: string;
}

export interface AdministrationUser {
  id: number;
  nombre: string;
  apellidos: string;
  username: string;
  email: string;
  rol: Rol;
  esta_activo: number;
  creado_en: string;
}

export interface AdministrationUsersResponse {
  message: string;
  usuarios: AdministrationUser[];
}

export interface PublishedArticleCategory {
  categoria_id: number;
}

@Injectable({ providedIn: 'root' })
export class AdministrationApiService {
  private readonly http = inject(HttpClient);

  getStatistics(): Observable<AdministrationStatistics> {
    return this.http.get<AdministrationStatistics>(`${API_BASE_URL}/estadisticas`);
  }

  getCategories(): Observable<AdministrationCategory[]> {
    return this.http.get<AdministrationCategory[]>(`${API_BASE_URL}/categorias`);
  }

  createCategory(nombre: string): Observable<AdministrationCategory> {
    return this.http.post<AdministrationCategory>(`${API_BASE_URL}/categorias`, { nombre });
  }

  updateCategory(id: number, nombre: string): Observable<AdministrationCategory> {
    return this.http.put<AdministrationCategory>(`${API_BASE_URL}/categorias/${id}`, { nombre });
  }

  deleteCategory(id: number): Observable<AdministrationCategory> {
    return this.http.delete<AdministrationCategory>(`${API_BASE_URL}/categorias/${id}`);
  }

  getUsers(): Observable<AdministrationUser[]> {
    return this.http
      .get<AdministrationUsersResponse>(`${API_BASE_URL}/usuarios`)
      .pipe(map((response) => response.usuarios));
  }

  updateUserRole(id: number, rol: Rol): Observable<unknown> {
    return this.http.patch(`${API_BASE_URL}/usuarios/${id}/rol`, { rol });
  }

  updateUserStatus(id: number, estado: 0 | 1): Observable<unknown> {
    return this.http.patch(`${API_BASE_URL}/usuarios/${id}/estado`, { estado });
  }

  getPublishedArticles(): Observable<PublishedArticleCategory[]> {
    return this.http.get<PublishedArticleCategory[]>(`${API_BASE_URL}/articulos`);
  }
}
