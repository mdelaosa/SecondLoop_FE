import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config';
import type { Articulo, ArticuloComprado, ArticuloFavorito, ArticuloResumen } from '../models/articulo';

interface RespuestaFavorito {
  articuloId: number;
  isFavorite: boolean;
}

@Injectable({ providedIn: 'root' })
export class ArticuloService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/articulos`;

  getAll(): Observable<ArticuloResumen[]> {
    return this.http.get<ArticuloResumen[]>(this.apiUrl);
  }

  getById(id: number): Observable<Articulo> {
    return this.http.get<Articulo>(`${this.apiUrl}/${id}`);
  }

  getFavoritos(): Observable<ArticuloFavorito[]> {
    return this.http.get<ArticuloFavorito[]>(`${this.apiUrl}/favoritos`);
  }

  getComprados(): Observable<ArticuloComprado[]> {
    return this.http.get<ArticuloComprado[]>(`${this.apiUrl}/comprados`);
  }

  toggleFavorito(id: number): Observable<RespuestaFavorito> {
    return this.http.post<RespuestaFavorito>(`${this.apiUrl}/${id}/favorito`, {});
  }
}
