"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('--- Bank Connections ---');
    const connections = await prisma.bankConnection.findMany({
        include: { accounts: true }
    });
    console.log(JSON.stringify(connections, null, 2));
    console.log('\n--- Accounts (orphaned check) ---');
    const accounts = await prisma.account.findMany({
        where: { bankConnectionId: null }
    });
    console.log(JSON.stringify(accounts, null, 2));
}
main()
    .catch((e) => console.error(e))
    .finally(async () => await prisma.$disconnect());
//# sourceMappingURL=inspect-db.js.map