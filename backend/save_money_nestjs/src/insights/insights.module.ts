import { Module } from '@nestjs/common';
import { BillsModule } from '../bills/bills.module';
import { GoalsModule } from '../goals/goals.module';
import { InsightsController } from './insights.controller';
import { InsightsService } from './insights.service';

@Module({
  imports: [BillsModule, GoalsModule],
  controllers: [InsightsController],
  providers: [InsightsService],
})
export class InsightsModule {}
