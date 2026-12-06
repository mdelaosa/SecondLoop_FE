import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { Rol } from '../../../models/rol';
import { PerfilUsuarioSesion } from '../../../services/service-auth';
import { AuthSessionService } from '../../../services/auth-session.service';
import { SocketService } from '../../../services/socket.service';
import { ModeracionShell } from './moderacion';

describe('ModeracionShell', () => {
  const role = signal<Rol | null>('MODERADOR');
  const profile = signal<PerfilUsuarioSesion | null>({
    nombre: 'Carlos',
    apellidos: 'Ruiz',
    username: 'carlosr',
    foto: null,
    rol: 'MODERADOR',
  });
  let fixture: ComponentFixture<ModeracionShell>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModeracionShell],
      providers: [
        provideRouter([]),
        {
          provide: AuthSessionService,
          useValue: {
            role: role.asReadonly(),
            profile: profile.asReadonly(),
            logout: vi.fn(),
          },
        },
        { provide: SocketService, useValue: { desconectar: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ModeracionShell);
    fixture.detectChanges();
  });

  it('shows the signed-in account details instead of mock account data', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.account-copy strong')?.textContent?.trim()).toBe('Carlos Ruiz');
    expect(element.querySelector('.account-copy small')?.textContent?.trim()).toBe(
      '@carlosr · Moderador',
    );
    expect(element.querySelector('.avatar')?.textContent?.trim()).toBe('CR');
  });
});
