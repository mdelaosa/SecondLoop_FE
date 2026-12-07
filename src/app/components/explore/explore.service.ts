import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface ApiArticle {
  id: number;
  categoria_id: number;
  titulo: string;
  descripcion: string;
  precio: number | string;
  talla: string;
  genero: 'H' | 'M' | 'UNISEX';
  marca: string | null;
  estado_conservacion: 'NUEVO' | 'COMO_NUEVO' | 'BUEN_ESTADO' | 'ACEPTABLE';
  categoria_nombre: string;
  localizacion: string | null;
  fotos?: { id: number; imagen: string }[];
}

@Injectable({ providedIn: 'root' })
export class ExploreService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/articulos';

  getArticles(): Observable<ApiArticle[]> {
    return this.http.get<ApiArticle[]>(this.apiUrl);
  }
}
