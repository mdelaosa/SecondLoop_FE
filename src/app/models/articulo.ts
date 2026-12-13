import { EstadoArticulo, EstadoConservacion, Genero, Talla } from './enums';

export interface Foto {
  id: number;
  imagen: string;
}

export type ArticuloComprado = Pick<
  Articulo,
  | 'id'
  | 'titulo'
  | 'precio'
  | 'talla'
  | 'genero'
  | 'marca'
  | 'estado_conservacion'
  | 'estado'
  | 'categoria_nombre'
  | 'fotos'
>;

export interface ArticuloFavorito {
  id: number;
  titulo: string;
  precio: number | string;
  talla: Talla;
  genero: Genero;
  marca: string | null;
  estado_conservacion: EstadoConservacion;
  estado: EstadoArticulo;
  categoria_nombre: string;
  vendedor_id: number;
  vendedor_username: string;
  localizacion: string | null;
  fotos: Foto[];
}

/**
 * Respuesta de GET /api/articulos/:idArticulo (rama feature/rutas-articulos del back).
 * Los nombres son los de la BD: no renombrar aquí sin cambiarlos en el back.
 */
export interface Articulo {
  id: number;
  titulo: string;
  descripcion: string;
  /** DECIMAL: mysql2 lo devuelve como texto ("38.00") salvo que el pool use decimalNumbers. */
  precio: number | string;
  talla: Talla;
  genero: Genero;
  marca: string | null;
  estado_conservacion: EstadoConservacion;
  estado: EstadoArticulo;
  /** Fecha ISO. */
  publicado_en: string;
  vendido_en: string | null;
  categoria_id: number;
  categoria_nombre: string;
  vendedor_id: number;
  vendedor_nombre: string;
  vendedor_username: string;
  vendedor_foto: string | null;
  /** Provincia del vendedor (usuarios.localizacion). */
  localizacion: string;
  /** Código postal del vendedor. */
  codigo_postal?: string;
  fotos: Foto[];
  // La valoración del vendedor no viene aquí: el detalle la calcula en el front con
  // GET /api/valoraciones/usuarios/:vendedor_id, igual que el perfil.
}

/** Fields omitted by GET /articulos compared with the detail response. */
export type ArticuloResumen = Omit<
  Articulo,
  'vendedor_nombre' | 'vendedor_foto' | 'vendedor_valoracion_media' | 'vendedor_num_valoraciones'
>;
