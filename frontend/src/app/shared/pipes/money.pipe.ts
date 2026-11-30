import { Pipe, PipeTransform } from '@angular/core';
import { environment } from 'src/environments/environment';

const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: environment.currency });

@Pipe({ name: 'money', standalone: true })
export class MoneyPipe implements PipeTransform {
  transform(value: number | null | undefined): string { return fmt.format(value ?? 0); }
}
