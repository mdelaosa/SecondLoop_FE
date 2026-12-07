import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {
  private readonly auth = inject(AuthService);
  router = inject(Router);

  mensajeError = '';

  loginForm = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] })
  });

  async onSubmit(event: Event) {
    event.preventDefault();
    this.mensajeError = '';
    const formValue = this.loginForm.getRawValue();

    try {
      await this.auth.login(formValue.email, formValue.password);

      if (!this.auth.estaAutenticado()) {
        this.mensajeError = 'No se ha podido iniciar sesión. Inténtalo de nuevo.';

        return;
      }

      this.router.navigate(['/']);
    } catch (error) {
      this.mensajeError = 'Email o contraseña incorrectos';
    }
  }
}



