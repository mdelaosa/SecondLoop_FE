import { EstadoArticulo, EstadoConservacion, Genero, Talla } from '../../models/enums';

/**
 * Datos visibles de cualquier usuario (perfil público).
 * Nombres de la tabla `usuarios` del back. Nunca incluye email, nombre real,
 * código postal ni contraseña.
 */
export interface UsuarioPublico {
  id: number;
  username: string;
  foto: string | null;
  /** Provincia del usuario. */
  localizacion: string;
  /** Fecha ISO. */
  creado_en: string;
}

/** Datos extra que solo ve el propio usuario (GET /api/usuarios/perfil). */
export interface UsuarioPropio extends UsuarioPublico {
  nombre: string;
  apellidos: string;
  email: string;
}

export type Usuario = UsuarioPublico | UsuarioPropio;

/**
 * GET /api/valoraciones/usuarios/:id (tabla `valoraciones`).
 * emisor_username y emisor_foto están propuestos al back (JOIN con usuarios);
 * hoy solo llega emisor_id.
 */
export interface Valoracion {
  id: number;
  /** DECIMAL(3,2): mysql2 lo devuelve como texto ("5.00") salvo que el pool use decimalNumbers. */
  puntuacion: number | string;
  comentario: string | null;
  /** Fecha ISO. */
  creado_en: string;
  receptor_id: number;
  /** null si el emisor borró su cuenta. */
  emisor_id: number | null;
  emisor_username?: string;
  emisor_foto?: string | null;
}

export interface FotoArticulo {
  id: number;
  imagen: string;
}

/**
 * Artículo en un listado: forma de GET /api/articulos/propios
 * (rama feature/rutas-articulos del back).
 */
export interface ArticuloPerfil {
  id: number;
  titulo: string;
  /** DECIMAL: puede llegar como texto. */
  precio: number | string;
  talla: Talla;
  genero: Genero;
  marca: string | null;
  estado_conservacion: EstadoConservacion;
  estado: EstadoArticulo;
  categoria_nombre: string;
  fotos: FotoArticulo[];
}
