import { PrismaService } from '../prisma.service';
import { BankConnection } from '@prisma/client';
export declare class OpenFinanceService {
    private prisma;
    private pluggyClient;
    constructor(prisma: PrismaService);
    listConnections(userId: number): Promise<BankConnection[]>;
    getConnectToken(userId?: number, itemId?: string): Promise<string>;
    importExistingConnections(userId: number): Promise<void>;
    createPluggyConnection(userId: number, itemId: string): Promise<BankConnection>;
    forceUpdateItem(itemId: string): Promise<void>;
    syncConnection(connectionId: number, userId: number): Promise<void>;
    private syncPluggyData;
}
