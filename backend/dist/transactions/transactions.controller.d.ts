import { TransactionsService } from './transactions.service';
export declare class TransactionsController {
    private readonly transactionsService;
    constructor(transactionsService: TransactionsService);
    findAll(req: any): Promise<{
        id: number;
        createdAt: Date;
        externalId: string | null;
        type: string;
        accountId: number;
        status: string;
        categoryId: number | null;
        description: string;
        amount: import("@prisma/client/runtime/library").Decimal;
        date: Date;
        installmentNumber: number | null;
        totalInstallments: number | null;
    }[]>;
}
