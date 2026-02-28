import { FinancialControlService } from './financial-control.service';
import { CreateFinancialProfileDto } from './financial-control.dto';
export declare class FinancialControlController {
    private readonly service;
    constructor(service: FinancialControlService);
    upsertProfile(req: any, data: CreateFinancialProfileDto): Promise<{
        id: number;
        userId: number;
        monthlyIncome: import("@prisma/client/runtime/library").Decimal;
        fixedExpenses: import("@prisma/client/runtime/library").Decimal;
        has13thSalary: boolean;
        vacationMonth: number | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getProfile(req: any): Promise<{
        id: number;
        userId: number;
        monthlyIncome: import("@prisma/client/runtime/library").Decimal;
        fixedExpenses: import("@prisma/client/runtime/library").Decimal;
        has13thSalary: boolean;
        vacationMonth: number | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getProjection(req: any): Promise<any[] | {
        error: string;
    }>;
}
