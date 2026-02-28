import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateFinancialProfileDto } from './financial-control.dto';

@Injectable()
export class FinancialControlService {
  constructor(private prisma: PrismaService) { }

  async upsertProfile(userId: number, data: CreateFinancialProfileDto) {
    return this.prisma.financialProfile.upsert({
      where: { userId },
      update: data,
      create: { ...data, userId },
    });
  }

  async getProfile(userId: number) {
    return this.prisma.financialProfile.findUnique({ where: { userId } });
  }

  async getProjection(userId: number) {
    const profile = await this.prisma.financialProfile.findUnique({ where: { userId } });
    if (!profile) return { error: 'Perfil financeiro não configurado.' };

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1; // 1-12

    // Saldo atual real (Hoje)
    const accounts = await this.prisma.account.findMany({
      where: { userId, type: { notIn: ['credit', 'investment'] } }
    });
    let realCurrentBalance = accounts.reduce((acc, curr) => {
      const currentBalance = curr.type.toLocaleLowerCase() === 'credit' ? 0 : curr.currentBalance;
      return acc + Number(currentBalance);
    }, 0);

    // Subtrair faturas em aberto (limite utilizado) dos cartões de crédito
    const creditCards = await this.prisma.creditCard.findMany({ where: { userId } });
    const totalCreditDebt = creditCards.reduce((acc, card) => acc + Number(card.usedLimit || 0), 0);
    realCurrentBalance -= totalCreditDebt;

    const projection = [];
    const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];

    // Array temporário para armazenar dados de cada mês
    const monthsData = new Array(12).fill(null);

    // 1. Calcular Meses Passados (1 até currentMonth - 1) usando Transações Reais
    for (let m = 1; m < currentMonth; m++) {
      // Buscar transações do mês (Realizado)
      const startDate = new Date(currentYear, m - 1, 1);
      const endDate = new Date(currentYear, m, 0); // Último dia do mês

      const transactions = await this.prisma.transaction.findMany({
        where: {
          account: { userId },
          date: { gte: startDate, lte: endDate },
          type: { in: ['income', 'expense'] } // Ignora transferências internas se houver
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

      // Calcular Saída Prevista (Fixas + Faturas Calculadas)
      let expectedExpenses = Number(profile.fixedExpenses ?? 0);

      // Calcular total de faturas estimadas para o mês
      const estimatedInvoiceTotal = await this.calculateEstimatedInvoiceTotal(userId, m, currentYear);
      expectedExpenses += estimatedInvoiceTotal;

      monthsData[m - 1] = {
        month: months[m - 1],
        monthIndex: m,
        status: 'past',
        income: income || 0,
        expenses: Math.abs(expenses || 0), // Garante valor positivo
        expectedExpenses: expectedExpenses || 0,
        net: (income || 0) - Math.abs(expenses || 0),
        projectedBalance: 0 // Será calculado depois
      };
    }

    // 2. Calcular Mês Atual e Futuros (currentMonth até 12)
    for (let m = currentMonth; m <= 12; m++) {
      let income = Number(profile.monthlyIncome ?? 0);
      let expectedExpenses = Number(profile.fixedExpenses ?? 0);

      // 13º Salário
      if (profile.has13thSalary && m === 12) {
        income += Number(profile.monthlyIncome ?? 0);
      }

      // Férias
      if (profile.vacationMonth === m) {
        income += Number(profile.monthlyIncome ?? 0) / 3;
      }

      // Calcular total de faturas estimadas para o mês
      const estimatedInvoiceTotal = await this.calculateEstimatedInvoiceTotal(userId, m, currentYear);
      expectedExpenses += estimatedInvoiceTotal;

      // Para meses futuros, a despesa considerada no saldo é a prevista
      const expenses = expectedExpenses;

      monthsData[m - 1] = {
        month: months[m - 1],
        monthIndex: m,
        status: m === currentMonth ? 'current' : 'future',
        income: income || 0,
        expenses: expenses || 0, // Usado para cálculo de saldo
        expectedExpenses: expectedExpenses || 0, // Coluna informativa
        net: (income || 0) - (expenses || 0),
        projectedBalance: 0 // Será calculado depois
      };
    }

    // 3. Calcular Saldo Acumulado (Projected Balance)
    // Ponto de partida: Saldo Atual Real (realCurrentBalance)
    // O Saldo Real Hoje reflete o estado no dia atual (ex: 15/02).
    // O Saldo Projetado do mês atual (Fev) deve ser: SaldoRealHoje + ReceitasPrevistasRestantes - DespesasPrevistasRestantes.
    // Como não temos granularidade diária fácil das previsões fixas, vamos simplificar:
    // Mês Atual Acumulado = SaldoRealHoje (assumindo que o usuário quer ver onde ele está HOJE)
    // OU Mês Atual Acumulado = SaldoRealHoje + (Net Previsto * proporção de dias)? Não.

    // Melhor abordagem para UX de fluxo de caixa:
    // "Acumulado" na linha de Fevereiro deve mostrar quanto sobrará no FINAL de Fevereiro.
    // Saldo Final Fev = Saldo Hoje + (Receitas que AINDA vão entrar) - (Despesas que AINDA vão sair).
    // Para simplificar: Saldo Final Fev = Saldo Hoje + (Net Previsto Total - Net Realizado até hoje).

    // Vamos calcular o Net Realizado deste mês até agora.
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

    // O Net Total Previsto para o mês atual é monthsData[currentMonth - 1].net (que usa expectedExpenses).
    // O que falta acontecer = Net Previsto Total - Net Realizado.
    const netRemaining = monthsData[currentMonth - 1].net - netRealizedSoFar;

    // Saldo Final Projetado do Mês Atual
    const currentMonthProjectedBalance = realCurrentBalance + netRemaining;

    // Agora distribuímos para frente e para trás

    // Mês Atual
    monthsData[currentMonth - 1].projectedBalance = currentMonthProjectedBalance;

    // Futuro (Mês Atual + 1 em diante): Acumulado Anterior + Net Previsto do mês
    let accumulatedBalance = currentMonthProjectedBalance;
    for (let m = currentMonth + 1; m <= 12; m++) {
      accumulatedBalance += monthsData[m - 1].net;
      monthsData[m - 1].projectedBalance = accumulatedBalance;
    }

    // Passado (Mês Atual - 1 para trás): Acumulado Posterior - Net Posterior
    // Ex: Saldo Final Jan = Saldo Final Fev - Net Fev
    let backBalance = currentMonthProjectedBalance;
    for (let m = currentMonth; m >= 2; m--) { // Começa do mês atual e calcula o anterior
      // Saldo Final do Mês Anterior (m-1) = Saldo Final do Mês (m) - Net do Mês (m)
      // Ops, lógica inversa: Saldo Final Jan + Net Fev = Saldo Final Fev
      // Logo: Saldo Final Jan = Saldo Final Fev - Net Fev

      // Aqui monthsData[m-1] é o mês atual do loop. Queremos o mês anterior.
      // O mês anterior é m-2 (índice).

      // backBalance começa como Saldo Final Fev.
      // Queremos Saldo Final Jan.
      // Saldo Final Jan = backBalance - monthsData[currentMonth-1].net?
      // Sim, se considerarmos que o Net de Fev foi somado ao de Jan.

      backBalance = backBalance - monthsData[m - 1].net;
      monthsData[m - 2].projectedBalance = backBalance;
    }

    return monthsData;
  }

  // Helper para calcular o total da fatura estimado com base nas transações do cartão
  private async calculateEstimatedInvoiceTotal(userId: number, month: number, year: number): Promise<number> {
    const creditCards = await this.prisma.creditCard.findMany({
      where: { userId }
    });

    let total = 0;

    for (const card of creditCards) {
      // Definir período da fatura
      // Exemplo: Mês 2 (Fev), Vencimento 10, Fechamento 1.
      // Fatura de Fev: Compras de 02/Jan a 01/Fev.

      const closingDay = card.closingDay || 1;

      // Data de fechamento deste mês (Fim do ciclo)
      const cycleEndDate = new Date(year, month - 1, closingDay);
      // Ajuste para pegar o dia inteiro (23:59:59)
      cycleEndDate.setHours(23, 59, 59, 999);

      // Data de fechamento do mês anterior (Início do ciclo + 1 dia)
      // Mes anterior no JS: month - 2
      const cycleStartDate = new Date(year, month - 2, closingDay + 1);
      cycleStartDate.setHours(0, 0, 0, 0);

      // Buscar transações da conta vinculada ao cartão nesse período
      if (card.accountId) {
        // 1. Transações simples (à vista) ou parcelas que caem neste mês (se o Pluggy gerasse futuro)
        // Como o Pluggy não gera futuro, pegamos o que tem data dentro do ciclo.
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

        // 2. Transações parceladas PASSADAS que ainda têm parcelas a vencer neste ciclo.
        // Ex: Compra em Jan (Mês 1) em 10x. Estamos calculando Fatura de Abril (Mês 4).
        // A parcela 1 caiu em Jan. A parcela 4 deve cair em Abril.
        // Precisamos encontrar transações onde:
        // - totalInstallments > 1
        // - date < cycleStartDate (compra feita antes do ciclo atual)
        // - (date + (totalInstallments - 1) meses) >= cycleEndDate (a última parcela vence depois ou durante este ciclo)

        // Vamos buscar TODAS as parceladas antigas e filtrar em memória (mais seguro com datas).
        // Otimização: buscar apenas as que created_at ou date é > (cycleEndDate - totalInstallments months).
        // Simplificando: buscar parceladas do último ano.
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
          const currentInstNumber = tx.installmentNumber || 1; // A que veio do Pluggy (ex: 1/10)

          // Se a transação original era a parcela 1/10 feita em Jan.
          // Em Fev, seria a parcela 2. Em Mar, 3...
          // Precisamos ver se "este mês de cálculo" corresponde a uma parcela válida (entre currentInstNumber e totalInst).

          // Diferença em meses entre a data da compra e o ciclo atual
          // cycleStartDate é o início da fatura. txDate é a data da compra.
          // Ex: Compra 15/Jan. Ciclo Fev (20/Jan a 19/Fev).
          // Se txDate está no ciclo de Jan, e estamos no ciclo de Fev, diff = 1 mês.

          // Vamos usar a diferença de meses entre a data da transação e o mês alvo.
          // month/year do parâmetro é o mês da fatura.
          // Data da transação: txDate.

          const txMonth = txDate.getMonth() + 1; // 1-12
          const txYear = txDate.getFullYear();

          // Diferença em meses absolutos
          const diffMonths = (year - txYear) * 12 + (month - txMonth);

          // Se a compra foi no mês X, a parcela 1 é no mês X (ou X+1 dependendo do fechamento).
          // Assumindo que a data da transação JÁ considera o fechamento (Pluggy reporta data da compra).
          // Se comprei dia 15/Jan e fechou dia 20/Jan -> Entra na fatura de Fev? Depende do dueDay.
          // Simplificação: Se data da compra está no ciclo da fatura X, é parcela 1.
          // Se data da compra está no ciclo da fatura X-1, é parcela 2?

          // Vamos checar se a tx original caiu num ciclo anterior.
          // Se txDate < cycleStartDate, é passada.

          // Quantos ciclos de fatura se passaram?
          // Aproximação: diffMonths.
          // Se diffMonths = 1 (Fev vs Jan), então estamos na parcela (currentInstNumber + 1).
          // Se (currentInstNumber + diffMonths) <= totalInst, então TEMOS que cobrar essa parcela.

          const projectedInstallmentNumber = currentInstNumber + diffMonths;

          if (projectedInstallmentNumber <= totalInst && projectedInstallmentNumber > currentInstNumber) {
            // Esta parcela cai neste mês!
            installmentsTotal += Math.abs(Number(tx.amount));
            // Nota: tx.amount é o valor da PARCELA ou TOTAL?
            // No Pluggy v1/v2, geralmente 'amount' na transação é o valor daquela parcela debitada.
            // Se comprei 1000 em 10x, vem -100.
            // Então somamos 100.
          }
        }

        const cardTotal = cycleTransactions.reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);
        total += cardTotal + installmentsTotal;
      }
    }

    return total;
  }
}
