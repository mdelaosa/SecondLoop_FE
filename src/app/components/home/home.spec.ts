import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';
import { IMAGES_BASE_URL } from '../../config';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the home hero and community impact', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#home-title')?.textContent).toContain('Lo bueno');
    expect(fixture.nativeElement.querySelector('.impact-card strong')?.textContent).toBe('2.840');
    const heroImage = fixture.nativeElement.querySelector(
      '.hero-image-placeholder img',
    ) as HTMLImageElement;
    expect(heroImage.getAttribute('src')).toBe(`${IMAGES_BASE_URL}/chaqueta-1.jpg`);
    expect(heroImage.getAttribute('alt')).toBe('Chaqueta de segunda mano');
    expect(fixture.nativeElement.querySelector('app-footer')).toBeFalsy();
    expect(fixture.nativeElement.querySelector('header')).toBeFalsy();
  });
});
