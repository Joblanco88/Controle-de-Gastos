import { PrismaService } from '../prisma.service';
import { Prisma, Account } from '@prisma/client';
export declare class AccountsService {
    private prisma;
    constructor(prisma: PrismaService);
    create(userId: number, data: {
        name: string;
        type: string;
        currentBalance?: number;
    }): Promise<Account>;
    findAll(userId: number): Promise<Account[]>;
    findOne(id: number, userId: number): Promise<Account | null>;
    update(id: number, userId: number, data: Prisma.AccountUpdateInput): Promise<Account>;
    remove(id: number, userId: number): Promise<Account>;
}
