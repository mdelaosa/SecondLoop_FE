import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Articulo } from '../models/articulo';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class ArticulosApiService {
  private readonly http = inject(HttpClient);

  obtenerPorId(id: number): Observable<Articulo> {
    return this.http.get<Articulo>(`${API_BASE_URL}/articulos/${id}`);
  }
}
