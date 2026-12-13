import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../config';
import { UsuarioPropio } from '../perfil.models';
import { EditarPerfil } from './editar-perfil';

const FOTO_ACTUAL = 'http://localhost:3000/images/clara.jpg';

const usuario: UsuarioPropio = {
  id: 1,
  username: 'clara.m',
  foto: FOTO_ACTUAL,
  localizacion: 'Madrid',
  creado_en: '2023-03-14T10:00:00Z',
  nombre: 'Clara',
  apellidos: 'Martín López',
  email: 'clara@example.com',
};

describe('EditarPerfil: foto', () => {
  let fixture: ComponentFixture<EditarPerfil>;
  let el: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [EditarPerfil],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(EditarPerfil);
    fixture.componentRef.setInput('usuario', usuario);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  const guardar = () => el.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const quitar = () => el.querySelector<HTMLButtonElement>('[aria-label="Quitar foto"]');

  it('enseña la miniatura de la foto actual y no la caja para subir', () => {
    expect(el.querySelector<HTMLImageElement>('.foto__imagen')?.src).toBe(FOTO_ACTUAL);
    expect(quitar()).not.toBeNull();
    expect(el.querySelector('input[type="file"]')).toBeNull();
    expect(guardar().disabled).toBe(true);
  });

  it('al quitarla vuelve la caja y guarda en JSON con foto null', async () => {
    quitar()!.click();
    await fixture.whenStable();

    expect(el.querySelector('.foto')).toBeNull();
    expect(el.querySelector('input[type="file"]')).not.toBeNull();
    expect(el.textContent).toContain('Añadir foto');
    expect(guardar().disabled).toBe(false);

    guardar().click();
    const peticion = http.expectOne({ method: 'PUT', url: `${API_BASE_URL}/usuarios/perfil` });
    expect(peticion.request.body).toEqual({
      nombre: 'Clara',
      apellidos: 'Martín López',
      username: 'clara.m',
      email: 'clara@example.com',
      foto: null,
    });
    peticion.flush({ message: 'ok', usuario: { ...usuario, foto: null } });
  });

  it('al subir otra la previsualiza y guarda en multipart con el campo imagenes', async () => {
    quitar()!.click();
    await fixture.whenStable();

    const archivo = new File(['x'], 'nueva.png', { type: 'image/png' });
    const input = el.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { value: [archivo] });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(el.querySelector<HTMLImageElement>('.foto__imagen')?.alt).toBe('nueva.png');

    guardar().click();
    const peticion = http.expectOne({ method: 'PUT', url: `${API_BASE_URL}/usuarios/perfil` });
    const cuerpo = peticion.request.body as FormData;
    expect(cuerpo.get('imagenes')).toBe(archivo);
    expect(cuerpo.get('username')).toBe('clara.m');
    expect(cuerpo.has('foto')).toBe(false);
    peticion.flush({ message: 'ok', usuario: { ...usuario, foto: 'http://localhost:3000/images/n.png' } });
  });

  it('rechaza archivos que no son JPG, PNG o WEBP', async () => {
    quitar()!.click();
    await fixture.whenStable();

    const input = el.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'doc.pdf', { type: 'application/pdf' })] });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('JPG, PNG o WEBP');
    expect(el.querySelector('.foto')).toBeNull();
  });
});
