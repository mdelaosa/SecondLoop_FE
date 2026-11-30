import { Component, inject, signal } from '@angular/core';
import { ModerationMockDataService } from '../../../services/moderation-mock-data.service';

@Component({
  selector: 'app-moderacion-historial',
  imports: [],
  templateUrl: './moderacion-historial.html',
  styleUrl: './moderacion-historial.scss',
})
export class ModeracionHistorial {
  private readonly data = inject(ModerationMockDataService);
  readonly activities = this.data.activities;
  readonly openActionMenuId = signal<string | null>(null);

  toggleActionMenu(activityId: string): void {
    this.openActionMenuId.update((openId) => openId === activityId ? null : activityId);
  }

  undoActivity(activityId: string): void {
    this.data.undoResolution(activityId);
    this.openActionMenuId.set(null);
  }
}
