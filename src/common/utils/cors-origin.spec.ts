import { isOriginAllowed, parseBoolEnv } from './cors-origin';

describe('isOriginAllowed', () => {
  const base = { allowedOrigins: ['http://app.example'], nodeEnv: 'production', allowNoOrigin: false };

  it('rechaza sin Origin en producción por defecto (política original)', () => {
    expect(isOriginAllowed(undefined, base)).toEqual({ ok: false, reason: 'CORS: Origin requerido en producción' });
  });

  it('acepta sin Origin en producción si CORS_ALLOW_NO_ORIGIN=true', () => {
    expect(isOriginAllowed(undefined, { ...base, allowNoOrigin: true })).toEqual({ ok: true });
  });

  it('acepta sin Origin fuera de producción', () => {
    expect(isOriginAllowed(undefined, { ...base, nodeEnv: 'development' })).toEqual({ ok: true });
  });

  it('acepta un Origin permitido y rechaza uno desconocido', () => {
    expect(isOriginAllowed('http://app.example', base)).toEqual({ ok: true });
    expect(isOriginAllowed('http://otro.example', { ...base, allowNoOrigin: true })).toEqual({
      ok: false,
      reason: 'CORS: Origen no permitido',
    });
  });

  it('parseBoolEnv solo acepta "true"', () => {
    expect(['true', ' TRUE ', 'false', '', undefined, '1'].map(parseBoolEnv)).toEqual([true, true, false, false, false, false]);
  });
});
