import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { Rol } from '../models/rol';
import { AuthSessionService } from '../services/auth-session.service';
import { administratorGuard } from './administrator.guard';

describe('administratorGuard', () => {
  let role: Rol | null;

  beforeEach(() => {
    role = null;
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    TestBed.overrideProvider(AuthSessionService, {
      useValue: { resolveRole: () => Promise.resolve(role) },
    });
  });

  const canActivate = async () =>
    TestBed.runInInjectionContext(() =>
      administratorGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  it('allows administrators only', async () => {
    role = 'ADMINISTRADOR';
    expect(await canActivate()).toBe(true);

    role = 'MODERADOR';
    const result = await canActivate();
    expect(result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : null).toBe(
      '/login',
    );
  });

  it('redirects regular and unauthenticated users to login', async () => {
    role = 'USUARIO';
    const userResult = await canActivate();
    expect(
      userResult instanceof UrlTree ? TestBed.inject(Router).serializeUrl(userResult) : null,
    ).toBe('/login');

    role = null;
    const unauthenticatedResult = await canActivate();
    expect(
      unauthenticatedResult instanceof UrlTree
        ? TestBed.inject(Router).serializeUrl(unauthenticatedResult)
        : null,
    ).toBe('/login');
  });
});
