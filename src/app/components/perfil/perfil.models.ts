import { EstadoArticulo, EstadoConservacion, Genero, Talla } from '../../models/enums';

export type { Valoracion } from '../../models/valoracion';

/**
 * Datos visibles de cualquier usuario (perfil público).
 * Nombres de la tabla `usuarios` del back. Nunca incluye email, nombre real,
 * código postal ni contraseña.
 */
export interface UsuarioPublico {
  id: number;
  /** null mientras el back no tenga GET /api/usuarios/:id (ver PerfilService.getUsuario). */
  username: string | null;
  foto: string | null;
  /** Provincia del usuario; puede faltar en la tabla. */
  localizacion: string | null;
  /** Fecha ISO; null mientras el back no tenga GET /api/usuarios/:id. */
  creado_en: string | null;
}

/** Datos extra que solo ve el propio usuario (GET /api/usuarios/perfil). */
export interface UsuarioPropio extends UsuarioPublico {
  username: string;
  creado_en: string;
  nombre: string;
  apellidos: string;
  email: string;
}

export type Usuario = UsuarioPublico | UsuarioPropio;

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
  /** No viene en GET /api/usuarios/:id/articulos. */
  categoria_nombre?: string;
  fotos: FotoArticulo[];
}
