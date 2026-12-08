import { Injectable } from '@nestjs/common';
import { BillsService } from '../bills/bills.service';
import { GoalsService } from '../goals/goals.service';
import { buildInsights, Insight, InsightLanguage } from './build-insights';

@Injectable()
export class InsightsService {
  constructor(
    private readonly billsService: BillsService,
    private readonly goalsService: GoalsService,
  ) {}

  async forUser(userId: number, now: Date = new Date(), lang: InsightLanguage = 'en'): Promise<Insight[]> {
    const [bills, goals] = await Promise.all([
      this.billsService.getBillsByUserId(userId),
      this.goalsService.findByUserId(userId),
    ]);
    return buildInsights(bills, goals, now, lang);
  }
}
