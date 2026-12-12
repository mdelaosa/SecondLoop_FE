import { ViewportScroller } from '@angular/common';
import { Injectable, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ExploreScrollService {
  private readonly viewportScroller = inject(ViewportScroller);
  private savedPosition: [number, number] | null = null;
  private savedPage: number | null = null;

  rememberPosition(page: number): void {
    this.savedPosition = this.viewportScroller.getScrollPosition();
    this.savedPage = page;
  }

  restorePosition(): number | null {
    if (!this.savedPosition) {
      return null;
    }

    const position = this.savedPosition;
    this.savedPosition = null;
    requestAnimationFrame(() => this.viewportScroller.scrollToPosition(position));
    const page = this.savedPage;
    this.savedPage = null;
    return page;
  }
}
