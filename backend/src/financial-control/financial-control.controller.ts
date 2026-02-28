import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { FinancialControlService } from './financial-control.service';
import { CreateFinancialProfileDto } from './financial-control.dto';
import { AuthGuard } from '../auth/auth.guard';

@Controller('financial-control')
@UseGuards(AuthGuard)
export class FinancialControlController {
  constructor(private readonly service: FinancialControlService) {}

  @Post('profile')
  async upsertProfile(@Request() req, @Body() data: CreateFinancialProfileDto) {
    return this.service.upsertProfile(req.user.sub, data);
  }

  @Get('profile')
  async getProfile(@Request() req) {
    return this.service.getProfile(req.user.sub);
  }

  @Get('projection')
  async getProjection(@Request() req) {
    return this.service.getProjection(req.user.sub);
  }
}
