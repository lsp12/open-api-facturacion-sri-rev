import { isRedisEnabled } from './redis-flag';

describe('isRedisEnabled', () => {
  const original = process.env.REDIS_ENABLED;

  afterEach(() => {
    if (original === undefined) delete process.env.REDIS_ENABLED;
    else process.env.REDIS_ENABLED = original;
  });

  it('está habilitado por defecto (compatibilidad con instalaciones existentes)', () => {
    delete process.env.REDIS_ENABLED;
    expect(isRedisEnabled()).toBe(true);
  });

  it.each(['false', 'FALSE', ' False '])('"%s" lo deshabilita', (valor) => {
    process.env.REDIS_ENABLED = valor;
    expect(isRedisEnabled()).toBe(false);
  });

  it.each(['true', '1', '', 'si'])('"%s" lo deja habilitado', (valor) => {
    process.env.REDIS_ENABLED = valor;
    expect(isRedisEnabled()).toBe(true);
  });
});
