export type ResultadoModeracion = 'REACTIVADO' | 'RETIRADO';

export interface ReporteModeracion {
  id: string;
  articuloId: number;
  articulo: string;
  imagen: string;
  precio: number;
  prioridad: 'ALTA' | 'NORMAL';
  motivo: string;
  descripcion: string;
  fecha: string;
  estado: 'PENDIENTE' | 'RESUELTO';
  notaModerador: string;
  vendedor: {
    id: number;
    username: string;
    iniciales: string;
    ventas: number;
    valoracion: number;
  };
}

export interface ActividadModeracion {
  id: string;
  resultado: ResultadoModeracion;
  accion: string;
  articulo: string;
  reporteId: string;
  moderador: string;
  fecha: string;
}
