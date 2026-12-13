import { EstadoArticulo, EstadoConservacion, Genero, Talla } from '../../models/enums';

export type { Valoracion } from '../../models/valoracion';

/**
 * Datos visibles de cualquier usuario (perfil público).
 * Nombres de la tabla `usuarios` del back. Nunca incluye email, nombre real,
 * código postal ni contraseña.
 */
export interface UsuarioPublico {
  id: number;
  username: string;
  foto: string | null;
  /** Provincia del usuario; puede faltar en la tabla. */
  localizacion: string | null;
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

/** Body de PUT /api/usuarios/perfil. */
export type DatosEditablesPerfil = Pick<UsuarioPropio, 'nombre' | 'apellidos' | 'username' | 'email' | 'foto'>;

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
