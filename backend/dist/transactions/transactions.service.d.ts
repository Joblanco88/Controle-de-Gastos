import { PrismaService } from '../prisma.service';
import { Transaction } from '@prisma/client';
export declare class TransactionsService {
    private prisma;
    constructor(prisma: PrismaService);
    findAll(userId: number): Promise<Transaction[]>;
}
