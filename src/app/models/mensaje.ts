export interface Mensaje {
  id: number;
  mensaje: string;
  enviado_en: string;
  leido_en: string | null;
  conversacion_id: number;
  emisor_id: number;
  // Lo manda el backend para poder nombrar a la otra persona en el hilo.
  emisor_username?: string;
}
