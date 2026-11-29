import { ConfigService } from '@nestjs/config';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { XmlStorageService } from './xml-storage.service';

describe('XmlStorageService — rutas con separador de Windows', () => {
  let dir: string;
  let service: XmlStorageService;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'xml-'));
    mkdirSync(join(dir, '1790012345001', '2026', '11', 'autorizados'), { recursive: true });
    writeFileSync(join(dir, '1790012345001', '2026', '11', 'autorizados', 'a.xml'), '<factura/>');
    const config = { get: (k: string) => (k === 'directories.xmls' || k === 'paths.xmls' ? dir : dir) } as unknown as ConfigService;
    service = new XmlStorageService(config);
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('lee con ruta relativa estilo Linux', () => {
    expect(service.readXml('1790012345001/2026/11/autorizados/a.xml')).toBe('<factura/>');
  });

  it('lee con ruta relativa guardada con "\\" desde Windows', () => {
    expect(service.readXml(['1790012345001', '2026', '11', 'autorizados', 'a.xml'].join('\\'))).toBe('<factura/>');
  });

  it('devuelve null si no existe', () => {
    expect(service.readXml('no/existe.xml')).toBeNull();
  });
});
