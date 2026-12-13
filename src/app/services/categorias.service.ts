import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config';

export interface Categoria {
  id: number;
  nombre: string;
}

@Injectable({ providedIn: 'root' })
export class CategoriasService {
  private readonly http = inject(HttpClient);

  /** GET /api/categorias */
  listar(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(`${API_BASE_URL}/categorias`);
  }
}
