import { AccountsService } from './accounts.service';
export declare class AccountsController {
    private readonly accountsService;
    constructor(accountsService: AccountsService);
    create(req: any, createAccountDto: {
        name: string;
        type: string;
        currentBalance?: number;
    }): Promise<{
        name: string;
        id: number;
        createdAt: Date;
        externalId: string | null;
        type: string;
        currentBalance: import("@prisma/client/runtime/library").Decimal;
        bankConnectionId: number | null;
        userId: number;
    }>;
    findAll(req: any): Promise<{
        name: string;
        id: number;
        createdAt: Date;
        externalId: string | null;
        type: string;
        currentBalance: import("@prisma/client/runtime/library").Decimal;
        bankConnectionId: number | null;
        userId: number;
    }[]>;
    findOne(req: any, id: string): Promise<{
        name: string;
        id: number;
        createdAt: Date;
        externalId: string | null;
        type: string;
        currentBalance: import("@prisma/client/runtime/library").Decimal;
        bankConnectionId: number | null;
        userId: number;
    }>;
    update(req: any, id: string, updateAccountDto: {
        name?: string;
        type?: string;
        currentBalance?: number;
    }): Promise<{
        name: string;
        id: number;
        createdAt: Date;
        externalId: string | null;
        type: string;
        currentBalance: import("@prisma/client/runtime/library").Decimal;
        bankConnectionId: number | null;
        userId: number;
    }>;
    remove(req: any, id: string): Promise<{
        name: string;
        id: number;
        createdAt: Date;
        externalId: string | null;
        type: string;
        currentBalance: import("@prisma/client/runtime/library").Decimal;
        bankConnectionId: number | null;
        userId: number;
    }>;
}
