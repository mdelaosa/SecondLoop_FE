import { Component, computed, DestroyRef, inject, input, model, signal } from '@angular/core';

/** Mismos límites que Multer en el back: JPG, PNG o WEBP de hasta 5 MB. */
export const TIPOS_FOTO_PERFIL = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANO_MAX_FOTO = 5 * 1024 * 1024;

/**
 * Campo de foto de perfil (Figma 27:1092): caja punteada para elegir una imagen.
 * Con foto (nueva o ya guardada) enseña una miniatura con un botón para quitarla
 * y, al quitarla, vuelve a aparecer la caja para subir otra.
 *
 * - `archivo`: la imagen nueva elegida, o null.
 * - `fotoGuardada`: URL de la foto que ya tiene el usuario; se pone a null al quitarla.
 */
@Component({
  selector: 'app-foto-perfil',
  templateUrl: './foto-perfil.html',
  styleUrl: './foto-perfil.scss',
})
export class FotoPerfil {
  readonly archivo = model<File | null>(null);
  readonly fotoGuardada = model<string | null>(null);
  readonly inputId = input('foto-perfil');
  readonly deshabilitado = input(false);

  protected readonly tipos = TIPOS_FOTO_PERFIL.join(',');
  protected readonly error = signal<string | null>(null);
  private readonly urlNueva = signal<string | null>(null);

  protected readonly preview = computed(() => this.urlNueva() ?? this.fotoGuardada());

  constructor() {
    inject(DestroyRef).onDestroy(() => this.soltarUrlNueva());
  }

  protected elegir(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) {
      return;
    }
    if (!TIPOS_FOTO_PERFIL.includes(archivo.type) || archivo.size > TAMANO_MAX_FOTO) {
      this.error.set('Solo se admiten imágenes JPG, PNG o WEBP de hasta 5 MB.');
      return;
    }
    this.error.set(null);
    this.soltarUrlNueva();
    this.urlNueva.set(URL.createObjectURL(archivo));
    this.archivo.set(archivo);
  }

  protected quitar(): void {
    this.error.set(null);
    if (this.archivo()) {
      this.soltarUrlNueva();
      this.archivo.set(null);
    } else {
      this.fotoGuardada.set(null);
    }
  }

  private soltarUrlNueva(): void {
    const url = this.urlNueva();
    if (url) {
      URL.revokeObjectURL(url);
      this.urlNueva.set(null);
    }
  }
}
