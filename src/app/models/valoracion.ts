/**
 * GET /api/valoraciones/usuarios/:id: tabla `valoraciones` + JOIN con `usuarios`
 * para el autor (emisor_username, emisor_foto). Nunca trae email ni otros datos personales.
 */
export interface Valoracion {
  id: number;
  /** DECIMAL(3,2): mysql2 lo devuelve como texto ("5.00") salvo que el pool use decimalNumbers. */
  puntuacion: number | string;
  comentario: string | null;
  /** Fecha ISO. */
  creado_en: string;
  receptor_id: number;
  /** null si el emisor borró su cuenta. */
  emisor_id: number | null;
  /** null si el emisor borró su cuenta (requiere LEFT JOIN en el back). */
  emisor_username: string | null;
  /** URL de la foto del emisor; null si borró su cuenta. */
  emisor_foto: string | null;
}
