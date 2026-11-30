import { Pipe, PipeTransform } from '@angular/core';

/** Falls back to a neutral placeholder when a product has no image. */
@Pipe({ name: 'img', standalone: true })
export class ImgPipe implements PipeTransform {
  transform(src: string | undefined | null): string { return src || 'assets/placeholder.svg'; }
}
