import { Controller, ForbiddenException, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser, RequestUser } from '../auth/decorators/current-user.decorator';
import { InsightsService } from './insights.service';
import { INSIGHT_LANGUAGES, InsightLanguage } from './build-insights';

@ApiTags('Insights')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users/:id/insights')
export class InsightsController {
  constructor(private readonly insightsService: InsightsService) {}

  @ApiOperation({
    summary: 'Plain-language tips from bills and goals',
    description:
      'Up to 4 tips, most urgent first: overdue bills, Castle coverage, last month vs the month before, ' +
      'top card over three months, subscriptions. Each has id, tone (good | warning | info), title, body and an optional action.',
  })
  @ApiParam({ name: 'id', type: Number, description: 'User ID' })
  @ApiQuery({ name: 'lang', required: false, enum: INSIGHT_LANGUAGES, description: 'Language of the tips (default en)' })
  @Get()
  forUser(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: RequestUser, @Query('lang') lang?: string) {
    if (!user.isAdmin && user.userId !== id) {
      throw new ForbiddenException('You do not have permission to access this resource.');
    }
    // Unknown languages fall back to English rather than failing the request.
    const language: InsightLanguage = (INSIGHT_LANGUAGES as readonly string[]).includes(lang ?? '') ? (lang as InsightLanguage) : 'en';
    return this.insightsService.forUser(id, new Date(), language);
  }
}
