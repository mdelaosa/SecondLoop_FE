import { fechaRelativa } from './fecha-relativa';

describe('fechaRelativa', () => {
  const ahora = new Date('2026-11-28T12:00:00Z');

  it('formatea días en español', () => {
    expect(fechaRelativa('2026-11-26T12:00:00Z', ahora)).toBe('anteayer');
    expect(fechaRelativa('2026-11-23T12:00:00Z', ahora)).toBe('hace 5 días');
  });

  it('usa "ahora mismo" por debajo de un minuto', () => {
    expect(fechaRelativa('2026-11-28T11:59:30Z', ahora)).toBe('ahora mismo');
  });
});
