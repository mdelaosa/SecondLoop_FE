/** Checks the JWT expiry only; the backend remains responsible for verifying its signature. */
export function tokenVigente(token: string): boolean {
  const partes = token.split('.');
  if (partes.length !== 3 || !partes[0] || !partes[1] || !partes[2]) {
    return false;
  }

  try {
    const carga: unknown = JSON.parse(atob(partes[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof carga !== 'object' || carga === null || !('exp' in carga)) {
      return false;
    }
    return typeof carga.exp === 'number' && Number.isFinite(carga.exp) && carga.exp > Date.now() / 1000;
  } catch {
    return false;
  }
}
