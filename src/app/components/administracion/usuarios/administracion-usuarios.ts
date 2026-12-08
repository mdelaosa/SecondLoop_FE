import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Rol, isRol } from '../../../models/rol';
import {
  AdministrationApiService,
  AdministrationUser,
} from '../../../services/administration-api.service';
import { AuthSessionService } from '../../../services/auth-session.service';
import { AdministrationPageHeader } from '../page-header/page-header';

type PendingUserAction =
  | { kind: 'rol'; user: AdministrationUser; rol: Rol }
  | { kind: 'estado'; user: AdministrationUser; estado: 0 | 1 };

const ROLE_LABELS: Record<Rol, string> = {
  USUARIO: 'Usuario',
  MODERADOR: 'Moderador',
  ADMINISTRADOR: 'Administrador',
};

@Component({
  selector: 'app-administracion-usuarios',
  imports: [AdministrationPageHeader],
  templateUrl: './administracion-usuarios.html',
  styleUrl: './administracion-usuarios.scss',
})
export class AdministracionUsuarios {
  private readonly api = inject(AdministrationApiService);
  private readonly session = inject(AuthSessionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dateFormatter = new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  readonly roles: { value: Rol; label: string }[] = [
    { value: 'USUARIO', label: ROLE_LABELS.USUARIO },
    { value: 'MODERADOR', label: ROLE_LABELS.MODERADOR },
    { value: 'ADMINISTRADOR', label: ROLE_LABELS.ADMINISTRADOR },
  ];
  readonly users = signal<AdministrationUser[]>([]);
  readonly usersLoading = signal(true);
  readonly usersError = signal<string | null>(null);
  readonly search = signal('');
  readonly pendingAction = signal<PendingUserAction | null>(null);
  readonly actionSaving = signal(false);
  readonly actionError = signal<string | null>(null);
  readonly actionSuccess = signal<string | null>(null);
  readonly filteredUsers = computed(() => {
    const text = this.search().trim().toLowerCase();
    if (!text) {
      return this.users();
    }

    return this.users().filter((user) =>
      `${user.nombre} ${user.apellidos} ${user.username} ${user.email}`
        .toLowerCase()
        .includes(text),
    );
  });
  readonly confirmationMessage = computed(() => {
    const action = this.pendingAction();
    if (!action) {
      return null;
    }

    const name = this.fullName(action.user);
    if (action.kind === 'rol') {
      return `¿Cambiar el rol de ${name} a ${ROLE_LABELS[action.rol]}?`;
    }
    return action.estado === 0
      ? `¿Suspender la cuenta de ${name}? No podrá iniciar sesión.`
      : `¿Reactivar la cuenta de ${name}?`;
  });

  ngOnInit(): void {
    this.api
      .getUsers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users) => {
          this.users.set(users);
          this.usersLoading.set(false);
        },
        error: (error: unknown) => {
          this.usersError.set(
            error instanceof HttpErrorResponse && error.status === 404
              ? 'El backend todavía no ofrece el listado de usuarios (GET /api/usuarios).'
              : 'No se pudo cargar el listado de usuarios.',
          );
          this.usersLoading.set(false);
        },
      });
  }

  fullName(user: AdministrationUser): string {
    return `${user.nombre} ${user.apellidos}`.trim();
  }

  initials(user: AdministrationUser): string {
    return `${user.nombre.charAt(0)}${user.apellidos.charAt(0)}`.toUpperCase();
  }

  registrationDate(user: AdministrationUser): string {
    const date = new Date(user.creado_en);
    return Number.isNaN(date.getTime()) ? '' : this.dateFormatter.format(date);
  }

  isCurrentUser(user: AdministrationUser): boolean {
    return this.session.profile()?.username === user.username;
  }

  selectedRole(user: AdministrationUser): Rol {
    const action = this.pendingAction();
    return action?.kind === 'rol' && action.user.id === user.id ? action.rol : user.rol;
  }

  updateSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.search.set(event.target.value);
    }
  }

  askRoleChange(user: AdministrationUser, event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) {
      return;
    }

    const rol = event.target.value;
    if (!isRol(rol) || this.isCurrentUser(user) || this.actionSaving()) {
      event.target.value = user.rol;
      return;
    }
    if (rol === user.rol) {
      this.pendingAction.set(null);
      return;
    }

    this.clearMessages();
    this.pendingAction.set({ kind: 'rol', user, rol });
  }

  askStatusChange(user: AdministrationUser): void {
    if (this.isCurrentUser(user) || this.actionSaving()) {
      return;
    }

    this.clearMessages();
    this.pendingAction.set({ kind: 'estado', user, estado: user.esta_activo ? 0 : 1 });
  }

  cancelAction(): void {
    if (this.actionSaving()) {
      return;
    }

    this.pendingAction.set(null);
  }

  confirmAction(): void {
    const action = this.pendingAction();
    if (!action || this.actionSaving()) {
      return;
    }

    this.actionSaving.set(true);
    this.clearMessages();

    const request =
      action.kind === 'rol'
        ? this.api.updateUserRole(action.user.id, action.rol)
        : this.api.updateUserStatus(action.user.id, action.estado);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.users.update((users) =>
          users.map((user) => {
            if (user.id !== action.user.id) {
              return user;
            }
            return action.kind === 'rol'
              ? { ...user, rol: action.rol }
              : { ...user, esta_activo: action.estado };
          }),
        );
        const name = this.fullName(action.user);
        this.actionSuccess.set(
          action.kind === 'rol'
            ? `${name} ahora tiene el rol ${ROLE_LABELS[action.rol]}.`
            : action.estado === 0
              ? `Se suspendió la cuenta de ${name}.`
              : `Se reactivó la cuenta de ${name}.`,
        );
        this.pendingAction.set(null);
        this.actionSaving.set(false);
      },
      error: (error: unknown) => {
        this.actionError.set(this.getActionErrorMessage(error));
        this.pendingAction.set(null);
        this.actionSaving.set(false);
      },
    });
  }

  private clearMessages(): void {
    this.actionError.set(null);
    this.actionSuccess.set(null);
  }

  private getActionErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Inicia sesión para gestionar usuarios.';
      }
      if (error.status === 403) {
        return 'No tienes permisos para realizar esta acción.';
      }
      const message = error.error?.message;
      if (typeof message === 'string') {
        return message;
      }
    }
    return 'No se pudo guardar el cambio. Se ha restaurado el valor anterior.';
  }
}
