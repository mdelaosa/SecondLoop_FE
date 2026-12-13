import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ServiceAuth } from '../../services/service-auth';
import { AuthSessionService } from '../../services/auth-session.service';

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

  readonly mensajeError = signal(
    inject(ActivatedRoute).snapshot.queryParamMap.get('sesion') === 'expirada'
      ? 'Tu sesión ha caducado o ya no es válida. Inicia sesión de nuevo.'
      : '',
  );

  loginForm = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] })
  });

  async onSubmit(event: Event) {
    event.preventDefault();
    this.mensajeError.set('');
    const formValue = this.loginForm.getRawValue();

    let response: { token: string };
    try {
      response = await this.ServicioAuth.loginUsuario(formValue.email, formValue.password);
    } catch (error) {
      this.mensajeError.set(this.obtenerMensajeErrorLogin(error));
      return;
    }

    try {
      const profile = await this.ServicioAuth.obtenerPerfilUsuario(response.token);
      if (!profile) {
        this.session.logout();
        this.mensajeError.set('No se pudo verificar el rol de la cuenta. Inténtalo de nuevo.');
        return;
      }
      this.session.setAuthenticated(response.token, profile);
      await this.router.navigateByUrl(
        profile.rol === 'MODERADOR' || profile.rol === 'ADMINISTRADOR' ? '/moderacion' : '/',
      );
    } catch {
      this.session.logout();
      this.mensajeError.set('No se pudo verificar el rol de la cuenta. Inténtalo de nuevo.');
    }
  }

  private obtenerMensajeErrorLogin(error: unknown): string {
    if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
      return 'No se pudo iniciar sesión. Inténtalo de nuevo.';
    }

    const mensajeBack: unknown = error.error?.message;
    return mensajeBack === 'Usuario desactivado'
      ? 'Esta cuenta está desactivada y no puede iniciar sesión.'
      : 'Email o contraseña incorrectos';
  }
}



