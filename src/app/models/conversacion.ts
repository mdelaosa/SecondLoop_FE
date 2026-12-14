export interface Conversacion {
  id: number;
  articulo_id: number;
  comprador_id: number;
  vendedor_id: number;
  creado_en: string;
  ultimo_mensaje_en?: string | null;
  ultimo_mensaje_sin_leer?: number;
  // Los agrega la bandeja (GET /conversaciones); el alta de una conversación no los trae.
  articulo_titulo?: string;
  /** Foto del artículo; la API la manda para cualquier estado, no solo para los publicados. */
  articulo_foto?: string | null;
  interlocutor_username?: string;
}
