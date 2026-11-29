import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { DatabaseService } from '../../database/database.service';

/** Mínimo de caracteres que se exige a la contraseña inicial del SUPERADMIN. */
export const SUPERADMIN_MIN_PASSWORD_LENGTH = 12;

/**
 * Crea el SUPERADMIN inicial al arrancar, solo si todavía no existe ninguno.
 *
 * Antes el proyecto traía un superadmin con contraseña conocida sembrado en database/init.sql
 * (su hash estaba publicado en el repositorio). Ahora la cuenta inicial se define con
 * variables de entorno propias de cada instalación:
 *
 *   SUPERADMIN_EMAIL=correo@dominio.com
 *   SUPERADMIN_PASSWORD=<contraseña de al menos 12 caracteres>
 *
 * Si ya existe un SUPERADMIN no se toca nada (no pisa contraseñas cambiadas), y las variables
 * pueden retirarse del entorno después del primer arranque.
 */
@Injectable()
export class SuperadminBootstrapService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SuperadminBootstrapService.name);

  constructor(private readonly db: DatabaseService) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.ensureSuperadmin();
    } catch (err) {
      // Un fallo aquí no debe impedir que la API arranque; se deja claro en el log.
      this.logger.error(`No se pudo verificar el SUPERADMIN inicial: ${(err as Error).message}`);
    }
  }

  async ensureSuperadmin(): Promise<'existente' | 'creado' | 'omitido'> {
    const existing = await this.db.queryOne<{ id: string }>(
      `SELECT id FROM usuarios WHERE rol = 'SUPERADMIN' AND activo = true LIMIT 1`,
    );
    if (existing) return 'existente';

    const email = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.SUPERADMIN_PASSWORD;

    if (!email || !password) {
      this.logger.warn(
        'No hay ningún SUPERADMIN. Define SUPERADMIN_EMAIL y SUPERADMIN_PASSWORD y reinicia para crear el inicial.',
      );
      return 'omitido';
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      this.logger.error('SUPERADMIN_EMAIL no es un correo válido: no se crea el SUPERADMIN.');
      return 'omitido';
    }
    if (password.length < SUPERADMIN_MIN_PASSWORD_LENGTH) {
      this.logger.error(
        `SUPERADMIN_PASSWORD debe tener al menos ${SUPERADMIN_MIN_PASSWORD_LENGTH} caracteres: no se crea el SUPERADMIN.`,
      );
      return 'omitido';
    }

    const hash = await bcrypt.hash(password, 12);
    await this.db.query(
      `INSERT INTO usuarios (email, password_hash, rol, tenant_id, activo)
       VALUES ($1, $2, 'SUPERADMIN', NULL, true)
       ON CONFLICT (email) DO NOTHING`,
      [email, hash],
    );
    this.logger.log(`SUPERADMIN inicial creado: ${email}`);
    return 'creado';
  }
}
