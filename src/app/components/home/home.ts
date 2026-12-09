import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IMAGES_BASE_URL } from '../../config';

@Component({
  imports: [RouterLink],
  selector: 'app-home',
  styleUrl: './home.scss',
  templateUrl: './home.html',
})
export class Home {
  protected readonly imagenHero = `${IMAGES_BASE_URL}/chaqueta-1.jpg`;
}
