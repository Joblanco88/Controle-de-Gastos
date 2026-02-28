"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("../app.module");
const open_finance_service_1 = require("../open-finance/open-finance.service");
async function bootstrap() {
    const app = await core_1.NestFactory.createApplicationContext(app_module_1.AppModule);
    const openFinanceService = app.get(open_finance_service_1.OpenFinanceService);
    console.log('Syncing for user 1...');
    await openFinanceService.importExistingConnections(1);
    console.log('Done.');
    await app.close();
}
bootstrap();
//# sourceMappingURL=sync-pluggy.js.map