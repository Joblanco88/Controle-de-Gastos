import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma.service';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { AccountsModule } from './accounts/accounts.module';
import { OpenFinanceModule } from './open-finance/open-finance.module';
import { TransactionsModule } from './transactions/transactions.module';
import { FinancialControlModule } from './financial-control/financial-control.module';

@Module({
  imports: [UsersModule, AuthModule, AccountsModule, OpenFinanceModule, TransactionsModule, FinancialControlModule],
  controllers: [AppController],
  providers: [AppService, PrismaService],
})
export class AppModule {}
