"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenFinanceModule = void 0;
const common_1 = require("@nestjs/common");
const open_finance_service_1 = require("./open-finance.service");
const open_finance_controller_1 = require("./open-finance.controller");
const prisma_service_1 = require("../prisma.service");
let OpenFinanceModule = class OpenFinanceModule {
};
exports.OpenFinanceModule = OpenFinanceModule;
exports.OpenFinanceModule = OpenFinanceModule = __decorate([
    (0, common_1.Module)({
        providers: [open_finance_service_1.OpenFinanceService, prisma_service_1.PrismaService],
        controllers: [open_finance_controller_1.OpenFinanceController],
        exports: [open_finance_service_1.OpenFinanceService],
    })
], OpenFinanceModule);
//# sourceMappingURL=open-finance.module.js.map