import { Component, input } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-administration-page-header',
  templateUrl: './page-header.html',
  styleUrl: './page-header.scss',
})
export class AdministrationPageHeader {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}
