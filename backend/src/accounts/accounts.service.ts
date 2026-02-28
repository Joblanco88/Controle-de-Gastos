import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Prisma, Account } from '@prisma/client';

@Injectable()
export class AccountsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, data: { name: string; type: string; currentBalance?: number }): Promise<Account> {
    return this.prisma.account.create({
      data: {
        userId,
        name: data.name,
        type: data.type,
        currentBalance: data.currentBalance || 0,
      },
    });
  }

  async findAll(userId: number): Promise<Account[]> {
    return this.prisma.account.findMany({
      where: { userId },
      include: {
        bankConnection: true,
        creditCards: true
      }
    });
  }

  async findOne(id: number, userId: number): Promise<Account | null> {
    return this.prisma.account.findFirst({
      where: { id, userId },
    });
  }

  async update(id: number, userId: number, data: Prisma.AccountUpdateInput): Promise<Account> {
    // Garante que a conta pertence ao usuário antes de atualizar
    const account = await this.prisma.account.findFirst({ where: { id, userId } });
    if (!account) throw new Error('Account not found');

    return this.prisma.account.update({
      where: { id },
      data,
    });
  }

  async remove(id: number, userId: number): Promise<Account> {
    const account = await this.prisma.account.findFirst({ where: { id, userId } });
    if (!account) throw new Error('Account not found');

    return this.prisma.account.delete({
      where: { id },
    });
  }
}
