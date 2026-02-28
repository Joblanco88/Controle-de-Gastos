import { OpenFinanceService } from './open-finance.service';
export declare class OpenFinanceController {
    private readonly openFinanceService;
    constructor(openFinanceService: OpenFinanceService);
    listConnections(req: any): Promise<{
        id: number;
        userId: number;
        provider: string;
        externalId: string;
        institutionName: string;
        imageUrl: string | null;
        status: string;
        lastSyncAt: Date | null;
        createdAt: Date;
    }[]>;
    getConnectToken(req: any): Promise<{
        accessToken: string;
        error?: undefined;
    } | {
        error: string;
        accessToken?: undefined;
    }>;
    syncExisting(req: any): Promise<{
        status: string;
    }>;
    refreshItems(req: any): Promise<{
        status: string;
    }>;
    connectPluggy(req: any, body: {
        itemId: string;
    }): Promise<{
        id: number;
        userId: number;
        provider: string;
        externalId: string;
        institutionName: string;
        imageUrl: string | null;
        status: string;
        lastSyncAt: Date | null;
        createdAt: Date;
    }>;
    sync(req: any, id: string): Promise<{
        status: string;
    }>;
}
