import type { AxiosInstance } from 'axios';
import type { PaginatedTransactions, Transaction } from './types';

function escapeCsvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** CSV no formato aceito por POST /transactions/import (date,amount,type,category,description). */
export function transactionsToImportCsv(rows: Transaction[]): string {
  const header = 'date,amount,type,category,description';
  const lines = rows.map((tx) => {
    const date = String(tx.occurredAt).slice(0, 10);
    const amount = Number(tx.amount).toFixed(2);
    const type = tx.category?.type ?? '';
    const category = tx.category?.name ?? '';
    const description = (tx.description ?? '').replace(/\r\n/g, '\n');
    return [
      escapeCsvCell(date),
      escapeCsvCell(amount),
      escapeCsvCell(type),
      escapeCsvCell(category),
      escapeCsvCell(description),
    ].join(',');
  });
  return [header, ...lines].join('\r\n');
}

export function downloadTextFile(
  filename: string,
  body: string,
  mime: string,
  options: { utf8Bom?: boolean } = {},
): void {
  const prefix = options.utf8Bom ? '\uFEFF' : '';
  const blob = new Blob([prefix, body], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.click();
  URL.revokeObjectURL(url);
}

export async function fetchAllTransactionsFiltered(
  api: AxiosInstance,
  filters: { from: string; to: string; categoryId: string },
): Promise<Transaction[]> {
  const limit = 100;
  const paramsBase = {
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    limit,
  };

  const { data: first } = await api.get<PaginatedTransactions>('/transactions', {
    params: { ...paramsBase, page: 1 },
  });

  const out: Transaction[] = [...first.data];
  for (let p = 2; p <= first.meta.totalPages; p++) {
    const { data } = await api.get<PaginatedTransactions>('/transactions', {
      params: { ...paramsBase, page: p },
    });
    out.push(...data.data);
  }
  return out;
}
