import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { BankConnection, Account, Transaction } from '@prisma/client';
import { PluggyClient } from 'pluggy-sdk';

@Injectable()
export class OpenFinanceService {
  private pluggyClient: PluggyClient;

  constructor(private prisma: PrismaService) {
    if (process.env.PLUGGY_CLIENT_ID && process.env.PLUGGY_CLIENT_SECRET) {
      this.pluggyClient = new PluggyClient({
        clientId: process.env.PLUGGY_CLIENT_ID.trim(),
        clientSecret: process.env.PLUGGY_CLIENT_SECRET.trim(),
      });
      console.log('PluggyClient initialized with Client ID:', process.env.PLUGGY_CLIENT_ID.trim().substring(0, 5) + '...');
    }
  }

  async listConnections(userId: number): Promise<BankConnection[]> {
    return this.prisma.bankConnection.findMany({
      where: { userId },
    });
  }

  // Generate Connect Token for Frontend Widget
  async getConnectToken(userId?: number, itemId?: string): Promise<string> {
    if (!this.pluggyClient) {
      // Return dummy token if Pluggy not configured to avoid crash, or throw error
      throw new Error('Pluggy credentials not configured');
    }
    // Bind token to our userId
    const options = userId ? { clientUserId: userId.toString() } : undefined;
    const data = await this.pluggyClient.createConnectToken(itemId, options);
    return data.accessToken;
  }

  // Import existing connections from Pluggy that are not in our DB
  async importExistingConnections(userId: number): Promise<void> {
    if (!this.pluggyClient) return;

    // Verify auth first
    try {
      await this.pluggyClient.fetchConnectors({ name: 'Nubank' }); // Simple fetch to test auth
      console.log('Pluggy auth verified successfully.');
    } catch (e) {
      console.error('Pluggy auth failed during verification:', e);
      return;
    }

    // Fetch all items (connections) from Pluggy
    // Strategy: We try to fetch all items. If it fails with 401 (Unauthorized),
    // it likely means the Client ID doesn't have "List All Items" permission.
    // In that case, we skip the import of orphans and rely on the Widget for future connections.

    let items;
    try {
      // Fetch without filter to get everything
      // Note: fetchItems is missing in the current SDK typings but the endpoint exists.
      // We use a cast to any to access the protected createGetRequest method.
      items = await (this.pluggyClient as any).createGetRequest('items', undefined);
    } catch (e: any) {
      if ((e.response && e.response.statusCode === 401) || e.code === 401) {
        console.warn('Warning: Cannot list all Pluggy items (401 Unauthorized). Syncing local connections only.');
        const localConnections = await this.prisma.bankConnection.findMany({ where: { userId } });
        for (const conn of localConnections) {
          try {
            await this.syncPluggyData(conn);
            console.log(`Synced connection ${conn.institutionName}`);
          } catch (err) {
            console.error(`Failed to sync connection ${conn.id}`, err);
          }
        }
        return;
      }
      console.log('Error fetching all items', e.message || e);
      return;
    }

    if (!items || !items.results) return;

    for (const item of items.results) {
      // Check if we already have this item
      let connection = await this.prisma.bankConnection.findFirst({
        where: { externalId: item.id }
      });

      if (!connection) {
        // It exists in Pluggy but not in our DB -> Import it!
        try {
          const connectorIdRaw = (item as any).connectorId || (item as any).connector?.id || (item as any).connector;
          const connectorId = Number(connectorIdRaw);
          const connector = await this.pluggyClient.fetchConnector(connectorId);

          connection = await this.prisma.bankConnection.create({
            data: {
              userId, // Assign to current user
              provider: 'pluggy',
              externalId: item.id,
              institutionName: connector.name,
              imageUrl: connector.imageUrl,
              status: item.status,
              lastSyncAt: item.lastUpdatedAt,
            }
          });
        } catch (err) {
          console.error(`Failed to import item ${item.id}`, err);
          continue; // Skip sync if creation failed
        }
      }

      // Always sync data to ensure we have the latest fields (like credit limits)
      if (connection) {
        try {
          await this.syncPluggyData(connection);
        } catch (err) {
          console.error(`Failed to sync item ${item.id}`, err);
        }
      }
    }
  }

  // Create Connection from Pluggy Item ID
  async createPluggyConnection(userId: number, itemId: string): Promise<BankConnection> {
    if (!this.pluggyClient) throw new Error('Pluggy not configured');

    const item = await this.pluggyClient.fetchItem(itemId);

    // DEBUG LOGGING START
    console.log('DEBUG PLUGGY ITEM:', JSON.stringify(item, null, 2));
    const connectorIdRaw = (item as any).connectorId || (item as any).connector?.id || (item as any).connector;
    const connectorId = Number(connectorIdRaw);
    console.log('DEBUG CONNECTOR ID:', connectorId);
    // DEBUG LOGGING END

    const connector = await this.pluggyClient.fetchConnector(connectorId);

    // Check if connection already exists
    const existing = await this.prisma.bankConnection.findFirst({
      where: { externalId: item.id, userId }
    });
    if (existing) return existing;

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

  // Force update item in Pluggy (trigger sync)
  async forceUpdateItem(itemId: string): Promise<void> {
    if (!this.pluggyClient) throw new Error('Pluggy not configured');
    try {
      await this.pluggyClient.updateItem(itemId);
      console.log(`Triggered update for item ${itemId}`);
    } catch (error) {
      console.error(`Failed to force update item ${itemId}:`, error);
      // Don't throw, just log. Some items might not support update or be in cooldown.
    }
  }

  async syncConnection(connectionId: number, userId: number): Promise<void> {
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

  private async syncPluggyData(connection: BankConnection) {
    if (!this.pluggyClient) throw new Error('Pluggy not configured');

    // 1. Sync Accounts
    const accounts = await this.pluggyClient.fetchAccounts(connection.externalId);
    for (const pAccount of accounts.results) {
      // Upsert account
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
      } else {
        // update balance
        await this.prisma.account.update({
          where: { id: account.id },
          data: { currentBalance: pAccount.balance }
        });
      }

      // Upsert Credit Card info if type is CREDIT
      if (pAccount.type === 'CREDIT' && pAccount.creditData) {
        // Find existing credit card by accountId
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
        } else {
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

      // 2. Sync Transactions
      // Note: Pluggy fetches transactions by Account ID.
      // We fetch all available transactions (default limit is usually 100 or 500, check docs).
      // We can use from/to date filters to be more specific if needed.
      // To get future installments, we might need a wider range if Pluggy returns them.
      // But typically, Pluggy returns posted transactions. Future installments might be in a separate endpoint or just metadata.
      // However, for simplicity, let's just fetch recent transactions.
      const transactions = await this.pluggyClient.fetchTransactions(pAccount.id);

      for (const tx of transactions.results) {
        const exists = await this.prisma.transaction.findFirst({
          where: { externalId: tx.id }
        });

        // Map Pluggy status to our status
        // Pluggy: PENDING, POSTED
        const status = tx.status === 'PENDING' ? 'pending' : 'completed';

        // Extract installments info if available
        // Pluggy paymentData: { installmentCount, installmentNumber, ... }
        let installmentNumber = 1;
        let totalInstallments = 1;
        if (tx.paymentData) {
          // Cast to any because the types might be missing in the SDK version installed
          const paymentData = tx.paymentData as any;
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
        } else {
          // Update status if changed
          const dataToUpdate: any = {};
          if (exists.status !== status) {
            dataToUpdate.status = status;
          }

          // Update installments if missing or different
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

    // Update last sync
    await this.prisma.bankConnection.update({
      where: { id: connection.id },
      data: { lastSyncAt: new Date() },
    });
  }
}
