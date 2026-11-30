import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot } from '@angular/router';
import { moderatorGuard } from './moderator.guard';

describe('moderatorGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
  });

  const canActivate = async () =>
    TestBed.runInInjectionContext(() =>
      moderatorGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  it('temporarily allows access regardless of role or session', async () => {
    expect(await canActivate()).toBe(true);
  });
});
