import { ViewportScroller } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { ExploreScrollService } from './explore-scroll.service';

describe('ExploreScrollService', () => {
  const viewportScroller = {
    getScrollPosition: vi.fn((): [number, number] => [0, 2400]),
    scrollToPosition: vi.fn(),
  };
  let service: ExploreScrollService;
  let restoreFrame: FrameRequestCallback | undefined;

  beforeEach(() => {
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
      restoreFrame = callback;
      return 0;
    });

    TestBed.configureTestingModule({
      providers: [
        ExploreScrollService,
        { provide: ViewportScroller, useValue: viewportScroller },
      ],
    });
    service = TestBed.inject(ExploreScrollService);
  });

  afterEach(() => vi.restoreAllMocks());

  it('restores the saved position after the next animation frame', () => {
    service.rememberPosition(2);
    expect(service.restorePosition()).toBe(2);
    expect(service.restorePosition()).toBeNull();

    expect(viewportScroller.scrollToPosition).not.toHaveBeenCalled();
    expect(restoreFrame).toBeDefined();
    restoreFrame?.(0);
    expect(viewportScroller.scrollToPosition).toHaveBeenCalledExactlyOnceWith([0, 2400]);
  });
});
