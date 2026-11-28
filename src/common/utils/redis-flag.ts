/**
 * Interruptor de Redis.
 *
 * REDIS_ENABLED=true  (por defecto) → colas BullMQ + caché en Redis (alta demanda, varias réplicas).
 * REDIS_ENABLED=false               → sin Redis: caché en memoria, emisión siempre síncrona y
 *                                     webhooks con reintentos dentro del propio proceso.
 *
 * Se lee de process.env en cada llamada (barato) para poder usarse al declarar módulos.
 */
export function isRedisEnabled(): boolean {
  return (process.env.REDIS_ENABLED ?? 'true').trim().toLowerCase() !== 'false';
}
