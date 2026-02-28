import { Module } from '@nestjs/common';
import { FinancialControlService } from './financial-control.service';
import { FinancialControlController } from './financial-control.controller';
import { PrismaService } from '../prisma.service';

@Module({
  controllers: [FinancialControlController],
  providers: [FinancialControlService, PrismaService],
})
export class FinancialControlModule {}
