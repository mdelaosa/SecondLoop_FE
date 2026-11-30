import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ServiceAuth } from './service-auth';
import { AuthSessionService } from './auth-session.service';

describe('AuthSessionService', () => {
  beforeEach(() => {
    localStorage.removeItem('token');
  });

  afterEach(() => {
    localStorage.removeItem('token');
  });

  it('restores a role from the authenticated profile when a token exists', async () => {
    const obtenerRolUsuario = vi.fn().mockResolvedValue('ADMINISTRADOR');
    TestBed.configureTestingModule({
      providers: [{ provide: ServiceAuth, useValue: { obtenerRolUsuario } }],
    });
    const session = TestBed.inject(AuthSessionService);
    localStorage.setItem('token', 'valid-token');

    await expect(session.resolveRole()).resolves.toBe('ADMINISTRADOR');
    expect(obtenerRolUsuario).toHaveBeenCalledWith('valid-token');
    expect(session.role()).toBe('ADMINISTRADOR');
  });

  it('clears sessions whose profile has no recognized role', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: ServiceAuth, useValue: { obtenerRolUsuario: vi.fn().mockResolvedValue(null) } }],
    });
    const session = TestBed.inject(AuthSessionService);
    localStorage.setItem('token', 'token-without-role');

    await expect(session.resolveRole()).resolves.toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('clears the token and role when logging out', () => {
    TestBed.configureTestingModule({});
    const session = TestBed.inject(AuthSessionService);
    session.setAuthenticated('valid-token', 'MODERADOR');

    session.logout();

    expect(localStorage.getItem('token')).toBeNull();
    expect(session.role()).toBeNull();
  });
});
