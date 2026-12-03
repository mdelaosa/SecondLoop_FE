import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ResultadoModeracion } from '../../../models/moderacion';
import { ModerationMockDataService } from '../../../services/moderation-mock-data.service';

type FiltroReportes = 'TODOS' | 'PRIORIDAD_ALTA';

@Component({
  selector: 'app-moderacion-reportes',
  imports: [DecimalPipe, RouterLink],
  templateUrl: './moderacion-reportes.html',
  styleUrl: './moderacion-reportes.scss',
})
export class ModeracionReportes {
  private readonly data = inject(ModerationMockDataService);
  private readonly router = inject(Router);

  readonly reports = this.data.reports;
  readonly activities = this.data.activities;
  readonly selectedReportId = signal<string | null>('REP-1842');
  readonly filter = signal<FiltroReportes>('TODOS');
  readonly filterMenuOpen = signal(false);
  readonly unreadNotificationCount = signal(0);

  readonly filteredReports = computed(() => {
    const pending = this.reports().filter((report) => report.estado === 'PENDIENTE');
    return this.filter() === 'PRIORIDAD_ALTA'
      ? pending.filter((report) => report.prioridad === 'ALTA')
      : pending;
  });

  readonly selectedReport = computed(
    () => this.filteredReports().find((report) => report.id === this.selectedReportId()) ?? null,
  );

  selectReport(reportId: string): void {
    this.selectedReportId.set(reportId);
  }

  setFilter(filter: FiltroReportes): void {
    this.filter.set(filter);
    this.filterMenuOpen.set(false);
    this.selectedReportId.set(
      this.reports().find(
        (report) =>
          report.estado === 'PENDIENTE' &&
          (filter === 'TODOS' || report.prioridad === 'ALTA'),
      )?.id ?? null,
    );
  }

  openAllReports(): void {
    this.setFilter('TODOS');
    this.unreadNotificationCount.set(0);
    void this.router.navigate(['/moderacion'], {
      queryParams: { filtro: 'TODOS' },
    });
  }

  updateNote(event: Event): void {
    const report = this.selectedReport();
    if (report) {
      this.data.updateNote(report.id, (event.target as HTMLTextAreaElement).value);
    }
  }

  resolveReport(resultado: ResultadoModeracion): void {
    const report = this.selectedReport();
    if (!report) {
      return;
    }

    this.data.resolveReport(report.id, resultado, 'Lucía Martín');
    this.selectedReportId.set(this.filteredReports()[0]?.id ?? null);
  }

  toggleFilterMenu(): void {
    this.filterMenuOpen.update((open) => !open);
  }
}
