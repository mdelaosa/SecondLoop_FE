import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config';
import type { Articulo, ArticuloResumen } from '../models/articulo';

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
}
