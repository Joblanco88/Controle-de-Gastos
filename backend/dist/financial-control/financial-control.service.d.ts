import { PrismaService } from '../prisma.service';
import { CreateFinancialProfileDto } from './financial-control.dto';
export declare class FinancialControlService {
    private prisma;
    constructor(prisma: PrismaService);
    upsertProfile(userId: number, data: CreateFinancialProfileDto): Promise<{
        id: number;
        userId: number;
        monthlyIncome: import("@prisma/client/runtime/library").Decimal;
        fixedExpenses: import("@prisma/client/runtime/library").Decimal;
        has13thSalary: boolean;
        vacationMonth: number | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getProfile(userId: number): Promise<{
        id: number;
        userId: number;
        monthlyIncome: import("@prisma/client/runtime/library").Decimal;
        fixedExpenses: import("@prisma/client/runtime/library").Decimal;
        has13thSalary: boolean;
        vacationMonth: number | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getProjection(userId: number): Promise<any[] | {
        error: string;
    }>;
    private calculateEstimatedInvoiceTotal;
}
