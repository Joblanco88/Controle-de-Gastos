"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('Cleaning up mock connections...');
    const result = await prisma.bankConnection.deleteMany({
        where: {
            provider: 'mock'
        }
    });
    console.log(`Deleted ${result.count} mock connections.`);
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=cleanup-mocks.js.map