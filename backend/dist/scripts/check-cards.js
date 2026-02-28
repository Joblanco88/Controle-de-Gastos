"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("../app.module");
const prisma_service_1 = require("../prisma.service");
async function bootstrap() {
    const app = await core_1.NestFactory.createApplicationContext(app_module_1.AppModule);
    const prisma = app.get(prisma_service_1.PrismaService);
    const cards = await prisma.creditCard.findMany({
        where: { userId: 1 }
    });
    console.log(JSON.stringify(cards, null, 2));
    await app.close();
}
bootstrap();
//# sourceMappingURL=check-cards.js.map