import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Injectable()
export class AppService {
  constructor(private prisma: PrismaService) {}

  getHello(): string {
    return 'Personal Finance API is running!';
  }

  async checkDatabase() {
    try {
      const userCount = await this.prisma.user.count();
      return { status: 'ok', database: 'connected', userCount };
    } catch (error) {
      return { status: 'error', database: 'disconnected', error: error.message };
    }
  }
}
