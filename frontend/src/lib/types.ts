export type Category = {
  id: number;
  userId: number;
  name: string;
  type: 'income' | 'expense';
};

export type Transaction = {
  id: number;
  userId?: number;
  categoryId: number;
  amount: number;
  occurredAt: string;
  description: string | null;
  category?: { id: number; name: string; type: string };
};

export type SummaryResponse = {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  series: { date: string; income: number; expense: number }[];
  byCategory: {
    categoryId: number;
    name: string;
    type: string;
    total: number;
  }[];
};

export type PaginatedTransactions = {
  data: Transaction[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};
