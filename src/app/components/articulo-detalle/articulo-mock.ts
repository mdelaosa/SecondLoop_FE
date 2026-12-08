import { Articulo } from '../../models/articulo';

// Datos de ejemplo con la misma forma que GET /api/articulos/:idArticulo,
// hasta que exista el servicio de artículos.
export const ARTICULO_MOCK: Articulo = {
  id: 1,
  titulo: 'Chaqueta denim vintage',
  descripcion:
    'Chaqueta vaquera de corte oversize, cuidada y sin marcas. Tejido resistente y perfecto para entretiempo.',
  precio: '38.00',
  talla: 'M',
  genero: 'UNISEX',
  marca: 'Levi’s',
  estado_conservacion: 'COMO_NUEVO',
  estado: 'PUBLICADO',
  publicado_en: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  vendido_en: null,
  categoria_id: 4,
  categoria_nombre: 'Chaquetas',
  vendedor_id: 2,
  vendedor_nombre: 'Marta',
  vendedor_username: 'marta.c',
  vendedor_foto: null,
  localizacion: 'Madrid',
  codigo_postal: '28001',
  fotos: [
    { id: 1, imagen: 'assets/articulo-detalle/chaqueta-1.jpg' },
    { id: 2, imagen: 'assets/articulo-detalle/chaqueta-2.jpg' },
    { id: 3, imagen: 'assets/articulo-detalle/chaqueta-3.jpg' },
    { id: 4, imagen: 'assets/articulo-detalle/chaqueta-4.jpg' },
  ],
  vendedor_valoracion_media: 4.9,
  vendedor_num_valoraciones: 36,
};
