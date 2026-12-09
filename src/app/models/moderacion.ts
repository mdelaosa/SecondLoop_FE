export const MOTIVOS_REPORTE_ARTICULO = [
  'Producto falsificado',
  'Contenido inapropiado',
  'Información engañosa',
  'Artículo prohibido',
  'Fotografías incorrectas',
  'Otro motivo',
] as const;

export const MOTIVOS_REPORTE_USUARIO = [
  'Comportamiento inapropiado',
  'Posible estafa',
  'Spam o publicidad',
  'Suplantación de identidad',
  'Acoso en los mensajes',
  'Otro motivo',
] as const;

export type MotivoReporteArticulo = (typeof MOTIVOS_REPORTE_ARTICULO)[number];
export type MotivoReporteUsuario = (typeof MOTIVOS_REPORTE_USUARIO)[number];
export type TipoReporte = 'articulo' | 'usuario';
export type ResultadoModeracion = 'REACTIVADO' | 'RETIRADO';
export type EstadoReporte = 'EN_REVISION' | 'REVISADO';

export interface CrearReporteRequest {
  motivo: MotivoReporteArticulo | MotivoReporteUsuario;
  detalle: string | null;
  articulo_id: number | null;
  usuario_reportado_id: number | null;
}

export interface ReporteModeracion {
  id: number;
  codigo: string;
  articuloId: number;
  articulo: string;
  imagen: string | null;
  precio: number;
  motivo: string;
  descripcion: string;
  fecha: string;
  estado: EstadoReporte;
  notaModerador: string;
  vendedor: {
    id: number;
    username: string;
    iniciales: string;
    ventas: number;
    valoracion: number | null;
  };
}

export interface ActividadModeracion {
  id: number;
  resultado: ResultadoModeracion;
  accion: string;
  articulo: string;
  reporteId: number;
  reporteCodigo: string;
  moderador: string;
  fecha: string;
}
