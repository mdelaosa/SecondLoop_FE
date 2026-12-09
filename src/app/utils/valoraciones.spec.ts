import { Valoracion } from '../models/valoracion';
import { formatearNota, mediaValoraciones } from './valoraciones';

const v = (puntuacion: number | string): Valoracion => ({
  id: 1,
  puntuacion,
  comentario: null,
  creado_en: '2026-01-01T00:00:00Z',
  receptor_id: 1,
  emisor_id: 2,
  emisor_username: 'paula.n',
  emisor_foto: null,
});

describe('mediaValoraciones', () => {
  it('suma las puntuaciones que llegan como texto (sin concatenarlas)', () => {
    expect(mediaValoraciones([v('5.00'), v('4.00'), v(4.5)])).toBeCloseTo(4.5);
  });

  it('devuelve null sin valoraciones', () => {
    expect(mediaValoraciones([])).toBeNull();
  });
});

describe('formatearNota', () => {
  it('usa un decimal y coma', () => {
    expect(formatearNota(4.75)).toBe('4,8');
    expect(formatearNota(5)).toBe('5,0');
  });
});
