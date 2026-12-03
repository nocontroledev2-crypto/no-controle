import type {
  FinancialPaymentMethod,
  FinancialRecord,
} from "./financialRecord";

export type ExpenseFinancialInput = {
  id: string;
  valor: number;
  categoria: string;
  subcategoria?: string;
  paymentMethod?:
    FinancialPaymentMethod;
  clientRequestId?: string | null;
  data: string;
  createdAt: string;
};

export function expenseToFinancialRecord(
  expense: ExpenseFinancialInput
): FinancialRecord {
  return {
    id: expense.id,
    amount: expense.valor,
    category: expense.categoria,
    subcategory:
      expense.subcategoria,
    paymentMethod:
      expense.paymentMethod ?? null,
    financialDate:
      expense.data,
    createdAt:
      expense.createdAt,
    clientRequestId:
      expense.clientRequestId ?? null,
  };
}

export function expensesToFinancialRecords(
  expenses: ExpenseFinancialInput[]
): FinancialRecord[] {
  return expenses.map(
    expenseToFinancialRecord
  );
}
