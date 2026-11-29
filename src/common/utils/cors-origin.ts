/**
 * Decide si una petición con (o sin) cabecera Origin puede pasar el filtro CORS.
 *
 * CORS es un mecanismo de los navegadores: los clientes de servidor a servidor
 * (por ejemplo PuntoMesa llamando a esta API) y los healthchecks de Docker no envían Origin.
 * La API ya está protegida con JWT, así que bloquearlos solo causa errores 500.
 *
 * Por defecto se mantiene la política original (sin Origin se rechaza en producción);
 * se relaja con CORS_ALLOW_NO_ORIGIN=true.
 */
export function isOriginAllowed(
  origin: string | undefined,
  opts: { allowedOrigins: string[]; nodeEnv: string; allowNoOrigin: boolean },
): { ok: true } | { ok: false; reason: string } {
  if (!origin) {
    if (opts.nodeEnv === 'production' && !opts.allowNoOrigin) {
      return { ok: false, reason: 'CORS: Origin requerido en producción' };
    }
    return { ok: true };
  }
  if (opts.allowedOrigins.includes(origin)) return { ok: true };
  return { ok: false, reason: 'CORS: Origen no permitido' };
}

export const parseBoolEnv = (v: string | undefined): boolean =>
  (v ?? '').trim().toLowerCase() === 'true';
