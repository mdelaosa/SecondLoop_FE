import { IMAGES_BASE_URL } from '../config';

/**
 * URL pública de una imagen que guarda la base.
 *
 * La base guarda a veces la URL completa y a veces solo el nombre del archivo, así que
 * cualquier valor que no sea absoluto se resuelve contra el directorio de imágenes.
 */
export function urlImagen(valor: string | null | undefined): string | null {
  const imagen = valor?.trim();

  if (!imagen) {
    return null;
  }

  return /^https?:\/\//i.test(imagen) ? imagen : `${IMAGES_BASE_URL}/${imagen}`;
}
