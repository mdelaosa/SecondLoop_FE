export interface Conversacion {
  id: number;
  articulo_id: number;
  comprador_id: number;
  vendedor_id: number;
  creado_en: string;
  ultimo_mensaje_en?: string | null;
}
