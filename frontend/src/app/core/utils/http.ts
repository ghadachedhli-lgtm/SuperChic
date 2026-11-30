import { HttpErrorResponse } from '@angular/common/http';

/** Human-readable message from an API/HTTP error. */
export function errMsg(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const e = err as HttpErrorResponse;
  if (e?.status === 0) return 'Cannot reach the server. Please check your connection.';
  return e?.error?.message || fallback;
}
