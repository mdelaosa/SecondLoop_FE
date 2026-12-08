import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

const URL_NOMINATIM = 'https://nominatim.openstreetmap.org/search';

/** Coordenadas de la zona. */
export interface PuntoZona {
  latitud: number;
  longitud: number;
}

interface ResultadoNominatim {
  lat: string;
  lon: string;
}

@Injectable({ providedIn: 'root' })
export class GeocodificacionService {
  private readonly http = inject(HttpClient);

  /** Código postal a coordenadas, con Nominatim (OpenStreetMap): gratis y sin clave. */
  async buscarPorCodigoPostal(codigoPostal: string): Promise<PuntoZona | null> {
    const parametros = new HttpParams()
      .set('postalcode', codigoPostal)
      .set('countrycodes', 'es')
      .set('format', 'jsonv2')
      .set('limit', '1');

    const resultados = await firstValueFrom(
      this.http.get<ResultadoNominatim[]>(URL_NOMINATIM, { params: parametros }),
    );

    const primero = resultados[0];

    if (!primero) {
      return null;
    }

    return { latitud: Number(primero.lat), longitud: Number(primero.lon) };
  }
}
