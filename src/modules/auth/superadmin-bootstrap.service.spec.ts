import * as bcrypt from 'bcrypt';
import { SuperadminBootstrapService } from './superadmin-bootstrap.service';

describe('SuperadminBootstrapService', () => {
  const db = { queryOne: jest.fn(), query: jest.fn() };
  const service = new SuperadminBootstrapService(db as any);
  const original = { ...process.env };

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.SUPERADMIN_EMAIL;
    delete process.env.SUPERADMIN_PASSWORD;
  });
  afterAll(() => {
    process.env = original;
  });

  it('no toca nada si ya existe un SUPERADMIN activo', async () => {
    db.queryOne.mockResolvedValue({ id: 'x' });
    process.env.SUPERADMIN_EMAIL = 'a@b.com';
    process.env.SUPERADMIN_PASSWORD = 'contraseña-muy-larga-123';
    expect(await service.ensureSuperadmin()).toBe('existente');
    expect(db.query).not.toHaveBeenCalled();
  });

  it('sin variables de entorno no crea nada (y no falla)', async () => {
    db.queryOne.mockResolvedValue(null);
    expect(await service.ensureSuperadmin()).toBe('omitido');
    expect(db.query).not.toHaveBeenCalled();
  });

  it('rechaza una contraseña corta', async () => {
    db.queryOne.mockResolvedValue(null);
    process.env.SUPERADMIN_EMAIL = 'a@b.com';
    process.env.SUPERADMIN_PASSWORD = 'corta';
    expect(await service.ensureSuperadmin()).toBe('omitido');
    expect(db.query).not.toHaveBeenCalled();
  });

  it('rechaza un correo inválido', async () => {
    db.queryOne.mockResolvedValue(null);
    process.env.SUPERADMIN_EMAIL = 'no-es-correo';
    process.env.SUPERADMIN_PASSWORD = 'contraseña-muy-larga-123';
    expect(await service.ensureSuperadmin()).toBe('omitido');
  });

  it('crea el SUPERADMIN con la contraseña hasheada (nunca en claro)', async () => {
    db.queryOne.mockResolvedValue(null);
    process.env.SUPERADMIN_EMAIL = ' Admin@Empresa.COM ';
    process.env.SUPERADMIN_PASSWORD = 'contraseña-muy-larga-123';
    expect(await service.ensureSuperadmin()).toBe('creado');
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toContain("'SUPERADMIN'");
    expect(params[0]).toBe('admin@empresa.com');
    expect(params[1]).not.toBe('contraseña-muy-larga-123');
    expect(await bcrypt.compare('contraseña-muy-larga-123', params[1])).toBe(true);
  });

  it('un error de base de datos no tumba el arranque', async () => {
    db.queryOne.mockRejectedValue(new Error('db caída'));
    await expect(service.onApplicationBootstrap()).resolves.toBeUndefined();
  });
});
