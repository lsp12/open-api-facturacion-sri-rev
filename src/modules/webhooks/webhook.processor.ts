import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { DatabaseService } from '../../database/database.service';
import { WebhookSender, WebhookJobData } from './webhook-sender';

export type { WebhookJobData };

/**
 * Processor de webhooks usando BullMQ (solo se registra con REDIS_ENABLED=true).
 * Los reintentos los gestiona la cola con backoff exponencial; el envío en sí
 * vive en WebhookSender, compartido con el reintento en proceso (modo sin Redis).
 */
@Processor('webhook-dispatch')
export class WebhookProcessor extends WorkerHost {
  private readonly sender: WebhookSender;

  constructor(db: DatabaseService) {
    super();
    this.sender = new WebhookSender(db);
  }

  async process(job: Job<WebhookJobData>): Promise<void> {
    await this.sender.send(job.data, job.attemptsMade + 1);
  }
}
