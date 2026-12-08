import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AdministrationPageHeader } from '../page-header/page-header';
import {
  AdministrationApiService,
  AdministrationStatistics,
} from '../../../services/administration-api.service';
import { AuthSessionService } from '../../../services/auth-session.service';

interface SummaryMetric {
  label: string;
  value: string;
  note: string;
  icon: string;
  tone: 'mint' | 'sand' | 'peach' | 'gray';
}

@Component({
  selector: 'app-administracion-resumen',
  imports: [AdministrationPageHeader],
  templateUrl: './administracion-resumen.html',
  styleUrl: './administracion-resumen.scss',
})
export class AdministracionResumen {
  private readonly api = inject(AdministrationApiService);
  private readonly session = inject(AuthSessionService);
  private readonly destroyRef = inject(DestroyRef);

  readonly greeting = computed(() => {
    const profile = this.session.profile();
    const name = profile?.nombre.trim() || profile?.username.trim();
    return name ? `Hola, ${name}` : 'Hola';
  });
  readonly metrics = signal<SummaryMetric[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.api
      .getStatistics()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (statistics) => {
          this.metrics.set(this.toMetrics(statistics));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('No se pudieron cargar las estadísticas.');
          this.loading.set(false);
        },
      });
  }

  private toMetrics(statistics: AdministrationStatistics): SummaryMetric[] {
    const format = (value: number) => new Intl.NumberFormat('es-ES').format(value);

    return [
      {
        label: 'Artículos publicados',
        value: format(statistics.articulos_publicados),
        note: 'Total registrado',
        icon: '/assets/administracion/articulos-publicados.svg',
        tone: 'mint',
      },
      {
        label: 'Usuarios activos',
        value: format(statistics.usuarios_activos),
        note: 'Total registrado',
        icon: '/assets/administracion/usuarios-activos.svg',
        tone: 'sand',
      },
      {
        label: 'Reportes gestionados',
        value: format(statistics.reportes_gestionados),
        note: 'Total registrado',
        icon: '/assets/administracion/reportes-gestionados.svg',
        tone: 'peach',
      },
      {
        label: 'Artículos vendidos',
        value: format(statistics.articulos_vendidos),
        note: 'Total registrado',
        icon: '/assets/administracion/articulos-vendidos.svg',
        tone: 'gray',
      },
    ];
  }
}
