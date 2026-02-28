import { PrismaService } from './prisma.service';
export declare class AppService {
    private prisma;
    constructor(prisma: PrismaService);
    getHello(): string;
    checkDatabase(): Promise<{
        status: string;
        database: string;
        userCount: number;
        error?: undefined;
    } | {
        status: string;
        database: string;
        error: any;
        userCount?: undefined;
    }>;
}
