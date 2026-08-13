import { Controller, Post, UseGuards } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { SessionGuard } from '../common/guards/session.guard';

@Controller('scheduler')
@UseGuards(SessionGuard)
export class SchedulerController {
  constructor(private readonly schedulerService: SchedulerService) {}

  @Post('trigger')
  async triggerRetentionCheck() {
    const result = await this.schedulerService.runRetentionCheck();
    return {
      success: true,
      message: 'Scheduled retention check triggered manually',
      data: result,
    };
  }
}
