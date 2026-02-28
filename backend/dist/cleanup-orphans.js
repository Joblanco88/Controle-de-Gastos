"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('Cleaning up orphaned mock accounts...');
    const result = await prisma.account.deleteMany({
        where: {
            OR: [
                { bankConnectionId: null },
                { externalId: { startsWith: 'acc_' } }
            ]
        }
    });
    console.log(`Deleted ${result.count} mock/orphaned accounts.`);
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=cleanup-orphans.js.map