import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SriService } from './sri.service';
import { DatabaseService } from '../../database';
import {
  SriSoapClient,
  FacturaService,
  NotaCreditoService,
  NotaDebitoService,
  RetencionService,
  GuiaRemisionService,
  XmlBuilderService,
} from './services';
import { SriRepositoryService } from './services/sri-repository.service';
import { XmlStorageService } from './services/xml-storage.service';

/**
 * Modo sin Redis (REDIS_ENABLED=false): no existe la cola 'sri-emision'.
 * Aunque SRI_EMISION_ASYNC=true, SriService debe emitir en modo síncrono y no fallar.
 */
describe('SriService sin Redis (sin cola de emisión)', () => {
  let service: SriService;
  const facturaService = { emitirFactura: jest.fn() };
  const config = { get: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const vacio = { useValue: {} };

    const module = await Test.createTestingModule({
      providers: [
        SriService,
        { provide: FacturaService, useValue: facturaService },
        { provide: ConfigService, useValue: config },
        { provide: SriSoapClient, ...vacio },
        { provide: SriRepositoryService, ...vacio },
        { provide: XmlStorageService, ...vacio },
        { provide: NotaCreditoService, ...vacio },
        { provide: NotaDebitoService, ...vacio },
        { provide: RetencionService, ...vacio },
        { provide: GuiaRemisionService, ...vacio },
        { provide: EventEmitter2, ...vacio },
        { provide: XmlBuilderService, ...vacio },
        { provide: DatabaseService, ...vacio },
        // Nota: a propósito NO se provee getQueueToken('sri-emision')
      ],
    }).compile();

    service = module.get(SriService);
  });

  it('SRI_EMISION_ASYNC=true sin cola → emite síncrono vía FacturaService', async () => {
    config.get.mockImplementation((k: string) => (k === 'SRI_EMISION_ASYNC' ? 'true' : undefined));
    facturaService.emitirFactura.mockResolvedValue({ success: true, estado: 'AUTORIZADO' });

    const result = await service.emitirFactura({ ruc: 'x' } as any);

    expect(facturaService.emitirFactura).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ success: true, estado: 'AUTORIZADO' });
  });

  it('SRI_EMISION_ASYNC=false sin cola → emite síncrono (comportamiento normal)', async () => {
    config.get.mockImplementation(() => 'false');
    facturaService.emitirFactura.mockResolvedValue({ success: true });

    await service.emitirFactura({} as any);

    expect(facturaService.emitirFactura).toHaveBeenCalledTimes(1);
  });
});
