import { tokenVigente } from './token';

const token = (payload: unknown) => `header.${btoa(JSON.stringify(payload))}.signature`;

describe('tokenVigente', () => {
  it('comprueba la fecha de caducidad en segundos', () => {
    const ahora = Math.floor(Date.now() / 1000);
    expect(tokenVigente(token({ exp: ahora + 60 }))).toBe(true);
    expect(tokenVigente(token({ exp: ahora }))).toBe(false);
  });

  it('rechaza tokens malformados o sin fecha válida', () => {
    for (const valor of ['invalido', 'a.!.c', `${token({ exp: 4102444800 })}.`, token({}), token({ exp: '4102444800' })]) {
      expect(tokenVigente(valor)).toBe(false);
    }
  });
});
