import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GoalsService } from './goals.service';
import { GoalsController } from './goals.controller';
import { AutoMovesService } from './auto-moves.service';
import { AutoMovesController } from './auto-moves.controller';
import { AutoMovesScheduler } from './auto-moves.scheduler';
import { Goal } from './entities/goal.entity';
import { Move } from './entities/move.entity';
import { AutoMoveRule } from './entities/auto-move-rule.entity';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Goal, Move, AutoMoveRule, User])],
  controllers: [GoalsController, AutoMovesController],
  providers: [GoalsService, AutoMovesService, AutoMovesScheduler],
  exports: [GoalsService, AutoMovesService],
})
export class GoalsModule {}
