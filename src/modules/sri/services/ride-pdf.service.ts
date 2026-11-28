import { Injectable } from '@nestjs/common';
import * as bwipjs from 'bwip-js';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const PdfPrinter = require('pdfmake');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const vfsFonts = require('pdfmake/build/vfs_fonts') as Record<string, string>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;

const GRIS = '#555555';
const BORDE = '#888888';

/**
 * Renderizador propio del RIDE (Representación Impresa del Documento Electrónico).
 * Reemplaza a Carbone: no requiere servidor externo ni licencia, y dibuja el código
 * de barras Code128 de la clave de acceso que exige el formato oficial del SRI.
 */
@Injectable()
export class RidePdfService {
  private readonly printer = new PdfPrinter({
    Roboto: {
      normal: Buffer.from(vfsFonts['Roboto-Regular.ttf'], 'base64'),
      bold: Buffer.from(vfsFonts['Roboto-Medium.ttf'], 'base64'),
      italics: Buffer.from(vfsFonts['Roboto-Italic.ttf'], 'base64'),
      bolditalics: Buffer.from(vfsFonts['Roboto-MediumItalic.ttf'], 'base64'),
    },
  });

  async render(d: AnyRecord): Promise<Buffer> {
    const barras = await this.codigoBarras(d.claveAcceso);
    const definicion = this.construir(d, barras);
    const pdf = this.printer.createPdfKitDocument(definicion);
    return new Promise<Buffer>((resolve, reject) => {
      const partes: Buffer[] = [];
      pdf.on('data', (c: Buffer) => partes.push(c));
      pdf.on('end', () => resolve(Buffer.concat(partes)));
      pdf.on('error', reject);
      pdf.end();
    });
  }

  private async codigoBarras(clave: string): Promise<string | null> {
    if (!clave) return null;
    try {
      return await bwipjs.toSVG({
        bcid: 'code128',
        text: clave,
        height: 10,
        includetext: false,
        paddingwidth: 0,
        paddingheight: 0,
      });
    } catch {
      return null;
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private construir(d: AnyRecord, barras: string | null): any {
    const borde = {
      hLineColor: () => BORDE,
      vLineColor: () => BORDE,
      hLineWidth: () => 0.7,
      vLineWidth: () => 0.7,
    };

    const emisorLineas: AnyRecord[] = [
      { text: d.razonSocialEmisor, bold: true, fontSize: 11, margin: [0, 0, 0, 3] },
    ];
    if (d.nombreComercial && d.nombreComercial !== d.razonSocialEmisor) {
      emisorLineas.push({ text: d.nombreComercial, fontSize: 9, margin: [0, 0, 0, 3] });
    }
    emisorLineas.push(
      { text: [{ text: 'Dirección Matriz: ', bold: true }, d.direccionMatriz], fontSize: 8, margin: [0, 0, 0, 2] },
      { text: [{ text: 'Dirección Sucursal: ', bold: true }, d.direccionEstablecimiento], fontSize: 8, margin: [0, 0, 0, 2] },
    );
    if (d.contribuyenteEspecial) {
      emisorLineas.push({ text: [{ text: 'Contribuyente Especial Nro: ', bold: true }, d.contribuyenteEspecial], fontSize: 8 });
    }
    emisorLineas.push({
      text: [{ text: 'OBLIGADO A LLEVAR CONTABILIDAD: ', bold: true }, d.obligadoContabilidad],
      fontSize: 8,
      margin: [0, 0, 0, 2],
    });
    if (d.agenteRetencion) {
      emisorLineas.push({ text: 'Agente de Retención', fontSize: 8, bold: true });
    }
    if (d.leyendaRimpe) {
      emisorLineas.push({ text: d.leyendaRimpe, fontSize: 8, bold: true, margin: [0, 2, 0, 0] });
    }

    const claveBloque: AnyRecord[] = [
      { text: 'CLAVE DE ACCESO', bold: true, fontSize: 8, margin: [0, 4, 0, 2] },
    ];
    if (barras) claveBloque.push({ svg: barras, width: 235, height: 32 });
    claveBloque.push({ text: d.claveAcceso, fontSize: 7.5, margin: [0, 2, 0, 0] });

    const cabecera = {
      columns: [
        { width: '*', stack: emisorLineas, margin: [0, 0, 10, 0] },
        {
          width: 260,
          table: {
            widths: ['*'],
            body: [
              [
                {
                  margin: [4, 4, 4, 4],
                  stack: [
                    { text: [{ text: 'R.U.C.: ', bold: true }, d.rucEmisor], fontSize: 10, margin: [0, 0, 0, 3] },
                    { text: String(d.tipoComprobanteDescripcion).toUpperCase(), bold: true, fontSize: 12, margin: [0, 0, 0, 3] },
                    { text: [{ text: 'No. ', bold: true }, d.numeroComprobante], fontSize: 10, margin: [0, 0, 0, 3] },
                    { text: 'NÚMERO DE AUTORIZACIÓN', bold: true, fontSize: 8 },
                    { text: d.numAutorizacion || 'PENDIENTE DE AUTORIZACIÓN', fontSize: 7.5, margin: [0, 0, 0, 3] },
                    {
                      text: [{ text: 'FECHA Y HORA DE AUTORIZACIÓN: ', bold: true }, d.fechaAutorizacionFormato],
                      fontSize: 8,
                      margin: [0, 0, 0, 2],
                    },
                    { text: [{ text: 'AMBIENTE: ', bold: true }, d.ambienteDescripcion], fontSize: 8, margin: [0, 0, 0, 2] },
                    { text: [{ text: 'EMISIÓN: ', bold: true }, d.tipoEmisionDescripcion], fontSize: 8 },
                    ...claveBloque,
                  ],
                },
              ],
            ],
          },
          layout: borde,
        },
      ],
    };

    const comprador = {
      table: {
        widths: ['*', 'auto'],
        body: [
          [
            {
              margin: [4, 3, 4, 3],
              stack: [
                { text: [{ text: 'Razón Social / Nombres y Apellidos: ', bold: true }, d.razonSocialComprador] },
                ...(d.receptorDireccion ? [{ text: [{ text: 'Dirección: ', bold: true }, d.receptorDireccion] }] : []),
                ...(d.receptorEmail ? [{ text: [{ text: 'Correo: ', bold: true }, d.receptorEmail] }] : []),
              ],
            },
            {
              margin: [4, 3, 4, 3],
              stack: [
                { text: [{ text: `${d.tipoIdentificacionComprador || 'Identificación'}: `, bold: true }, d.identificacionComprador] },
                { text: [{ text: 'Fecha Emisión: ', bold: true }, String(d.fechaEmisionFormato).split(' ')[0]] },
              ],
            },
          ],
        ],
      },
      layout: borde,
      fontSize: 8,
      margin: [0, 10, 0, 8],
    };

    const filasDetalle = (d.detalles as AnyRecord[]).map((x) => [
      { text: x.codigoPrincipal, fontSize: 7.5 },
      { text: x.cantidadFormato, alignment: 'right' },
      {
        stack: [
          { text: x.descripcion },
          ...(x.codigoAuxiliar ? [{ text: `Cód. aux.: ${x.codigoAuxiliar}`, color: GRIS, fontSize: 7 }] : []),
        ],
      },
      { text: x.precioUnitarioFormato, alignment: 'right' },
      { text: x.descuentoFormato, alignment: 'right' },
      { text: x.subtotalFormato, alignment: 'right' },
    ]);

    const encabezado = ['Cód. Principal', 'Cant.', 'Descripción', 'Precio Unitario', 'Descuento', 'Precio Total'].map((t, i) => ({
      text: t,
      bold: true,
      alignment: i === 2 ? 'left' : i === 0 ? 'left' : 'right',
      fillColor: '#eeeeee',
    }));

    const modificado = d.docModificadoNumero
      ? {
          table: {
            widths: ['*'],
            body: [
              [
                {
                  margin: [4, 3, 4, 3],
                  stack: [
                    {
                      text: [
                        { text: 'Comprobante que se modifica: ', bold: true },
                        `${d.docModificadoTipoDescripcion} ${d.docModificadoNumero}`,
                        { text: '   Fecha de emisión (comprobante a modificar): ', bold: true },
                        d.docModificadoFechaFormato,
                      ],
                    },
                    ...(d.motivo ? [{ text: [{ text: 'Razón de modificación: ', bold: true }, d.motivo] }] : []),
                  ],
                },
              ],
            ],
          },
          layout: borde,
          fontSize: 8,
          margin: [0, 0, 0, 8],
        }
      : null;

    const detalle = {
      table: {
        headerRows: 1,
        widths: [60, 38, '*', 62, 55, 62],
        body: [encabezado, ...filasDetalle],
      },
      layout: borde,
      fontSize: 8,
    };

    // Totales: subtotales por tarifa de IVA + descuento + impuestos + total
    const t = (d.totales as AnyRecord[]) || [];
    const filaTotal = (etiqueta: string, valor: string, negrita = false) => [
      { text: etiqueta, bold: negrita },
      { text: valor, alignment: 'right', bold: negrita },
    ];
    const filasTotales: AnyRecord[][] = [];
    for (const x of t) {
      if (x.codigo === '2') {
        filasTotales.push(filaTotal(`SUBTOTAL ${String(x.descripcion).replace(/^IVA /, '')}`, x.baseImponibleFormato));
      }
    }
    filasTotales.push(filaTotal('SUBTOTAL SIN IMPUESTOS', d.subtotalFormato));
    filasTotales.push(filaTotal('DESCUENTO', d.totalDescuentoFormato));
    for (const x of t) {
      if (x.codigo === '2') {
        // Solo tarifas con IVA cobrado; 0%, no objeto y exento no generan fila de valor
        if (!['0', '6', '7'].includes(String(x.codigoPorcentaje))) filasTotales.push(filaTotal(x.descripcion, x.valorFormato));
      }
      else filasTotales.push(filaTotal(x.descripcion, x.valorFormato));
    }
    if (d.propinaFormato && d.propinaFormato !== '$0.00') filasTotales.push(filaTotal('PROPINA', d.propinaFormato));
    filasTotales.push(filaTotal('VALOR TOTAL', d.totalFormato, true));

    const caja = (titulo: string, filas: AnyRecord[][], anchos: (string | number)[]) => ({
      table: {
        widths: anchos,
        body: [[{ text: titulo, bold: true, colSpan: anchos.length, fillColor: '#eeeeee' }, ...anchos.slice(1).map(() => ({}))], ...filas],
      },
      layout: borde,
      fontSize: 8,
      margin: [0, 0, 0, 8],
    });

    const izquierda: AnyRecord[] = [];
    if ((d.infoAdicional as AnyRecord[]).length) {
      izquierda.push(
        caja(
          'Información Adicional',
          (d.infoAdicional as AnyRecord[]).map((x) => [{ text: x.nombre, bold: true }, { text: x.valor }]),
          [80, '*'],
        ),
      );
    }
    if ((d.pagos as AnyRecord[]).length) {
      izquierda.push(
        caja(
          'Forma de Pago',
          (d.pagos as AnyRecord[]).map((x) => [{ text: x.formaPagoDescripcion }, { text: x.totalFormato, alignment: 'right' }]),
          ['*', 55],
        ),
      );
    }

    return {
      pageSize: 'A4',
      pageMargins: [28, 28, 28, 36],
      defaultStyle: { font: 'Roboto', fontSize: 9 },
      info: { title: `${d.tipoComprobanteDescripcion} ${d.numeroComprobante}` },
      content: [
        cabecera,
        comprador,
        ...(modificado ? [modificado] : []),
        detalle,
        {
          margin: [0, 10, 0, 0],
          unbreakable: true,
          columns: [
            { width: '*', stack: izquierda, margin: [0, 0, 12, 0] },
            {
              width: 200,
              table: { widths: ['*', 70], body: filasTotales },
              layout: borde,
              fontSize: 8,
            },
          ],
        },
      ],
      footer: (pagina: number, total: number) => ({
        text: `Página ${pagina} de ${total}`,
        alignment: 'right',
        fontSize: 7,
        color: GRIS,
        margin: [0, 10, 28, 0],
      }),
    };
  }
}
