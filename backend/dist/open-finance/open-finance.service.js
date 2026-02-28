"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenFinanceService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma.service");
const pluggy_sdk_1 = require("pluggy-sdk");
let OpenFinanceService = class OpenFinanceService {
    constructor(prisma) {
        this.prisma = prisma;
        if (process.env.PLUGGY_CLIENT_ID && process.env.PLUGGY_CLIENT_SECRET) {
            this.pluggyClient = new pluggy_sdk_1.PluggyClient({
                clientId: process.env.PLUGGY_CLIENT_ID.trim(),
                clientSecret: process.env.PLUGGY_CLIENT_SECRET.trim(),
            });
            console.log('PluggyClient initialized with Client ID:', process.env.PLUGGY_CLIENT_ID.trim().substring(0, 5) + '...');
        }
    }
    async listConnections(userId) {
        return this.prisma.bankConnection.findMany({
            where: { userId },
        });
    }
    async getConnectToken(userId, itemId) {
        if (!this.pluggyClient) {
            throw new Error('Pluggy credentials not configured');
        }
        const options = userId ? { clientUserId: userId.toString() } : undefined;
        const data = await this.pluggyClient.createConnectToken(itemId, options);
        return data.accessToken;
    }
    async importExistingConnections(userId) {
        var _a;
        if (!this.pluggyClient)
            return;
        try {
            await this.pluggyClient.fetchConnectors({ name: 'Nubank' });
            console.log('Pluggy auth verified successfully.');
        }
        catch (e) {
            console.error('Pluggy auth failed during verification:', e);
            return;
        }
        let items;
        try {
            items = await this.pluggyClient.createGetRequest('items', undefined);
        }
        catch (e) {
            if ((e.response && e.response.statusCode === 401) || e.code === 401) {
                console.warn('Warning: Cannot list all Pluggy items (401 Unauthorized). Syncing local connections only.');
                const localConnections = await this.prisma.bankConnection.findMany({ where: { userId } });
                for (const conn of localConnections) {
                    try {
                        await this.syncPluggyData(conn);
                        console.log(`Synced connection ${conn.institutionName}`);
                    }
                    catch (err) {
                        console.error(`Failed to sync connection ${conn.id}`, err);
                    }
                }
                return;
            }
            console.log('Error fetching all items', e.message || e);
            return;
        }
        if (!items || !items.results)
            return;
        for (const item of items.results) {
            let connection = await this.prisma.bankConnection.findFirst({
                where: { externalId: item.id }
            });
            if (!connection) {
                try {
                    const connectorIdRaw = item.connectorId || ((_a = item.connector) === null || _a === void 0 ? void 0 : _a.id) || item.connector;
                    const connectorId = Number(connectorIdRaw);
                    const connector = await this.pluggyClient.fetchConnector(connectorId);
                    connection = await this.prisma.bankConnection.create({
                        data: {
                            userId,
                            provider: 'pluggy',
                            externalId: item.id,
                            institutionName: connector.name,
                            imageUrl: connector.imageUrl,
                            status: item.status,
                            lastSyncAt: item.lastUpdatedAt,
                        }
                    });
                }
                catch (err) {
                    console.error(`Failed to import item ${item.id}`, err);
                    continue;
                }
            }
            if (connection) {
                try {
                    await this.syncPluggyData(connection);
                }
                catch (err) {
                    console.error(`Failed to sync item ${item.id}`, err);
                }
            }
        }
    }
    async createPluggyConnection(userId, itemId) {
        var _a;
        if (!this.pluggyClient)
            throw new Error('Pluggy not configured');
        const item = await this.pluggyClient.fetchItem(itemId);
        console.log('DEBUG PLUGGY ITEM:', JSON.stringify(item, null, 2));
        const connectorIdRaw = item.connectorId || ((_a = item.connector) === null || _a === void 0 ? void 0 : _a.id) || item.connector;
        const connectorId = Number(connectorIdRaw);
        console.log('DEBUG CONNECTOR ID:', connectorId);
        const connector = await this.pluggyClient.fetchConnector(connectorId);
        const existing = await this.prisma.bankConnection.findFirst({
            where: { externalId: item.id, userId }
        });
        if (existing)
            return existing;
        return this.prisma.bankConnection.create({
            data: {
                userId,
                provider: 'pluggy',
                externalId: item.id,
                institutionName: connector.name,
                imageUrl: connector.imageUrl,
                status: item.status,
                lastSyncAt: item.lastUpdatedAt,
            }
        });
    }
    async forceUpdateItem(itemId) {
        if (!this.pluggyClient)
            throw new Error('Pluggy not configured');
        try {
            await this.pluggyClient.updateItem(itemId);
            console.log(`Triggered update for item ${itemId}`);
        }
        catch (error) {
            console.error(`Failed to force update item ${itemId}:`, error);
        }
    }
    async syncConnection(connectionId, userId) {
        const connection = await this.prisma.bankConnection.findFirst({
            where: { id: connectionId, userId },
        });
        if (!connection) {
            throw new Error('Connection not found');
        }
        if (connection.provider === 'pluggy') {
            await this.syncPluggyData(connection);
        }
    }
    async syncPluggyData(connection) {
        if (!this.pluggyClient)
            throw new Error('Pluggy not configured');
        const accounts = await this.pluggyClient.fetchAccounts(connection.externalId);
        for (const pAccount of accounts.results) {
            let account = await this.prisma.account.findFirst({
                where: { externalId: pAccount.id, bankConnectionId: connection.id }
            });
            if (!account) {
                account = await this.prisma.account.create({
                    data: {
                        userId: connection.userId,
                        bankConnectionId: connection.id,
                        externalId: pAccount.id,
                        name: pAccount.name,
                        type: pAccount.type,
                        currentBalance: pAccount.balance,
                    }
                });
            }
            else {
                await this.prisma.account.update({
                    where: { id: account.id },
                    data: { currentBalance: pAccount.balance }
                });
            }
            if (pAccount.type === 'CREDIT' && pAccount.creditData) {
                const creditCard = await this.prisma.creditCard.findFirst({
                    where: { accountId: account.id }
                });
                const limitAmount = pAccount.creditData.creditLimit || 0;
                const availableLimit = pAccount.creditData.availableCreditLimit || 0;
                const usedLimit = limitAmount - availableLimit;
                const closingDay = pAccount.creditData.balanceCloseDate ? new Date(pAccount.creditData.balanceCloseDate).getDate() : 1;
                const dueDay = pAccount.creditData.balanceDueDate ? new Date(pAccount.creditData.balanceDueDate).getDate() : 10;
                if (creditCard) {
                    await this.prisma.creditCard.update({
                        where: { id: creditCard.id },
                        data: {
                            limitAmount,
                            availableLimit,
                            usedLimit,
                            closingDay,
                            dueDay
                        }
                    });
                }
                else {
                    await this.prisma.creditCard.create({
                        data: {
                            userId: connection.userId,
                            accountId: account.id,
                            name: pAccount.name,
                            limitAmount,
                            availableLimit,
                            usedLimit,
                            closingDay,
                            dueDay
                        }
                    });
                }
            }
            const transactions = await this.pluggyClient.fetchTransactions(pAccount.id);
            for (const tx of transactions.results) {
                const exists = await this.prisma.transaction.findFirst({
                    where: { externalId: tx.id }
                });
                const status = tx.status === 'PENDING' ? 'pending' : 'completed';
                let installmentNumber = 1;
                let totalInstallments = 1;
                if (tx.paymentData) {
                    const paymentData = tx.paymentData;
                    installmentNumber = paymentData.installmentNumber || 1;
                    totalInstallments = paymentData.installmentCount || 1;
                }
                if (!exists) {
                    await this.prisma.transaction.create({
                        data: {
                            accountId: account.id,
                            description: tx.description,
                            amount: tx.amount,
                            type: tx.amount < 0 ? 'expense' : 'income',
                            date: new Date(tx.date),
                            externalId: tx.id,
                            status: status,
                            installmentNumber,
                            totalInstallments
                        }
                    });
                }
                else {
                    const dataToUpdate = {};
                    if (exists.status !== status) {
                        dataToUpdate.status = status;
                    }
                    if (totalInstallments > 1 && (exists.totalInstallments !== totalInstallments || exists.installmentNumber !== installmentNumber)) {
                        dataToUpdate.totalInstallments = totalInstallments;
                        dataToUpdate.installmentNumber = installmentNumber;
                    }
                    if (Object.keys(dataToUpdate).length > 0) {
                        await this.prisma.transaction.update({
                            where: { id: exists.id },
                            data: dataToUpdate
                        });
                    }
                }
            }
        }
        await this.prisma.bankConnection.update({
            where: { id: connection.id },
            data: { lastSyncAt: new Date() },
        });
    }
};
exports.OpenFinanceService = OpenFinanceService;
exports.OpenFinanceService = OpenFinanceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], OpenFinanceService);
//# sourceMappingURL=open-finance.service.js.map