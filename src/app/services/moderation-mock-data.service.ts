import { Injectable, signal } from '@angular/core';
import { ActividadModeracion, ReporteModeracion, ResultadoModeracion } from '../models/moderacion';

// Al conectar Backend, obtener de la BD el reporte, el motivo/estado/prioridad y la fecha;
// del artículo, nombre/precio/fotos; del vendedor, usuario/ventas/valoración; y del historial,
// la decisión, nota, moderador responsable y fecha de resolución.
const INITIAL_REPORTS: ReporteModeracion[] = [
  {
    id: 'REP-1842',
    articuloId: 1842,
    articulo: 'Mocasines granate',
    imagen: '/assets/moderacion/report-mocasines.jpeg',
    precio: 41,
    prioridad: 'ALTA',
    motivo: 'Posible producto falsificado',
    descripcion: 'El usuario indica que varios detalles del producto no coinciden con un artículo original.',
    fecha: 'Hoy, 10:24',
    estado: 'PENDIENTE',
    notaModerador: 'Hemos revisado el artículo y tomado una decisión según nuestras normas de publicación.',
    vendedor: {
      id: 1,
      username: '@lucia.loop',
      iniciales: 'LM',
      ventas: 43,
      valoracion: 4.8,
    },
  },
  {
    id: 'REP-1839',
    articuloId: 1839,
    articulo: 'Reloj esfera dorada',
    imagen: '/assets/moderacion/report-reloj.jpeg',
    precio: 58,
    prioridad: 'NORMAL',
    motivo: 'Fotografías no corresponden',
    descripcion: 'Las fotografías del anuncio parecen no corresponder con el artículo recibido.',
    fecha: 'Ayer, 18:10',
    estado: 'PENDIENTE',
    notaModerador: '',
    vendedor: {
      id: 2,
      username: '@marina.vintage',
      iniciales: 'MV',
      ventas: 21,
      valoracion: 4.6,
    },
  },
  {
    id: 'REP-1835',
    articuloId: 1835,
    articulo: 'Bolso edición especial',
    imagen: '/assets/moderacion/report-bolso.jpeg',
    precio: 72,
    prioridad: 'NORMAL',
    motivo: 'Descripción engañosa',
    descripcion: 'La descripción del anuncio puede inducir a error sobre el estado del artículo.',
    fecha: 'Ayer, 12:45',
    estado: 'PENDIENTE',
    notaModerador: '',
    vendedor: {
      id: 3,
      username: '@pablo.second',
      iniciales: 'PS',
      ventas: 12,
      valoracion: 4.4,
    },
  },
  {
    id: 'REP-1831',
    articuloId: 1831,
    articulo: 'Vestido floral',
    imagen: '/mock/blazer-lino.jpg',
    precio: 32,
    prioridad: 'NORMAL',
    motivo: 'Información incorrecta',
    descripcion: 'La información del anuncio requiere una nueva revisión.',
    fecha: 'Hoy, 09:14',
    estado: 'RESUELTO',
    notaModerador: '',
    vendedor: {
      id: 4,
      username: '@ana.moda',
      iniciales: 'AM',
      ventas: 18,
      valoracion: 4.7,
    },
  },
  {
    id: 'REP-1828',
    articuloId: 1828,
    articulo: 'Zapatillas edición limitada',
    imagen: '/assets/moderacion/report-mocasines.jpeg',
    precio: 64,
    prioridad: 'NORMAL',
    motivo: 'Producto no permitido',
    descripcion: 'El artículo necesita una nueva revisión por parte del equipo.',
    fecha: 'Ayer, 16:42',
    estado: 'RESUELTO',
    notaModerador: '',
    vendedor: {
      id: 5,
      username: '@ana.p',
      iniciales: 'AP',
      ventas: 27,
      valoracion: 4.5,
    },
  },
];

const INITIAL_ACTIVITY: ActividadModeracion[] = [
  {
    id: 'ACT-1831',
    resultado: 'REACTIVADO',
    accion: 'Artículo reactivado',
    articulo: 'Vestido floral',
    reporteId: 'REP-1831',
    moderador: 'Por ti',
    fecha: 'Hoy, 09:14',
  },
  {
    id: 'ACT-1828',
    resultado: 'RETIRADO',
    accion: 'Artículo retirado',
    articulo: 'Zapatillas edición limitada',
    reporteId: 'REP-1828',
    moderador: 'Por Ana P.',
    fecha: 'Ayer, 16:42',
  },
];

@Injectable({ providedIn: 'root' })
export class ModerationMockDataService {
  private readonly reportState = signal(INITIAL_REPORTS);
  private readonly activityState = signal(INITIAL_ACTIVITY);

  readonly reports = this.reportState.asReadonly();
  readonly activities = this.activityState.asReadonly();

  updateNote(reportId: string, note: string): void {
    this.reportState.update((reports) =>
      reports.map((report) =>
        report.id === reportId ? { ...report, notaModerador: note } : report,
      ),
    );
  }

  resolveReport(
    reportId: string,
    resultado: ResultadoModeracion,
    moderador: string,
  ): void {
    const report = this.reportState().find((item) => item.id === reportId);
    if (!report) {
      throw new Error(`No se encontró el reporte ${reportId}.`);
    }

    this.reportState.update((reports) =>
      reports.map((item) =>
        item.id === reportId ? { ...item, estado: 'RESUELTO' } : item,
      ),
    );

    this.activityState.update((activities) => [
      {
        id: `ACT-${reportId}`,
        resultado,
        accion: resultado === 'REACTIVADO' ? 'Artículo reactivado' : 'Artículo retirado',
        articulo: report.articulo,
        reporteId: report.id,
        moderador,
        fecha: 'Ahora',
      },
      ...activities,
    ]);
  }

  undoResolution(activityId: string): void {
    const activity = this.activityState().find((item) => item.id === activityId);
    if (!activity) {
      throw new Error(`No se encontró la actividad ${activityId}.`);
    }

    const report = this.reportState().find((item) => item.id === activity.reporteId);
    if (!report || report.estado !== 'RESUELTO') {
      throw new Error(`No se puede deshacer la actividad ${activityId}.`);
    }

    this.reportState.update((reports) =>
      reports.map((item) =>
        item.id === report.id ? { ...item, estado: 'PENDIENTE' } : item,
      ),
    );
    this.activityState.update((activities) =>
      activities.filter((item) => item.id !== activityId),
    );
  }
}
