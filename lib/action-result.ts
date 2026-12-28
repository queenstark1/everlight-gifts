export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string }

export const SESSION_EXPIRED = 'Your session has expired. Please sign in again.'
