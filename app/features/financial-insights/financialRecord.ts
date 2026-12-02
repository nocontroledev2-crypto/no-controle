export type FinancialPaymentMethod =
  | "pix"
  | "debit"
  | "credit"
  | "cash"
  | "boleto"
  | "transfer"
  | "other"
  | null;

export type FinancialRecord = {
  id: string;
  amount: number;
  category: string;
  subcategory?: string;
  paymentMethod?:
    FinancialPaymentMethod;
  financialDate: string;
  createdAt?: string | null;
  clientRequestId?: string | null;
};
