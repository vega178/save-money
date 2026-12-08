import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser, RequestUser } from '../auth/decorators/current-user.decorator';
import { GoalsService } from './goals.service';
import { AutoMovesService } from './auto-moves.service';
import { PauseAutoMoveDto, UpsertAutoMoveDto } from './dto/auto-move.dto';

@ApiTags('Auto-moves')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('goals/:id/auto-move')
export class AutoMovesController {
  constructor(
    private readonly goalsService: GoalsService,
    private readonly autoMovesService: AutoMovesService,
  ) {}

  private owned(id: number, user: RequestUser) {
    return this.goalsService.assertGoalOwnership(id, user.userId, user.isAdmin);
  }

  @ApiOperation({ summary: "Get a goal's auto-move rule (null when none)" })
  @ApiParam({ name: 'id', type: Number })
  @Get()
  async get(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: RequestUser) {
    await this.owned(id, user);
    return this.autoMovesService.findForGoal(id);
  }

  @ApiOperation({
    summary: 'Create or replace the auto-move rule',
    description: 'weekly needs `weekday` (0 = Sunday); monthly needs `daysOfMonth` (1–2 days). The first run is after today.',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 400, description: 'Invalid schedule, or the goal is not active.' })
  @Put()
  async upsert(@Param('id', ParseIntPipe) id: number, @Body() dto: UpsertAutoMoveDto, @CurrentUser() user: RequestUser) {
    const goal = await this.owned(id, user);
    return this.autoMovesService.upsert(goal, dto);
  }

  @ApiOperation({ summary: 'Pause or resume the auto-move rule' })
  @ApiParam({ name: 'id', type: Number })
  // PUT (not PATCH) because the CORS policy allows only GET, POST, PUT and DELETE.
  @Put('pause')
  async pause(@Param('id', ParseIntPipe) id: number, @Body() dto: PauseAutoMoveDto, @CurrentUser() user: RequestUser) {
    const goal = await this.owned(id, user);
    return this.autoMovesService.setPaused(goal, dto.paused);
  }

  @ApiOperation({ summary: 'Delete the auto-move rule' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Rule deleted.' })
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: RequestUser) {
    await this.owned(id, user);
    await this.autoMovesService.remove(id);
  }
}
