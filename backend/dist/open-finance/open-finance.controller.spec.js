"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const open_finance_controller_1 = require("./open-finance.controller");
describe('OpenFinanceController', () => {
    let controller;
    beforeEach(async () => {
        const module = await testing_1.Test.createTestingModule({
            controllers: [open_finance_controller_1.OpenFinanceController],
        }).compile();
        controller = module.get(open_finance_controller_1.OpenFinanceController);
    });
    it('should be defined', () => {
        expect(controller).toBeDefined();
    });
});
//# sourceMappingURL=open-finance.controller.spec.js.map