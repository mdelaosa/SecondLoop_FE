import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ServiceAuth } from '../../services/service-auth';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let loginUsuario: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    loginUsuario = vi.fn();

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: ServiceAuth, useValue: { loginUsuario, obtenerPerfilUsuario: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  async function enviarConError(error: unknown): Promise<string> {
    loginUsuario.mockRejectedValue(error);
    component.loginForm.setValue({ email: 'ana@example.com', password: '12345678' });
    await fixture.whenStable();
    await component.onSubmit(new Event('submit'));
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector('.aviso-error')?.textContent?.trim() ?? '';
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('ofrece un enlace para cerrar y volver al inicio', () => {
    const cerrar = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a.cerrar');

    expect(cerrar?.getAttribute('aria-label')).toBe('Cerrar y volver al inicio');
    expect(cerrar?.getAttribute('href')).toBe('/');
  });

  it('avisa de que la cuenta está desactivada cuando el back responde "Usuario desactivado"', async () => {
    const aviso = await enviarConError(
      new HttpErrorResponse({ status: 401, error: { message: 'Usuario desactivado' } }),
    );

    expect(aviso).toBe('Esta cuenta está desactivada y no puede iniciar sesión.');
  });

  it('mantiene el mensaje genérico cuando el email o la contraseña no son correctos', async () => {
    const aviso = await enviarConError(
      new HttpErrorResponse({ status: 401, error: { message: 'Email o contraseña incorrectos' } }),
    );

    expect(aviso).toBe('Email o contraseña incorrectos');
  });

  it('muestra un error general cuando el fallo no es de credenciales', async () => {
    const aviso = await enviarConError(new HttpErrorResponse({ status: 500 }));

    expect(aviso).toBe('No se pudo iniciar sesión. Inténtalo de nuevo.');
  });
});

describe('Login con sesión caducada', () => {
  it('informa del motivo al volver a iniciar sesión', () => {
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: ServiceAuth, useValue: { loginUsuario: vi.fn(), obtenerPerfilUsuario: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ sesion: 'expirada' }) } } },
      ],
    });
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.aviso-error')?.textContent)
      .toContain('Tu sesión ha caducado o ya no es válida');
  });
});
