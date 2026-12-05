import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { StatsSummaryDto, WeeklyVolumeDto, WeeklyVolumeQueryDto } from './dto/stats.dto';
import { StatsService } from './stats.service';

@ApiTags('stats')
@Controller('stats')
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  /** Weekly goal progress, streak and headline totals for the dashboard. */
  @Get('summary')
  summary(@CurrentUser() user: AuthUser): Promise<StatsSummaryDto> {
    return this.stats.summary(user.id);
  }

  @Get('weekly-volume')
  weeklyVolume(
    @CurrentUser() user: AuthUser,
    @Query() query: WeeklyVolumeQueryDto,
  ): Promise<WeeklyVolumeDto[]> {
    return this.stats.weeklyVolume(user.id, query.weeks ?? 8);
  }
}
