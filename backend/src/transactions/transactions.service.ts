import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Transaction } from '@prisma/client';

@Injectable()
export class TransactionsService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: number): Promise<Transaction[]> {
    return this.prisma.transaction.findMany({
      where: {
        account: {
          userId: userId,
        },
      },
      include: {
        account: {
          include: {
            bankConnection: true
          }
        }
      },
      orderBy: {
        date: 'desc',
      },
    });
  }
}
