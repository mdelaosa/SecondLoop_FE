import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { IMAGES_BASE_URL } from '../../config';
import { ArticuloPerfil, UsuarioPropio, UsuarioPublico, Valoracion } from './perfil.models';

/**
 * Datos de ejemplo mientras no exista el servicio HTTP.
 * Al conectar, cada método se sustituye por su llamada manteniendo la firma.
 * Ojo: el back envuelve las respuestas ({ message, usuario }, { message, valoraciones }…),
 * así que hay que extraer el campo con map().
 */
@Injectable({ providedIn: 'root' })
export class PerfilService {
  private readonly fotoMock = `${IMAGES_BASE_URL}/blazer-lino.jpg`;

  /** GET /api/usuarios/perfil (con token) → { message, usuario }. */
  getPerfilPropio(): Observable<UsuarioPropio> {
    return of({
      id: 1,
      username: 'clara.m',
      foto: null,
      localizacion: 'Madrid',
      creado_en: '2023-03-14T10:00:00Z',
      nombre: 'Clara',
      apellidos: 'Martín López',
      email: 'clara@example.com',
    });
  }

  /** PENDIENTE EN EL BACK: GET /api/usuarios/:id (perfil público) no existe todavía. */
  getUsuario(id: number): Observable<UsuarioPublico> {
    return of({
      id,
      username: 'clara.m',
      foto: null,
      localizacion: 'Madrid',
      creado_en: '2023-03-14T10:00:00Z',
    });
  }

  /** GET /api/articulos/propios (con token): todos los estados, con fotos. */
  getMisArticulos(): Observable<ArticuloPerfil[]> {
    return of(this.articulos());
  }

  /**
   * Perfil público: solo PUBLICADO.
   * PENDIENTE EN EL BACK: GET /api/usuarios/:id/articulos devuelve hoy todos los estados
   * (incluidos borradores) y sin fotos.
   */
  getArticulosPublicados(usuarioId: number): Observable<ArticuloPerfil[]> {
    return of(this.articulos().filter((a) => a.estado === 'PUBLICADO'));
  }

  /** GET /api/valoraciones/usuarios/:id → { message, valoraciones }. */
  getValoraciones(usuarioId: number): Observable<Valoracion[]> {
    const base = { receptor_id: usuarioId, emisor_foto: null };
    return of([
      {
        ...base,
        id: 1,
        puntuacion: '5.00',
        comentario:
          'La prenda estaba impecable y era exactamente como en las fotos. Envío rapidísimo y comunicación muy fácil.',
        creado_en: '2026-11-16T09:00:00Z',
        emisor_id: 3,
        emisor_username: 'paula.n',
      },
      {
        ...base,
        id: 2,
        puntuacion: '5.00',
        comentario:
          'Todo perfecto. El paquete estaba muy cuidado y Clara fue encantadora resolviendo mis dudas sobre la talla.',
        creado_en: '2026-10-30T09:00:00Z',
        emisor_id: 4,
        emisor_username: 'elena.r',
      },
      {
        ...base,
        id: 3,
        puntuacion: '4.00',
        comentario: 'Muy buena experiencia y descripción precisa. La volvería a comprar sin dudar.',
        creado_en: '2026-09-18T09:00:00Z',
        emisor_id: 5,
        emisor_username: 'sofia.t',
      },
      {
        ...base,
        id: 4,
        puntuacion: '5.00',
        comentario: null,
        creado_en: '2026-08-20T09:00:00Z',
        emisor_id: null,
      },
    ]);
  }

  private articulos(): ArticuloPerfil[] {
    const base = {
      fotos: [{ id: 1, imagen: this.fotoMock }],
      genero: 'M' as const,
      estado_conservacion: 'COMO_NUEVO' as const,
      categoria_nombre: 'Chaquetas',
    };
    return [
      { ...base, id: 1, titulo: 'Blazer de lino crudo', precio: '38.00', talla: 'M', marca: 'Massimo Dutti', estado: 'PUBLICADO' },
      { ...base, id: 2, titulo: 'Camisa de algodón', precio: '18.00', talla: 'S', marca: 'COS', estado: 'VENDIDO' },
      { ...base, id: 3, titulo: 'Pantalón sastre', precio: '25.50', talla: 'M', marca: null, estado: 'EN_REVISION' },
      { ...base, id: 4, titulo: 'Chaqueta ligera', precio: '30.00', talla: 'L', genero: 'UNISEX', marca: 'Zara', estado: 'BORRADOR' },
      { ...base, id: 5, titulo: 'Vestido midi', precio: '22.00', talla: 'UNICA', marca: null, estado: 'RETIRADO', fotos: [] },
    ];
  }
}
