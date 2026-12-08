import { AfterViewInit, Component, DestroyRef, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import * as L from 'leaflet';
import { GeocodificacionService, PuntoZona } from '../../../services/geocodificacion.service';

/** Radio en metros: el barrio, no la dirección exacta. */
const RADIO_ZONA = 2500;

const ZOOM = 13;

const COLOR_ZONA = '#00675b';

@Component({
  selector: 'app-articulo-zona',
  templateUrl: './articulo-zona.html',
  styleUrl: './articulo-zona.scss',
})
export class ArticuloZona implements AfterViewInit {
  readonly codigoPostal = input<string | null>(null);
  readonly localizacion = input<string | null>(null);

  private readonly contenedor = viewChild<ElementRef<HTMLElement>>('contenedor');
  private readonly geocodificacion = inject(GeocodificacionService);
  private readonly destroyRef = inject(DestroyRef);

  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);

  private mapa: L.Map | null = null;

  constructor() {
    // Leaflet arma sus propios nodos: hay que limpiarlos al salir.
    this.destroyRef.onDestroy(() => this.mapa?.remove());
  }

  async ngAfterViewInit(): Promise<void> {
    const codigoPostal = this.codigoPostal();

    if (!codigoPostal) {
      this.cargando.set(false);
      this.error.set('Este artículo no tiene código postal, así que no podemos ubicar la zona.');

      return;
    }

    try {
      const punto = await this.geocodificacion.buscarPorCodigoPostal(codigoPostal);

      if (!punto) {
        this.error.set(`No encontramos el código postal ${codigoPostal}.`);

        return;
      }

      this.dibujar(punto);
    } catch {
      this.error.set('No se pudo cargar el mapa. Vuelve a intentarlo más tarde.');
    } finally {
      this.cargando.set(false);
    }
  }

  private dibujar(punto: PuntoZona): void {
    const contenedor = this.contenedor()?.nativeElement;

    if (!contenedor) {
      return;
    }

    // El zoom con la rueda, apagado: si no, el scroll queda atrapado en el mapa.
    const mapa = L.map(contenedor, { scrollWheelZoom: false }).setView(
      [punto.latitud, punto.longitud],
      ZOOM,
    );

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© colaboradores de OpenStreetMap',
    }).addTo(mapa);

    // Círculo y no un pin: el código postal ubica una zona.
    L.circle([punto.latitud, punto.longitud], {
      radius: RADIO_ZONA,
      color: COLOR_ZONA,
      weight: 2,
      fillColor: COLOR_ZONA,
      fillOpacity: 0.12,
    }).addTo(mapa);

    L.circleMarker([punto.latitud, punto.longitud], {
      radius: 6,
      color: COLOR_ZONA,
      weight: 2,
      fillColor: COLOR_ZONA,
      fillOpacity: 1,
    })
      .addTo(mapa)
      .bindPopup([this.codigoPostal(), this.localizacion()].filter(Boolean).join(' · '));

    this.mapa = mapa;
  }
}
