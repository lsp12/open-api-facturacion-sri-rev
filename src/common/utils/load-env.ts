import { existsSync } from 'fs';
import { resolve } from 'path';

/**
 * Carga `.env.<NODE_ENV>` en process.env lo antes posible.
 *
 * Es necesario porque algunos módulos (colas BullMQ, procesadores) se declaran
 * al importar sus archivos — antes de que ConfigModule.forRoot() lea el .env —
 * y necesitan conocer REDIS_ENABLED en ese momento. No pisa variables que ya
 * estén definidas (por ejemplo las del contenedor Docker).
 */
const envFile = resolve(process.cwd(), `.env.${process.env.NODE_ENV || 'development'}`);
const loadEnvFile = (process as unknown as { loadEnvFile?: (path: string) => void }).loadEnvFile;

if (existsSync(envFile) && typeof loadEnvFile === 'function') {
  try {
    loadEnvFile.call(process, envFile);
  } catch {
    // Si falla, ConfigModule volverá a intentar cargar el archivo más adelante.
  }
}
