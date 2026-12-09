import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AdministrationPageHeader } from '../page-header/page-header';
import {
  AdministrationApiService,
  AdministrationMonthlyStatistic,
  AdministrationStatistics,
} from '../../../services/administration-api.service';
import { AuthSessionService } from '../../../services/auth-session.service';

const MOCK_MONTHLY_STATISTICS: AdministrationMonthlyStatistic[] = [
  { mes: 'Jul 2026', publicados: 2, vendidos: 1 },
  { mes: 'Ago 2026', publicados: 3, vendidos: 0 },
  { mes: 'Sep 2026', publicados: 1, vendidos: 2 },
  { mes: 'Oct 2026', publicados: 4, vendidos: 1 },
  { mes: 'Nov 2026', publicados: 2, vendidos: 1 },
  { mes: 'Dic 2026', publicados: 6, vendidos: 4 },
];

interface SummaryMetric {
  label: string;
  value: string;
  note: string;
  icon: string;
  tone: 'mint' | 'sand' | 'peach' | 'gray';
}

@Component({
  selector: 'app-administracion-resumen',
  imports: [AdministrationPageHeader, DecimalPipe],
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
  readonly statistics = signal<AdministrationStatistics | null>(null);
  readonly chartPoints = MOCK_MONTHLY_STATISTICS;
  readonly chartRange = signal<1 | 3 | 6>(6);
  readonly visibleChartPoints = computed(() => this.chartPoints.slice(-this.chartRange()));
  readonly chartPeriodLabel = computed(() => {
    const range = this.chartRange();
    return range === 1 ? 'el mes actual' : `los últimos ${range} meses`;
  });
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    // GET /api/estadisticas sigue activo para contadores y salud; usar su serie mensual cuando haya histórico suficiente.
    this.api
      .getStatistics()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (statistics) => {
          this.statistics.set(statistics);
          this.metrics.set(this.toMetrics(statistics));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('No se pudieron cargar las estadísticas.');
          this.loading.set(false);
        },
      });
  }

  readonly chartMax = computed(() => {
    return Math.max(
      1,
      ...this.visibleChartPoints().flatMap((point) => [point.publicados, point.vendidos]),
    );
  });

  setChartRange(event: Event): void {
    const range = Number((event.target as HTMLSelectElement).value);
    if (range === 1 || range === 3 || range === 6) {
      this.chartRange.set(range);
    }
  }

  chartHeight(value: number): number {
    return Math.round((value / this.chartMax()) * 92);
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
