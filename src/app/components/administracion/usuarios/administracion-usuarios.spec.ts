import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AdministrationApiService } from '../../../services/administration-api.service';
import { AuthSessionService } from '../../../services/auth-session.service';
import { AdministracionUsuarios } from './administracion-usuarios';

const USERS = [
  {
    id: 1,
    nombre: 'Laura',
    apellidos: 'Sanchez',
    username: 'lauras',
    email: 'admin@secondloop.com',
    rol: 'ADMINISTRADOR',
    esta_activo: 1,
    creado_en: '2026-11-01T10:00:00.000Z',
  },
  {
    id: 3,
    nombre: 'Juan',
    apellidos: 'Perez',
    username: 'juanp',
    email: 'juan@email.com',
    rol: 'USUARIO',
    esta_activo: 1,
    creado_en: '2026-11-05T10:00:00.000Z',
  },
];

describe('AdministracionUsuarios', () => {
  let fixture: ComponentFixture<AdministracionUsuarios>;
  let element: HTMLElement;
  const api = {
    getUsers: vi.fn(),
    updateUserRole: vi.fn(),
    updateUserStatus: vi.fn(),
  };
  const session = {
    profile: signal({
      nombre: 'Laura',
      apellidos: 'Sanchez',
      username: 'lauras',
      foto: null,
      rol: 'ADMINISTRADOR',
    }),
  };

  const create = async () => {
    await TestBed.configureTestingModule({
      imports: [AdministracionUsuarios],
      providers: [
        { provide: AdministrationApiService, useValue: api },
        { provide: AuthSessionService, useValue: session },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdministracionUsuarios);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
  };

  const button = (label: string) =>
    Array.from(element.querySelectorAll<HTMLButtonElement>('button')).find(
      (candidate) => candidate.textContent?.trim() === label,
    );

  beforeEach(() => {
    api.getUsers.mockReset().mockReturnValue(of(USERS.map((user) => ({ ...user }))));
    api.updateUserRole.mockReset().mockReturnValue(of({}));
    api.updateUserStatus.mockReset().mockReturnValue(of({}));
  });

  it('lists the users returned by the backend with readable role labels', async () => {
    await create();

    expect(element.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(element.textContent).toContain('Juan Perez');
    expect(element.textContent).toContain('2 cuentas en total');
    expect(element.querySelector('[aria-label="Rol de Juan Perez"]')).not.toBeNull();
    expect(element.querySelector('option')?.textContent?.trim()).toBe('Usuario');
  });

  it('does not let the administrator change their own role or status', async () => {
    await create();

    const ownRole = element.querySelector<HTMLSelectElement>('[aria-label="Rol de Laura Sanchez"]');
    const ownStatus = element.querySelector<HTMLButtonElement>(
      '[aria-label="Suspender a Laura Sanchez"]',
    );

    expect(ownRole?.disabled).toBe(true);
    expect(ownStatus?.disabled).toBe(true);
  });

  it('asks for confirmation and then calls the service to change the role', async () => {
    await create();

    const select = element.querySelector<HTMLSelectElement>('[aria-label="Rol de Juan Perez"]');
    expect(select).not.toBeNull();
    if (!select) {
      return;
    }

    select.value = 'MODERADOR';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(api.updateUserRole).not.toHaveBeenCalled();
    expect(element.textContent).toContain('¿Cambiar el rol de Juan Perez a Moderador?');

    button('Confirmar')?.click();
    fixture.detectChanges();

    expect(api.updateUserRole).toHaveBeenCalledWith(3, 'MODERADOR');
    expect(element.textContent).toContain('Juan Perez ahora tiene el rol Moderador.');
  });

  it('asks for confirmation and then calls the service to suspend a user', async () => {
    await create();

    element.querySelector<HTMLButtonElement>('[aria-label="Suspender a Juan Perez"]')?.click();
    fixture.detectChanges();

    expect(api.updateUserStatus).not.toHaveBeenCalled();

    button('Confirmar')?.click();
    fixture.detectChanges();

    expect(api.updateUserStatus).toHaveBeenCalledWith(3, 0);
    expect(element.textContent).toContain('Suspendido');
  });

  it('restores the previous role and shows an error when the change fails', async () => {
    api.updateUserRole.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    await create();

    const select = element.querySelector<HTMLSelectElement>('[aria-label="Rol de Juan Perez"]');
    if (!select) {
      throw new Error('Missing role selector');
    }
    select.value = 'MODERADOR';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    button('Confirmar')?.click();
    fixture.detectChanges();

    expect(element.textContent).toContain('Se ha restaurado el valor anterior');
    expect(
      element.querySelector<HTMLSelectElement>('[aria-label="Rol de Juan Perez"]')?.value,
    ).toBe('USUARIO');
  });

  it('explains when the backend does not offer the user listing yet', async () => {
    api.getUsers.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    await create();

    expect(element.textContent).toContain('GET /api/usuarios');
    expect(element.querySelector('table')).toBeNull();
  });
});
