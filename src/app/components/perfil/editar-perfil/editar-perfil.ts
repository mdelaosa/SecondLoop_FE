import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { UsuarioPropio } from '../perfil.models';
import { PerfilService } from '../perfil.service';

/**
 * Modal "Editar perfil": el mismo formulario que el registro, con los datos del usuario
 * ya rellenos. Solo incluye los campos que acepta PUT /api/usuarios/perfil (sin
 * contraseña, provincia ni código postal).
 */
@Component({
  selector: 'app-editar-perfil',
  imports: [ReactiveFormsModule],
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
    foto: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    const u = this.usuario();
    this.form.setValue({
      nombre: u.nombre,
      apellidos: u.apellidos,
      username: u.username,
      email: u.email,
      foto: u.foto ?? '',
    });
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
    try {
      const usuario = await firstValueFrom(
        this.perfilService.actualizarPerfil({
          nombre: valores.nombre.trim(),
          apellidos: valores.apellidos.trim(),
          username: valores.username.trim(),
          email: valores.email.trim(),
          foto: valores.foto.trim() || null,
        }),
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
