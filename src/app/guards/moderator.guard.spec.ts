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
import { moderatorGuard } from './moderator.guard';

describe('moderatorGuard', () => {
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
      moderatorGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  it('allows moderators only', async () => {
    role = 'MODERADOR';
    expect(await canActivate()).toBe(true);

    role = 'ADMINISTRADOR';
    const result = await canActivate();

    expect(result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : null).toBe(
      '/administracion',
    );
  });

  it('redirects users without a moderation role to login', async () => {
    role = 'USUARIO';
    const result = await canActivate();

    expect(result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : null).toBe(
      '/login',
    );
  });

  it('redirects unauthenticated users to login', async () => {
    const result = await canActivate();

    expect(result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : null).toBe(
      '/login',
    );
  });
});
