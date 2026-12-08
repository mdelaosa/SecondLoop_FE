import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdministracionUsuarios } from './administracion-usuarios';

describe('AdministracionUsuarios', () => {
  let fixture: ComponentFixture<AdministracionUsuarios>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdministracionUsuarios],
    }).compileComponents();

    fixture = TestBed.createComponent(AdministracionUsuarios);
    fixture.detectChanges();
  });

  it('explains that the backend does not expose a user listing endpoint', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Listado de usuarios no disponible');
    expect(element.textContent).toContain('No se muestran datos de ejemplo.');
    expect(element.textContent).not.toContain('Laura Medina');
  });
});
