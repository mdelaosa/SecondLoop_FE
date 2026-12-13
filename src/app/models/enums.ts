// Valores idénticos a src/constants/enums.js y al esquema de SecondLoop_BE.
// Si el back cambia un valor, hay que cambiarlo también aquí.

export type Talla = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'UNICA';
export type Genero = 'H' | 'M' | 'UNISEX';
export type EstadoConservacion = 'NUEVO' | 'COMO_NUEVO' | 'BUEN_ESTADO' | 'ACEPTABLE';
export type EstadoArticulo = 'BORRADOR' | 'PUBLICADO' | 'EN_REVISION' | 'RETIRADO' | 'VENDIDO';

// Textos que se muestran en la interfaz para cada código.

export const ETIQUETA_TALLA: Record<Talla, string> = {
  XS: 'XS',
  S: 'S',
  M: 'M',
  L: 'L',
  XL: 'XL',
  XXL: 'XXL',
  UNICA: 'Única',
};

export const ETIQUETA_GENERO = {
  H: 'Hombre',
  M: 'Mujer',
  UNISEX: 'Unisex',
} as const satisfies Record<Genero, string>;

export const ETIQUETA_CONSERVACION: Record<EstadoConservacion, string> = {
  NUEVO: 'Nuevo',
  COMO_NUEVO: 'Como nuevo',
  BUEN_ESTADO: 'Buen estado',
  ACEPTABLE: 'Aceptable',
};

export const ETIQUETA_ESTADO_ARTICULO: Record<EstadoArticulo, string> = {
  BORRADOR: 'Borrador',
  PUBLICADO: 'Publicado',
  EN_REVISION: 'En revisión',
  RETIRADO: 'Retirado',
  VENDIDO: 'Vendido',
};
