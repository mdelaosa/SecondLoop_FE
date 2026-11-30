import { Component, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ServiceAuth } from '../../services/service-auth';
import { AuthSessionService } from '../../services/auth-session.service';
import { Rol } from '../../models/rol';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {
  ServicioAuth = inject(ServiceAuth);
  private readonly session = inject(AuthSessionService);
  private readonly router = inject(Router);

  mensajeError = '';

  loginForm = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] })
  });

  async onSubmit(event: Event) {
    event.preventDefault();
    this.mensajeError = '';
    const formValue = this.loginForm.getRawValue();

    let response: { token: string };
    try {
      response = await this.ServicioAuth.loginUsuario(formValue.email, formValue.password);
    } catch (error) {
      this.mensajeError =
        error instanceof HttpErrorResponse && error.status === 401
          ? 'Email o contraseña incorrectos'
          : 'No se pudo iniciar sesión. Inténtalo de nuevo.';
      return;
    }

    try {
      const role: Rol | null = await this.ServicioAuth.obtenerRolUsuario(response.token);
      if (!role) {
        this.session.logout();
        this.mensajeError = 'No se pudo verificar el rol de la cuenta. Inténtalo de nuevo.';
        return;
      }
      this.session.setAuthenticated(response.token, role);
      await this.router.navigateByUrl(
        role === 'MODERADOR' || role === 'ADMINISTRADOR' ? '/moderacion' : '/',
      );
    } catch {
      this.session.logout();
      this.mensajeError = 'No se pudo verificar el rol de la cuenta. Inténtalo de nuevo.';
    }
  }
}



