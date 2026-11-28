import { RidePdfService } from './ride-pdf.service';

describe('RidePdfService', () => {
  const service = new RidePdfService();

  const datos = (extra: Record<string, unknown> = {}) => ({
    rucEmisor: '1790012345001',
    razonSocialEmisor: 'EMPRESA DE PRUEBA',
    nombreComercial: '',
    direccionMatriz: 'Av. Principal 123',
    direccionEstablecimiento: 'Av. Principal 123',
    obligadoContabilidad: 'NO',
    contribuyenteEspecial: '',
    agenteRetencion: '',
    leyendaRimpe: 'CONTRIBUYENTE NEGOCIO POPULAR - RÉGIMEN RIMPE',
    tipoComprobanteDescripcion: 'Factura',
    ambienteDescripcion: 'PRUEBAS',
    tipoEmisionDescripcion: 'NORMAL',
    numeroComprobante: '001-001-000000001',
    fechaEmisionFormato: '28/11/2026 10:00:00',
    claveAcceso: '2811202601179001234500110010010000000011234567813',
    numAutorizacion: '2811202601179001234500110010010000000011234567813',
    fechaAutorizacionFormato: '28/11/2026 10:00:05',
    razonSocialComprador: 'CONSUMIDOR FINAL',
    identificacionComprador: '9999999999999',
    tipoIdentificacionComprador: 'CONSUMIDOR FINAL',
    receptorDireccion: '',
    receptorEmail: '',
    subtotalFormato: '$5.00',
    totalDescuentoFormato: '$0.00',
    propinaFormato: '$0.00',
    totalFormato: '$5.75',
    detalles: [
      {
        codigoPrincipal: 'P1',
        codigoAuxiliar: '',
        descripcion: 'Servicio',
        cantidadFormato: '1.00',
        precioUnitarioFormato: '$5.00',
        descuentoFormato: '$0.00',
        subtotalFormato: '$5.00',
      },
    ],
    totales: [
      { codigo: '2', descripcion: 'IVA 15%', tarifa: 15, baseImponibleFormato: '$5.00', valorFormato: '$0.75' },
    ],
    pagos: [{ formaPagoDescripcion: 'TARJETA DE DÉBITO', totalFormato: '$5.75' }],
    infoAdicional: [{ nombre: 'Email', valor: 'a@b.com' }],
    ...extra,
  });

  it('genera un PDF válido', async () => {
    const pdf = await service.render(datos());
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.length).toBeGreaterThan(2000);
  });

  it('no falla sin clave de acceso ni secciones opcionales', async () => {
    const pdf = await service.render(
      datos({ claveAcceso: '', numAutorizacion: '', infoAdicional: [], pagos: [], leyendaRimpe: '' }),
    );
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('pagina cuando hay muchas líneas', async () => {
    const linea = datos().detalles[0];
    const pdf = await service.render(datos({ detalles: Array.from({ length: 120 }, () => linea) }));
    expect(pdf.toString('latin1')).toMatch(/\/Count [2-9]/);
  });
});
