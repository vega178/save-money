import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { AutoMovesService } from './auto-moves.service';

/**
 * Runs due auto-moves every day at 06:00 server time, and once at startup to catch up
 * on anything missed while the server was down. Disabled under NODE_ENV=test.
 */
@Injectable()
export class AutoMovesScheduler implements OnApplicationBootstrap {
  private readonly logger = new Logger(AutoMovesScheduler.name);
  private running = false;

  constructor(private readonly autoMovesService: AutoMovesService) {}

  async onApplicationBootstrap(): Promise<void> {
    if (process.env.NODE_ENV === 'test') return;
    await this.run();
  }

  @Cron('0 6 * * *', { name: 'auto-moves', disabled: process.env.NODE_ENV === 'test' })
  async handleCron(): Promise<void> {
    await this.run();
  }

  private async run(): Promise<void> {
    if (this.running) return; // never overlap two passes in one process
    this.running = true;
    try {
      await this.autoMovesService.runDue();
    } catch (err) {
      this.logger.error(`Auto-move pass failed: ${(err as Error).message}`);
    } finally {
      this.running = false;
    }
  }
}
