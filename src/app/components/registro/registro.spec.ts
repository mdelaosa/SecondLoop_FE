import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ServiceAuth } from '../../services/service-auth';
import { Registro } from './registro';

describe('Registro', () => {
  let component: Registro;
  let fixture: ComponentFixture<Registro>;
  let registrarUsuario: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    registrarUsuario = vi.fn();

    await TestBed.configureTestingModule({
      imports: [Registro],
      providers: [provideRouter([]), { provide: ServiceAuth, useValue: { registrarUsuario } }],
    }).compileComponents();

    fixture = TestBed.createComponent(Registro);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function enviarFormulario(): Promise<HTMLElement> {
    component.registroForm.setValue({
      nombre: 'Ana',
      apellidos: 'López',
      username: 'analopez',
      email: 'ana@example.com',
      password: 'abcd1234',
      provincia: 'Madrid',
      codigo_postal: '28001',
    });
    component.foto.set(new File(['foto'], 'perfil.jpg', { type: 'image/jpeg' }));
    await fixture.whenStable();
    await component.onSubmit(new Event('submit'));
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('ofrece un enlace para cerrar y volver al inicio', () => {
    const cerrar = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a.cerrar');

    expect(cerrar?.getAttribute('aria-label')).toBe('Cerrar y volver al inicio');
    expect(cerrar?.getAttribute('href')).toBe('/');
  });

  it('muestra el aviso de error en cuanto el back rechaza el registro', async () => {
    registrarUsuario.mockRejectedValue(new Error('email duplicado'));

    const pagina = await enviarFormulario();

    expect(pagina.querySelector('.aviso-error')?.textContent?.trim()).toBe(
      'No se ha podido crear la cuenta. Revisa los datos o prueba con otro email.',
    );
  });

  it('muestra el aviso de éxito en cuanto la cuenta se crea', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    registrarUsuario.mockResolvedValue({});

    const pagina = await enviarFormulario();

    expect(pagina.querySelector('.aviso-exito')?.textContent?.trim()).toBe(
      'Cuenta creada correctamente. Te llevamos al inicio de sesión…',
    );
  });
});
