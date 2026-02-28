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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenFinanceController = void 0;
const common_1 = require("@nestjs/common");
const open_finance_service_1 = require("./open-finance.service");
const auth_guard_1 = require("../auth/auth.guard");
let OpenFinanceController = class OpenFinanceController {
    constructor(openFinanceService) {
        this.openFinanceService = openFinanceService;
    }
    async listConnections(req) {
        return this.openFinanceService.listConnections(req.user.sub);
    }
    async getConnectToken(req) {
        try {
            const token = await this.openFinanceService.getConnectToken(req.user.sub);
            return { accessToken: token };
        }
        catch (e) {
            return { error: 'Pluggy not configured' };
        }
    }
    async syncExisting(req) {
        await this.openFinanceService.importExistingConnections(req.user.sub);
        return { status: 'synced' };
    }
    async refreshItems(req) {
        const connections = await this.openFinanceService.listConnections(req.user.sub);
        for (const conn of connections) {
            if (conn.provider === 'pluggy' && conn.externalId) {
                await this.openFinanceService.forceUpdateItem(conn.externalId);
            }
        }
        return { status: 'update_triggered' };
    }
    async connectPluggy(req, body) {
        const connection = await this.openFinanceService.createPluggyConnection(req.user.sub, body.itemId);
        await this.openFinanceService.syncConnection(connection.id, req.user.sub);
        return connection;
    }
    async sync(req, id) {
        await this.openFinanceService.syncConnection(+id, req.user.sub);
        return { status: 'synced' };
    }
};
exports.OpenFinanceController = OpenFinanceController;
__decorate([
    (0, common_1.Get)('connections'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OpenFinanceController.prototype, "listConnections", null);
__decorate([
    (0, common_1.Get)('connect-token'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OpenFinanceController.prototype, "getConnectToken", null);
__decorate([
    (0, common_1.Post)('sync-existing'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OpenFinanceController.prototype, "syncExisting", null);
__decorate([
    (0, common_1.Post)('refresh-items'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OpenFinanceController.prototype, "refreshItems", null);
__decorate([
    (0, common_1.Post)('connect-pluggy'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], OpenFinanceController.prototype, "connectPluggy", null);
__decorate([
    (0, common_1.Post)('sync/:id'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], OpenFinanceController.prototype, "sync", null);
exports.OpenFinanceController = OpenFinanceController = __decorate([
    (0, common_1.Controller)('open-finance'),
    (0, common_1.UseGuards)(auth_guard_1.AuthGuard),
    __metadata("design:paramtypes", [open_finance_service_1.OpenFinanceService])
], OpenFinanceController);
//# sourceMappingURL=open-finance.controller.js.map