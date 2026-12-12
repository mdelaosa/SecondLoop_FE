import { EstadoArticulo } from './enums';

// Ciclo de vida de un artículo visto por su propietario (M9 del enunciado).
// Única fuente: ningún componente define su propia lista de acciones o etiquetas.
// Solo sirve para pintar la interfaz; quien valida permisos y transiciones es el back.

export type AccionArticulo = 'PUBLICAR' | 'VENDIDO' | 'A_BORRADOR' | 'EDITAR' | 'ELIMINAR';

/** Acciones que se resuelven con PATCH /api/articulos/:id/estado. */
export type AccionCambioEstado = Extract<AccionArticulo, 'PUBLICAR' | 'VENDIDO' | 'A_BORRADOR'>;

/** Estados que el propietario puede poner. RETIRADO y EN_REVISION son cosa de moderación. */
export type EstadoDestino = Extract<EstadoArticulo, 'PUBLICADO' | 'BORRADOR' | 'VENDIDO'>;

/** Todas las acciones permitidas en cada estado, en el orden en que se muestran. */
export const ACCIONES_POR_ESTADO: Record<EstadoArticulo, readonly AccionArticulo[]> = {
  BORRADOR: ['PUBLICAR', 'EDITAR', 'ELIMINAR'],
  PUBLICADO: ['VENDIDO', 'EDITAR', 'A_BORRADOR'],
  EN_REVISION: [],
  RETIRADO: [],
  VENDIDO: [],
};

/** Acción que el detalle muestra como botón; el resto va al menú de tres puntos. */
export const ACCION_PRINCIPAL_POR_ESTADO: Record<EstadoArticulo, AccionArticulo | null> = {
  BORRADOR: 'PUBLICAR',
  PUBLICADO: 'VENDIDO',
  EN_REVISION: null,
  RETIRADO: null,
  VENDIDO: null,
};

export const ETIQUETAS_ACCION: Record<AccionArticulo, string> = {
  PUBLICAR: 'Publicar',
  VENDIDO: 'Marcar como vendido',
  A_BORRADOR: 'Pasar a borrador',
  EDITAR: 'Editar',
  ELIMINAR: 'Eliminar',
};

export const ESTADO_DESTINO: Record<AccionCambioEstado, EstadoDestino> = {
  PUBLICAR: 'PUBLICADO',
  VENDIDO: 'VENDIDO',
  A_BORRADOR: 'BORRADOR',
};

/** Texto y clase (nombres de Bootstrap) de la etiqueta de estado. */
export const ESTADO_BADGE: Record<EstadoArticulo, { texto: string; clase: string }> = {
  BORRADOR: { texto: 'Borrador', clase: 'text-bg-secondary' },
  PUBLICADO: { texto: 'Publicado', clase: 'text-bg-success' },
  EN_REVISION: { texto: 'En revisión', clase: 'text-bg-warning' },
  RETIRADO: { texto: 'Retirado por moderación', clase: 'text-bg-danger' },
  VENDIDO: { texto: 'Vendido', clase: 'text-bg-dark' },
};

/** Aviso que ve el propietario en el detalle cuando el artículo está bloqueado por moderación. */
export const ALERTA_ESTADO: Partial<Record<EstadoArticulo, { texto: string; clase: string }>> = {
  EN_REVISION: {
    texto: 'Este artículo está en revisión por moderación y no se puede editar.',
    clase: 'alert-warning',
  },
  RETIRADO: { texto: 'Este artículo ha sido retirado por moderación.', clase: 'alert-danger' },
};

/** Acciones que piden confirmación antes de llamar a la API. */
export const CONFIRMACION_ACCION: Partial<
  Record<AccionArticulo, { titulo: string; mensaje: string; confirmar: string; peligro: boolean }>
> = {
  VENDIDO: {
    titulo: '¿Marcar como vendido?',
    mensaje: 'Una vez marcado como vendido no podrás cambiarlo.',
    confirmar: 'Marcar como vendido',
    peligro: false,
  },
  ELIMINAR: {
    titulo: '¿Eliminar artículo?',
    mensaje: 'El artículo se borrará y no podrás recuperarlo.',
    confirmar: 'Eliminar',
    peligro: true,
  },
};

/**
 * Estados que puede enviar el formulario de artículo ("Guardar borrador" / "Publicar").
 * El front nunca manda otro estado al crear o editar. Aun así, la validación de verdad
 * tiene que estar en el back (P0 #3 de la revisión: hoy acepta cualquier estado).
 */
export type EstadoGuardado = Extract<EstadoArticulo, 'BORRADOR' | 'PUBLICADO'>;

/** Estados en los que el propietario no puede editar el artículo. */
export const ESTADOS_NO_EDITABLES: readonly EstadoArticulo[] = ['EN_REVISION', 'RETIRADO', 'VENDIDO'];

export function puedeEditar(estado: EstadoArticulo): boolean {
  return !ESTADOS_NO_EDITABLES.includes(estado);
}
