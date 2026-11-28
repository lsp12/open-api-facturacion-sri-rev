import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EmisorDto } from './common.dto';

/**
 * El campo <contribuyenteRimpe> del SRI admite dos leyendas distintas según el régimen:
 * emprendedor y negocio popular. Antes el DTO solo aceptaba la primera, por lo que un
 * negocio popular no podía emitir facturas con su leyenda correcta.
 */
describe('EmisorDto — contribuyenteRimpe', () => {
  const base = {
    ruc: '1790012345001',
    razonSocial: 'EMPRESA DE PRUEBA S.A.',
    dirMatriz: 'AV. PRINCIPAL 123 Y SECUNDARIA',
    establecimiento: '001',
    puntoEmision: '001',
    obligadoContabilidad: 'NO',
  };

  const errores = async (extra: Record<string, unknown>) =>
    validate(plainToInstance(EmisorDto, { ...base, ...extra }));

  it('es opcional (contribuyentes fuera del RIMPE)', async () => {
    expect(await errores({})).toHaveLength(0);
  });

  it.each([
    'CONTRIBUYENTE RÉGIMEN RIMPE',
    'CONTRIBUYENTE NEGOCIO POPULAR - RÉGIMEN RIMPE',
  ])('acepta la leyenda "%s"', async (leyenda) => {
    expect(await errores({ contribuyenteRimpe: leyenda })).toHaveLength(0);
  });

  it.each([
    'CONTRIBUYENTE RIMPE',
    'NEGOCIO POPULAR',
    'contribuyente régimen rimpe',
    'SI',
  ])('rechaza una leyenda inventada: "%s"', async (leyenda) => {
    const result = await errores({ contribuyenteRimpe: leyenda });
    expect(result).toHaveLength(1);
    expect(result[0].property).toBe('contribuyenteRimpe');
  });
});
