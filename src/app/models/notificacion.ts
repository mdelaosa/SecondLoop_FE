export interface Notificacion {
  id: number;
  titulo: string;
  mensaje: string;
  creado_en: string;
  leido_en: string | null;
  usuario_id: number;
}
