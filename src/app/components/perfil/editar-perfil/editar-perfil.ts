import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { UsuarioPropio } from '../perfil.models';
import { PerfilService } from '../perfil.service';
import { FotoPerfil } from '../../../shared/foto-perfil/foto-perfil';

/**
 * Modal "Editar perfil": el mismo formulario que el registro, con los datos del usuario
 * ya rellenos. Solo incluye los campos que acepta PUT /api/usuarios/perfil (sin
 * contraseña, provincia ni código postal).
 *
 * Foto: si se elige una imagen nueva el PUT va en multipart (campo `imagenes`); si solo
 * se quita la actual o no se toca, va en JSON con `foto` (URL o null).
 */
@Component({
  selector: 'app-editar-perfil',
  imports: [ReactiveFormsModule, FotoPerfil],
  templateUrl: './editar-perfil.html',
  styleUrl: './editar-perfil.scss',
  host: { '(document:keydown.escape)': 'cerrar.emit()' },
})
export class EditarPerfil implements OnInit {
  private readonly perfilService = inject(PerfilService);

  readonly usuario = input.required<UsuarioPropio>();

  readonly guardado = output<UsuarioPropio>();
  readonly cerrar = output<void>();

  readonly guardando = signal(false);
  readonly mensajeError = signal('');

  readonly form = new FormGroup({
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    apellidos: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    username: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3), Validators.pattern(/^\S+$/)],
    }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
  });

  /** URL de la foto actual; null si el usuario la quita. */
  readonly fotoGuardada = signal<string | null>(null);
  /** Imagen nueva elegida en el modal. */
  readonly fotoNueva = signal<File | null>(null);

  readonly fotoCambiada = computed(
    () => this.fotoNueva() !== null || this.fotoGuardada() !== (this.usuario().foto ?? null),
  );

  ngOnInit(): void {
    const u = this.usuario();
    this.form.setValue({
      nombre: u.nombre,
      apellidos: u.apellidos,
      username: u.username,
      email: u.email,
    });
    this.fotoGuardada.set(u.foto ?? null);
  }

  protected clicFondo(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cerrar.emit();
    }
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid || this.guardando()) {
      return;
    }
    this.guardando.set(true);
    this.mensajeError.set('');

    const valores = this.form.getRawValue();
    const datos = {
      nombre: valores.nombre.trim(),
      apellidos: valores.apellidos.trim(),
      username: valores.username.trim(),
      email: valores.email.trim(),
    };
    const fotoNueva = this.fotoNueva();
    try {
      const usuario = await firstValueFrom(
        fotoNueva
          ? this.perfilService.actualizarPerfilConFoto(datos, fotoNueva)
          : this.perfilService.actualizarPerfil({ ...datos, foto: this.fotoGuardada() }),
      );
      this.guardado.emit(usuario);
    } catch (error) {
      this.mensajeError.set(
        error instanceof HttpErrorResponse && error.status === 400
          ? 'Ese nombre de usuario o email ya está en uso.'
          : 'No se han podido guardar los cambios. Inténtalo de nuevo.',
      );
    } finally {
      this.guardando.set(false);
    }
  }
}
