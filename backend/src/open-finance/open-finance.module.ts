import { Module } from '@nestjs/common';
import { OpenFinanceService } from './open-finance.service';
import { OpenFinanceController } from './open-finance.controller';
import { PrismaService } from '../prisma.service';

@Module({
  providers: [OpenFinanceService, PrismaService],
  controllers: [OpenFinanceController],
  exports: [OpenFinanceService],
})
export class OpenFinanceModule {}
