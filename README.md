# Personal Finance App

## Visão Geral
Aplicação de controle financeiro pessoal focada em automação e projeção futura. O objetivo é substituir planilhas manuais, oferecendo controle de fluxo de caixa, gestão de cartões de crédito com parcelamentos e previsibilidade financeira (saldo previsto vs. realizado).

## Estrutura do Projeto

### Stack Tecnológica
- **Banco de Dados:** PostgreSQL
- **Backend:** Node.js (NestJS ou Fastify) + TypeScript
- **Frontend:** React (Next.js) + TypeScript
- **Integração:** Importação OFX (MVP) / Open Finance API (Futuro)

## Funcionalidades Chave
1.  **Fluxo de Caixa:** Controle de Entradas e Saídas (Contas Correntes, Carteira).
2.  **Gestão de Cartão de Crédito:**
    *   Controle de Faturas (Abertas, Fechadas).
    *   Gestão automática de compras parceladas (lançamento futuro automático).
3.  **Projeção Financeira:**
    *   Cálculo de "Saldo Previsto" baseado em recorreências e parcelas futuras.
    *   Visão anual de saldo.
4.  **Automação:**
    *   Conciliação bancária (importação de dados).
    *   Geração automática de despesas fixas recorrentes.

## Modelagem de Dados (Schema)

### 1. Users (Usuários)
- Gerenciamento de acesso e segurança.

### 2. Accounts (Contas)
- Representa as fontes de saldo (Conta Corrente, Investimentos, Dinheiro Físico).
- Atributos: `current_balance`, `type`.

### 3. Credit Cards (Cartões de Crédito)
- Entidade separada de contas, com regras de vencimento e fechamento.
- Atributos: `closing_day`, `due_day`, `limit`.

### 4. Categories (Categorias)
- Classificação de receitas e despesas.
- Atributos: `color`, `type` (income/expense).

### 5. Invoices (Faturas)
- Agrupador mensal de gastos do cartão.
- Atributos: `month`, `year`, `status` (open, closed, paid).

### 6. Transactions (Transações Bancárias)
- Movimentações de débito/crédito direto nas contas.
- Atributos: `status` (pending/completed) para projeção.

### 7. Card Transactions (Transações de Cartão)
- Compras no crédito vinculadas a uma fatura específica.
- Suporte a parcelamento (cada parcela é um registro vinculado a uma fatura futura).

## Próximos Passos
1. [x] Definição da Estrutura
2. [ ] Configuração do Ambiente (Docker/Postgres)
3. [ ] Inicialização do Backend
4. [ ] Inicialização do Frontend
