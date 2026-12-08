import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { GoalsService } from './goals.service';
import { CreateGoalDto, UpdateGoalDto } from './dto/create-goal.dto';
import { CreateMoveDto, CreateWithdrawalDto } from './dto/create-move.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser, RequestUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Goals')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class GoalsController {
  constructor(private readonly goalsService: GoalsService) {}

  /** Throws ForbiddenException if the requesting user is not the owner (or admin). */
  private assertOwnership(currentUser: RequestUser, targetUserId: number): void {
    if (!currentUser.isAdmin && currentUser.userId !== targetUserId) {
      throw new ForbiddenException('You do not have permission to access this resource.');
    }
  }

  // ── Goals by user ─────────────────────────────────────────────────────────

  @ApiOperation({ summary: "List a user's goals with progress" })
  @ApiParam({ name: 'id', type: Number, description: 'User ID' })
  @ApiResponse({ status: 200, description: 'Goals, each with a computed `progress` object.' })
  @Get('users/:id/goals')
  findForUser(@Param('id', ParseIntPipe) id: number, @CurrentUser() currentUser: RequestUser) {
    this.assertOwnership(currentUser, id);
    return this.goalsService.findByUserId(id);
  }

  @ApiOperation({
    summary: "Summary of a user's goals for the dashboard",
    description:
      'Totals per currency, active/promoted/archived counts, the 3 goals closest to promotion, ' +
      'the 3 cheapest next rank-ups, moves per month for the last 6 months and the 5 latest moves.',
  })
  @ApiParam({ name: 'id', type: Number, description: 'User ID' })
  @Get('users/:id/goals/summary')
  getSummary(@Param('id', ParseIntPipe) id: number, @CurrentUser() currentUser: RequestUser) {
    this.assertOwnership(currentUser, id);
    return this.goalsService.getSummary(id);
  }

  @ApiOperation({ summary: 'Create a goal for a user' })
  @ApiParam({ name: 'id', type: Number, description: 'User ID' })
  @ApiResponse({ status: 201, description: 'Goal created.' })
  @Post('users/:id/goals')
  @HttpCode(HttpStatus.CREATED)
  createForUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateGoalDto,
    @CurrentUser() currentUser: RequestUser,
  ) {
    this.assertOwnership(currentUser, id);
    return this.goalsService.createForUser(id, dto);
  }

  // ── Single goal ───────────────────────────────────────────────────────────

  @ApiOperation({ summary: 'Get a goal with progress' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Goal found.' })
  @ApiResponse({ status: 404, description: 'Goal not found.' })
  @Get('goals/:id')
  async findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() currentUser: RequestUser) {
    const goal = await this.goalsService.assertGoalOwnership(id, currentUser.userId, currentUser.isAdmin);
    return this.goalsService.getWithProgress(goal);
  }

  @ApiOperation({
    summary: 'Get progress for a goal',
    description: 'saved, remaining, percent, rank (0 to 8), pacePerWeek, weeksToTarget, moveCount, lastMoveDate.',
  })
  @ApiParam({ name: 'id', type: Number })
  @Get('goals/:id/progress')
  async progress(@Param('id', ParseIntPipe) id: number, @CurrentUser() currentUser: RequestUser) {
    const goal = await this.goalsService.assertGoalOwnership(id, currentUser.userId, currentUser.isAdmin);
    return (await this.goalsService.getWithProgress(goal)).progress;
  }

  @ApiOperation({ summary: 'Update a goal' })
  @ApiParam({ name: 'id', type: Number })
  @Put('goals/:id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGoalDto,
    @CurrentUser() currentUser: RequestUser,
  ) {
    const goal = await this.goalsService.assertGoalOwnership(id, currentUser.userId, currentUser.isAdmin);
    return this.goalsService.update(goal, dto);
  }

  @ApiOperation({ summary: 'Delete a goal and its moves' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Goal deleted.' })
  @ApiResponse({ status: 400, description: 'The goal is the Castle and still holds money.' })
  @Delete('goals/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() currentUser: RequestUser) {
    const goal = await this.goalsService.assertGoalOwnership(id, currentUser.userId, currentUser.isAdmin);
    await this.goalsService.remove(goal);
  }

  // ── Moves ─────────────────────────────────────────────────────────────────

  @ApiOperation({ summary: 'List moves for a goal (newest first)' })
  @ApiParam({ name: 'id', type: Number })
  @Get('goals/:id/moves')
  async findMoves(@Param('id', ParseIntPipe) id: number, @CurrentUser() currentUser: RequestUser) {
    await this.goalsService.assertGoalOwnership(id, currentUser.userId, currentUser.isAdmin);
    return this.goalsService.findMoves(id);
  }

  @ApiOperation({
    summary: 'Add a move to a goal',
    description: 'Returns the new move and the updated goal. An active goal that reaches its target becomes promoted.',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Move added.' })
  @Post('goals/:id/moves')
  @HttpCode(HttpStatus.CREATED)
  async addMove(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateMoveDto,
    @CurrentUser() currentUser: RequestUser,
  ) {
    const goal = await this.goalsService.assertGoalOwnership(id, currentUser.userId, currentUser.isAdmin);
    return this.goalsService.addMove(goal, dto);
  }

  @ApiOperation({
    summary: 'Withdraw money from a goal',
    description:
      'Records a negative move. The Castle (emergency fund) needs `reason` and `confirmName` equal to its name. ' +
      'The amount cannot exceed what the goal holds. Returns the withdrawal and the updated goal.',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Withdrawal recorded.' })
  @ApiResponse({ status: 400, description: 'More than the goal holds, or the Castle confirmation is missing or wrong.' })
  @Post('goals/:id/withdrawals')
  @HttpCode(HttpStatus.CREATED)
  async withdraw(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateWithdrawalDto,
    @CurrentUser() currentUser: RequestUser,
  ) {
    const goal = await this.goalsService.assertGoalOwnership(id, currentUser.userId, currentUser.isAdmin);
    return this.goalsService.withdraw(goal, dto);
  }

  @ApiOperation({ summary: 'Delete a move from a goal' })
  @ApiParam({ name: 'id', type: Number })
  @ApiParam({ name: 'moveId', type: Number })
  @ApiResponse({ status: 204, description: 'Move deleted.' })
  @Delete('goals/:id/moves/:moveId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeMove(
    @Param('id', ParseIntPipe) id: number,
    @Param('moveId', ParseIntPipe) moveId: number,
    @CurrentUser() currentUser: RequestUser,
  ) {
    const goal = await this.goalsService.assertGoalOwnership(id, currentUser.userId, currentUser.isAdmin);
    await this.goalsService.removeMove(goal, moveId);
  }
}
