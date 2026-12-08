import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './api-url';

export interface AdministrationStatistics {
  articulos_publicados: number;
  articulos_vendidos: number;
  usuarios_activos: number;
  reportes_gestionados: number;
}

export interface AdministrationCategory {
  id: number;
  nombre: string;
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

  getPublishedArticles(): Observable<PublishedArticleCategory[]> {
    return this.http.get<PublishedArticleCategory[]>(`${API_BASE_URL}/articulos`);
  }
}
