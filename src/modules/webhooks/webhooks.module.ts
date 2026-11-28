import { Module, Global } from '@nestjs/common';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';
import { WebhookProcessor } from './webhook.processor';
import { DatabaseModule } from '../../database/database.module';
import { EmisoresModule } from '../emisores/emisores.module';
import { isRedisEnabled } from '../../common/utils/redis-flag';

@Global()
@Module({
  imports: [DatabaseModule, EmisoresModule],
  controllers: [WebhooksController],
  // El procesador BullMQ solo existe con Redis; sin Redis WebhooksService reintenta en proceso
  providers: [WebhooksService, ...(isRedisEnabled() ? [WebhookProcessor] : [])],
  exports: [WebhooksService],
})
export class WebhooksModule {}
