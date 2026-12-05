import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { PersonalRecordDto, RecordQueryDto } from './dto/record.dto';
import { RecordsService } from './records.service';

@ApiTags('records')
@ApiBearerAuth()
@Controller('records')
export class RecordsController {
  constructor(private readonly records: RecordsService) {}

  /** Most recent personal records, newest first. */
  @Get()
  recent(
    @CurrentUser() user: AuthUser,
    @Query() query: RecordQueryDto,
  ): Promise<PersonalRecordDto[]> {
    return this.records.recent(user.id, query.limit ?? 10);
  }
}
