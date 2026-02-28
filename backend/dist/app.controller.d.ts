import { AppService } from './app.service';
export declare class AppController {
    private readonly appService;
    constructor(appService: AppService);
    getHello(): string;
    checkHealth(): Promise<{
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
