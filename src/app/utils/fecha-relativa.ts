const relativa = new Intl.RelativeTimeFormat('es-ES', { numeric: 'auto' });

const UNIDADES: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['week', 7 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
];

/** Convierte una fecha ISO en un texto como "hace 2 días" o "ayer". */
export function fechaRelativa(iso: string, ahora: Date = new Date()): string {
  const segundos = (new Date(iso).getTime() - ahora.getTime()) / 1000;
  for (const [unidad, valor] of UNIDADES) {
    if (Math.abs(segundos) >= valor) {
      return relativa.format(Math.round(segundos / valor), unidad);
    }
  }
  return 'ahora mismo';
}
