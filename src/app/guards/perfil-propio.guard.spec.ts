import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AuthService } from '../services/auth.service';
import { perfilPropioGuard } from './perfil-propio.guard';

describe('perfilPropioGuard', () => {
  let usuarioId: number | null;

  beforeEach(() => {
    usuarioId = null;
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    TestBed.overrideProvider(AuthService, {
      useValue: { usuarioId: () => usuarioId },
    });
  });

  const canActivate = (id: string) =>
    TestBed.runInInjectionContext(() =>
      perfilPropioGuard(
        { paramMap: convertToParamMap({ id }) } as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
      ),
    );

  it('redirige a /perfil si el id es el del usuario logueado', () => {
    usuarioId = 7;
    const result = canActivate('7');
    expect(result instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/perfil');
  });

  it('deja pasar si el id es de otro usuario', () => {
    usuarioId = 7;
    expect(canActivate('2')).toBe(true);
  });

  it('deja pasar si no hay sesión', () => {
    expect(canActivate('7')).toBe(true);
  });
});
