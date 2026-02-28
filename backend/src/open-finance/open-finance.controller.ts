import { Controller, Post, Body, Get, UseGuards, Request, Param } from '@nestjs/common';
import { OpenFinanceService } from './open-finance.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('open-finance')
@UseGuards(AuthGuard)
export class OpenFinanceController {
  constructor(private readonly openFinanceService: OpenFinanceService) { }

  @Get('connections')
  async listConnections(@Request() req) {
    return this.openFinanceService.listConnections(req.user.sub);
  }

  @Get('connect-token')
  async getConnectToken(@Request() req) {
    try {
      // Pass userId to bind token to specific user in Pluggy
      const token = await this.openFinanceService.getConnectToken(req.user.sub);
      return { accessToken: token };
    } catch (e) {
      return { error: 'Pluggy not configured' };
    }
  }

  // Sync/Import existing connections from Pluggy
  @Post('sync-existing')
  async syncExisting(@Request() req) {
    await this.openFinanceService.importExistingConnections(req.user.sub);
    return { status: 'synced' };
  }

  // Force update all items in Pluggy
  @Post('refresh-items')
  async refreshItems(@Request() req) {
    const connections = await this.openFinanceService.listConnections(req.user.sub);
    for (const conn of connections) {
        if (conn.provider === 'pluggy' && conn.externalId) {
            await this.openFinanceService.forceUpdateItem(conn.externalId);
        }
    }
    // After triggering update, we should ideally wait or rely on webhooks.
    // But for now, we can try to sync local data immediately (might not be updated yet)
    // or just return success and let the user click sync again later.
    // Better: Wait a few seconds? No, that blocks.
    // Let's just return success. The user might need to wait a bit for Pluggy to fetch new data.
    return { status: 'update_triggered' };
  }


  // Real Pluggy Connection Callback
  @Post('connect-pluggy')
  async connectPluggy(@Request() req, @Body() body: { itemId: string }) {
    const connection = await this.openFinanceService.createPluggyConnection(req.user.sub, body.itemId);
    // Auto sync after connect
    await this.openFinanceService.syncConnection(connection.id, req.user.sub);
    return connection;
  }

  @Post('sync/:id')
  async sync(@Request() req, @Param('id') id: string) {
    await this.openFinanceService.syncConnection(+id, req.user.sub);
    return { status: 'synced' };
  }
}
