import { Valoracion } from '../models/valoracion';

const formatoNota = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Puntuaciones como número: el back manda el DECIMAL como texto ("5.00"). */
export function puntuaciones(valoraciones: Valoracion[]): number[] {
  return valoraciones.map((v) => Number(v.puntuacion));
}

/** Media de las valoraciones; null si no hay ninguna (evita NaN). */
export function mediaValoraciones(valoraciones: Valoracion[]): number | null {
  const p = puntuaciones(valoraciones);
  return p.length ? p.reduce((suma, n) => suma + n, 0) / p.length : null;
}

/** Nota con un decimal y coma: 4.75 → "4,8". */
export function formatearNota(nota: number): string {
  return formatoNota.format(nota);
}
