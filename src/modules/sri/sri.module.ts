import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { SriController } from './sri.controller';
import { CatalogosController } from './catalogos.controller';
import { SriService } from './sri.service';
import {
  ClaveAccesoService,
  XmlBuilderService,
  XmlSignerService,
  SriSoapFactoryService,
  SriSoapClient,
  IdentificacionValidatorService,
  CatalogoValidatorService,
  SriBaseService,
  FacturaService,
  NotaCreditoService,
  NotaDebitoService,
  RetencionService,
  GuiaRemisionService,
} from './services';
import { SriRepositoryService } from './services/sri-repository.service';
import { XmlStorageService } from './services/xml-storage.service';
import { EmisoresModule } from '../emisores/emisores.module';
import { PdfModule } from '../pdf/pdf.module';
import { TemplateModule } from '../template/template.module';
import { SriEmisionProcessor } from './processors/sri-emision.processor';
import { RideService } from './services/ride.service';
import { RidePdfService } from './services/ride-pdf.service';
import { isRedisEnabled } from '../../common/utils/redis-flag';

@Module({
  imports: [
    ConfigModule,
    EmisoresModule,
    PdfModule,
    TemplateModule,
    // Cola de emisión asíncrona: requiere Redis (si REDIS_ENABLED=false la emisión es siempre síncrona)
    ...(isRedisEnabled() ? [BullModule.registerQueue({ name: 'sri-emision' })] : []),
  ],
  controllers: [SriController, CatalogosController],
  providers: [
    SriService,
    SriBaseService,
    FacturaService,
    NotaCreditoService,
    NotaDebitoService,
    RetencionService,
    GuiaRemisionService,
    SriRepositoryService,
    XmlStorageService,
    ClaveAccesoService,
    XmlBuilderService,
    XmlSignerService,
    SriSoapFactoryService,
    SriSoapClient,
    IdentificacionValidatorService,
    CatalogoValidatorService,
    ...(isRedisEnabled() ? [SriEmisionProcessor] : []),
    RideService,
    RidePdfService,
  ],
  exports: [
    SriService,
    SriBaseService,
    FacturaService,
    NotaCreditoService,
    NotaDebitoService,
    RetencionService,
    GuiaRemisionService,
    SriRepositoryService,
    XmlStorageService,
    ClaveAccesoService,
    XmlBuilderService,
    XmlSignerService,
    SriSoapFactoryService,
    CatalogoValidatorService,
    RideService,
  ],
})
export class SriModule {}
