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
exports.FinancialControlService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma.service");
let FinancialControlService = class FinancialControlService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async upsertProfile(userId, data) {
        return this.prisma.financialProfile.upsert({
            where: { userId },
            update: data,
            create: Object.assign(Object.assign({}, data), { userId }),
        });
    }
    async getProfile(userId) {
        return this.prisma.financialProfile.findUnique({ where: { userId } });
    }
    async getProjection(userId) {
        var _a, _b, _c, _d, _e;
        const profile = await this.prisma.financialProfile.findUnique({ where: { userId } });
        if (!profile)
            return { error: 'Perfil financeiro não configurado.' };
        const today = new Date();
        const currentYear = today.getFullYear();
        const currentMonth = today.getMonth() + 1;
        const accounts = await this.prisma.account.findMany({
            where: { userId, type: { notIn: ['credit', 'investment'] } }
        });
        let realCurrentBalance = accounts.reduce((acc, curr) => {
            const currentBalance = curr.type.toLocaleLowerCase() === 'credit' ? 0 : curr.currentBalance;
            return acc + Number(currentBalance);
        }, 0);
        const creditCards = await this.prisma.creditCard.findMany({ where: { userId } });
        const totalCreditDebt = creditCards.reduce((acc, card) => acc + Number(card.usedLimit || 0), 0);
        realCurrentBalance -= totalCreditDebt;
        const projection = [];
        const months = [
            'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
            'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
        ];
        const monthsData = new Array(12).fill(null);
        for (let m = 1; m < currentMonth; m++) {
            const startDate = new Date(currentYear, m - 1, 1);
            const endDate = new Date(currentYear, m, 0);
            const transactions = await this.prisma.transaction.findMany({
                where: {
                    account: { userId },
                    date: { gte: startDate, lte: endDate },
                    type: { in: ['income', 'expense'] }
                }
            });
            console.log(transactions);
            const income = transactions
                .filter(t => t.type === 'income')
                .reduce((sum, t) => sum + Number(t.amount), 0);
            const expenses = transactions
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + Number(t.amount), 0);
            console.log(expenses);
            let expectedExpenses = Number((_a = profile.fixedExpenses) !== null && _a !== void 0 ? _a : 0);
            const estimatedInvoiceTotal = await this.calculateEstimatedInvoiceTotal(userId, m, currentYear);
            expectedExpenses += estimatedInvoiceTotal;
            monthsData[m - 1] = {
                month: months[m - 1],
                monthIndex: m,
                status: 'past',
                income: income || 0,
                expenses: Math.abs(expenses || 0),
                expectedExpenses: expectedExpenses || 0,
                net: (income || 0) - Math.abs(expenses || 0),
                projectedBalance: 0
            };
        }
        for (let m = currentMonth; m <= 12; m++) {
            let income = Number((_b = profile.monthlyIncome) !== null && _b !== void 0 ? _b : 0);
            let expectedExpenses = Number((_c = profile.fixedExpenses) !== null && _c !== void 0 ? _c : 0);
            if (profile.has13thSalary && m === 12) {
                income += Number((_d = profile.monthlyIncome) !== null && _d !== void 0 ? _d : 0);
            }
            if (profile.vacationMonth === m) {
                income += Number((_e = profile.monthlyIncome) !== null && _e !== void 0 ? _e : 0) / 3;
            }
            const estimatedInvoiceTotal = await this.calculateEstimatedInvoiceTotal(userId, m, currentYear);
            expectedExpenses += estimatedInvoiceTotal;
            const expenses = expectedExpenses;
            monthsData[m - 1] = {
                month: months[m - 1],
                monthIndex: m,
                status: m === currentMonth ? 'current' : 'future',
                income: income || 0,
                expenses: expenses || 0,
                expectedExpenses: expectedExpenses || 0,
                net: (income || 0) - (expenses || 0),
                projectedBalance: 0
            };
        }
        const startOfCurrentMonth = new Date(currentYear, currentMonth - 1, 1);
        const todayEnd = new Date();
        const transactionsMonthToDate = await this.prisma.transaction.findMany({
            where: {
                account: { userId },
                date: { gte: startOfCurrentMonth, lte: todayEnd },
                type: { in: ['income', 'expense'] }
            }
        });
        const netRealizedSoFar = transactionsMonthToDate.reduce((acc, t) => {
            return t.type === 'income' ? acc + Number(t.amount) : acc - Math.abs(Number(t.amount));
        }, 0);
        const netRemaining = monthsData[currentMonth - 1].net - netRealizedSoFar;
        const currentMonthProjectedBalance = realCurrentBalance + netRemaining;
        monthsData[currentMonth - 1].projectedBalance = currentMonthProjectedBalance;
        let accumulatedBalance = currentMonthProjectedBalance;
        for (let m = currentMonth + 1; m <= 12; m++) {
            accumulatedBalance += monthsData[m - 1].net;
            monthsData[m - 1].projectedBalance = accumulatedBalance;
        }
        let backBalance = currentMonthProjectedBalance;
        for (let m = currentMonth; m >= 2; m--) {
            backBalance = backBalance - monthsData[m - 1].net;
            monthsData[m - 2].projectedBalance = backBalance;
        }
        return monthsData;
    }
    async calculateEstimatedInvoiceTotal(userId, month, year) {
        const creditCards = await this.prisma.creditCard.findMany({
            where: { userId }
        });
        let total = 0;
        for (const card of creditCards) {
            const closingDay = card.closingDay || 1;
            const cycleEndDate = new Date(year, month - 1, closingDay);
            cycleEndDate.setHours(23, 59, 59, 999);
            const cycleStartDate = new Date(year, month - 2, closingDay + 1);
            cycleStartDate.setHours(0, 0, 0, 0);
            if (card.accountId) {
                const cycleTransactions = await this.prisma.transaction.findMany({
                    where: {
                        accountId: card.accountId,
                        date: {
                            gte: cycleStartDate,
                            lte: cycleEndDate
                        },
                        type: 'expense'
                    }
                });
                const oneYearAgo = new Date(cycleStartDate);
                oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
                const pastInstallmentTransactions = await this.prisma.transaction.findMany({
                    where: {
                        accountId: card.accountId,
                        type: 'expense',
                        totalInstallments: { gt: 1 },
                        date: { gte: oneYearAgo, lt: cycleStartDate }
                    }
                });
                let installmentsTotal = 0;
                for (const tx of pastInstallmentTransactions) {
                    const txDate = new Date(tx.date);
                    const totalInst = tx.totalInstallments || 1;
                    const currentInstNumber = tx.installmentNumber || 1;
                    const txMonth = txDate.getMonth() + 1;
                    const txYear = txDate.getFullYear();
                    const diffMonths = (year - txYear) * 12 + (month - txMonth);
                    const projectedInstallmentNumber = currentInstNumber + diffMonths;
                    if (projectedInstallmentNumber <= totalInst && projectedInstallmentNumber > currentInstNumber) {
                        installmentsTotal += Math.abs(Number(tx.amount));
                    }
                }
                const cardTotal = cycleTransactions.reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);
                total += cardTotal + installmentsTotal;
            }
        }
        return total;
    }
};
exports.FinancialControlService = FinancialControlService;
exports.FinancialControlService = FinancialControlService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], FinancialControlService);
//# sourceMappingURL=financial-control.service.js.map