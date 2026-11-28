import { Test } from '@nestjs/testing';
import { WebhooksService } from './webhooks.service';
import { DatabaseService } from '../../database/database.service';
import { WebhookEvent } from './dto';

/**
 * Modo sin Redis (REDIS_ENABLED=false): no existe la cola 'webhook-dispatch'.
 * Los reintentos se hacen dentro del proceso con backoff exponencial (3 s, 6 s, ...).
 */
describe('WebhooksService sin Redis (reintento en proceso)', () => {
  let service: WebhooksService;
  let db: { query: jest.Mock; queryOne: jest.Mock };
  let fetchMock: jest.Mock;
  const fetchOriginal = global.fetch;

  const config = (reintentos: number) => ({
    rows: [{ id: 'cfg-1', url: 'https://cliente.example/hook', secreto: 'whsec_test', reintentos_max: reintentos }],
  });

  const respuesta = (ok: boolean, status: number) => ({ ok, status, text: async () => (ok ? 'OK' : 'error') });

  beforeEach(async () => {
    jest.useFakeTimers();
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    db = { query: jest.fn(), queryOne: jest.fn() };
    const module = await Test.createTestingModule({
      providers: [WebhooksService, { provide: DatabaseService, useValue: db }],
      // Nota: a propósito NO se provee getQueueToken('webhook-dispatch')
    }).compile();
    service = module.get(WebhooksService);
  });

  afterEach(() => {
    jest.useRealTimers();
    global.fetch = fetchOriginal;
  });

  it('entrega a la primera sin cola y registra el intento en webhook_logs', async () => {
    db.query.mockResolvedValueOnce(config(3)).mockResolvedValue({ rows: [] });
    fetchMock.mockResolvedValue(respuesta(true, 200));

    await service.emit('comprobante.autorizado' as WebhookEvent, { claveAcceso: 'abc' });
    await jest.advanceTimersByTimeAsync(0);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://cliente.example/hook');
    expect(init.headers['X-Webhook-Attempt']).toBe('1');
    expect(init.headers['X-Webhook-Signature']).toMatch(/^[0-9a-f]{64}$/);
    expect(db.query.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO webhook_logs'))).toBe(true);
  });

  it('reintenta con backoff exponencial hasta lograrlo (3 s)', async () => {
    db.query.mockResolvedValueOnce(config(5)).mockResolvedValue({ rows: [] });
    fetchMock.mockResolvedValueOnce(respuesta(false, 500)).mockResolvedValueOnce(respuesta(true, 200));

    await service.emit('comprobante.autorizado' as WebhookEvent, {});
    await jest.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(2999);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][1].headers['X-Webhook-Attempt']).toBe('2');
  });

  it('se detiene al agotar reintentos_max y no lanza error al llamador', async () => {
    db.query.mockResolvedValueOnce(config(2)).mockResolvedValue({ rows: [] });
    fetchMock.mockRejectedValue(new Error('destino caído'));

    await expect(service.emit('comprobante.rechazado' as WebhookEvent, {})).resolves.toBeUndefined();
    await jest.advanceTimersByTimeAsync(0);
    await jest.advanceTimersByTimeAsync(3000); // 2º intento (último)
    await jest.advanceTimersByTimeAsync(60000); // no debe haber un 3º

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
