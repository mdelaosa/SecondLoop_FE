export interface Notificacion {
  id: number;
  titulo: string;
  mensaje: string;
  creado_en: string;
  leido_en: string | null;
  usuario_id: number;
  // De qué avisa y sobre qué, para poder llevar al usuario al sitio correcto.
  tipo?: string | null;
  referencia_id?: number | null;
}
