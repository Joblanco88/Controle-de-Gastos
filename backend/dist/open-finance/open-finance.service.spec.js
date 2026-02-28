"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const open_finance_service_1 = require("./open-finance.service");
describe('OpenFinanceService', () => {
    let service;
    beforeEach(async () => {
        const module = await testing_1.Test.createTestingModule({
            providers: [open_finance_service_1.OpenFinanceService],
        }).compile();
        service = module.get(open_finance_service_1.OpenFinanceService);
    });
    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
//# sourceMappingURL=open-finance.service.spec.js.map