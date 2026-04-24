import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import {
  downloadTextFile,
  fetchAllTransactionsFiltered,
  transactionsToImportCsv,
} from '../lib/exportTransactions';
import { moneyBRL, parseApiError } from '../lib/format';
import { importCsvExampleText } from '../lib/importCsvExample';
import type {
  CategoryOption,
  PaginatedTransactions,
  Transaction,
} from '../lib/types';

type FormState = {
  categoryId: string;
  amount: string;
  occurredAt: string;
  description: string;
};

const emptyForm: FormState = {
  categoryId: '',
  amount: '',
  occurredAt: new Date().toISOString().slice(0, 10),
  description: '',
};

export function TransactionsPage() {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  const from = searchParams.get('from') ?? '';
  const to = searchParams.get('to') ?? '';
  const categoryId = searchParams.get('categoryId') ?? '';
  const page = Number(searchParams.get('page') ?? '1') || 1;

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.set('page', '1');
    setSearchParams(next);
  };

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'options'],
    queryFn: async () => {
      const { data } = await api.get<CategoryOption[]>('/categories/options');
      return data;
    },
  });

  const listQuery = useQuery({
    queryKey: ['transactions', { from, to, categoryId, page }],
    queryFn: async () => {
      const { data } = await api.get<PaginatedTransactions>('/transactions', {
        params: {
          ...(from ? { from } : {}),
          ...(to ? { to } : {}),
          ...(categoryId ? { categoryId } : {}),
          page,
          limit: 20,
        },
      });
      return data;
    },
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editing, setEditing] = useState<Transaction | null>(null);

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/transactions', {
        categoryId: Number(form.categoryId),
        amount: Number(form.amount),
        occurredAt: form.occurredAt,
        description: form.description || undefined,
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['transactions'] });
      await qc.invalidateQueries({ queryKey: ['summary'] });
      setCreateOpen(false);
      setForm(emptyForm);
      setToast({ type: 'ok', text: 'Transação criada.' });
    },
    onError: (e: unknown) => {
      setToast({ type: 'err', text: parseApiError(e) });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      await api.patch(`/transactions/${editing.id}`, {
        categoryId: Number(form.categoryId),
        amount: Number(form.amount),
        occurredAt: form.occurredAt,
        description: form.description || undefined,
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['transactions'] });
      await qc.invalidateQueries({ queryKey: ['summary'] });
      setEditing(null);
      setForm(emptyForm);
      setToast({ type: 'ok', text: 'Transação atualizada.' });
    },
    onError: (e: unknown) => {
      setToast({ type: 'err', text: parseApiError(e) });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/transactions/${id}`);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['transactions'] });
      await qc.invalidateQueries({ queryKey: ['summary'] });
      setToast({ type: 'ok', text: 'Transação excluída.' });
    },
    onError: (e: unknown) => {
      setToast({ type: 'err', text: parseApiError(e) });
    },
  });

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post<{
        imported: number;
        errors: string[];
      }>('/transactions/import', fd);
      return data;
    },
    onSuccess: async (data) => {
      await qc.invalidateQueries({ queryKey: ['transactions'] });
      await qc.invalidateQueries({ queryKey: ['categories'] });
      await qc.invalidateQueries({ queryKey: ['summary'] });
      const msg =
        data.errors.length > 0
          ? `Importadas ${data.imported}. Algumas linhas falharam.`
          : `Importadas ${data.imported} linhas.`;
      setToast({ type: data.errors.length ? 'err' : 'ok', text: msg });
    },
    onError: (e: unknown) => {
      setToast({ type: 'err', text: parseApiError(e) });
    },
  });

  const exportCsvMutation = useMutation({
    mutationFn: async () => {
      const rows = await fetchAllTransactionsFiltered(api, {
        from,
        to,
        categoryId,
      });
      const csv = transactionsToImportCsv(rows);
      const stamp = new Date().toISOString().slice(0, 10);
      downloadTextFile(`transacoes-${stamp}.csv`, csv, 'text/csv', {
        utf8Bom: true,
      });
      return rows.length;
    },
    onSuccess: (count) => {
      setToast({ type: 'ok', text: `Exportadas ${count} transação(ões) em CSV.` });
    },
    onError: (e: unknown) => {
      setToast({ type: 'err', text: parseApiError(e) });
    },
  });

  const exportJsonMutation = useMutation({
    mutationFn: async () => {
      const rows = await fetchAllTransactionsFiltered(api, {
        from,
        to,
        categoryId,
      });
      const stamp = new Date().toISOString().slice(0, 10);
      downloadTextFile(
        `transacoes-${stamp}.json`,
        JSON.stringify(rows, null, 2),
        'application/json',
      );
      return rows.length;
    },
    onSuccess: (count) => {
      setToast({ type: 'ok', text: `Exportadas ${count} transação(ões) em JSON.` });
    },
    onError: (e: unknown) => {
      setToast({ type: 'err', text: parseApiError(e) });
    },
  });

  const exportBusy =
    exportCsvMutation.isPending || exportJsonMutation.isPending;

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [toast]);

  function openEdit(tx: Transaction) {
    setEditing(tx);
    setForm({
      categoryId: String(tx.categoryId),
      amount: String(tx.amount),
      occurredAt: String(tx.occurredAt).slice(0, 10),
      description: tx.description ?? '',
    });
  }

  function onSubmitCreate(e: FormEvent) {
    e.preventDefault();
    createMutation.mutate();
  }

  function onSubmitEdit(e: FormEvent) {
    e.preventDefault();
    updateMutation.mutate();
  }

  const fileRef = useRef<HTMLInputElement>(null);

  const meta = listQuery.data?.meta;
  const rows = listQuery.data?.data ?? [];

  const categoryOptions = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ marginBottom: '0.25rem' }}>Transações</h1>
          <p className="muted">
            CRUD completo, filtros na URL, importação e exportação (CSV / JSON).
          </p>
        </div>
        <div className="tx-actions" style={{ alignSelf: 'flex-start' }}>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => setCreateOpen(true)}
          >
            Nova transação
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => fileRef.current?.click()}
            disabled={importMutation.isPending || exportBusy}
          >
            Importar CSV
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => exportCsvMutation.mutate()}
            disabled={exportBusy}
          >
            Exportar CSV
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => exportJsonMutation.mutate()}
            disabled={exportBusy}
          >
            Exportar JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) importMutation.mutate(file);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <details className="card" style={{ marginBottom: '1rem' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
          Exemplo de CSV para importação
        </summary>
        <p className="muted" style={{ marginTop: '0.75rem', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
          Cabeçalhos: <code>date</code>, <code>amount</code>, <code>type</code>, <code>category</code>,{' '}
          <code>description</code>. Também aceita aliases em português (DATA, VALOR, TIPO, CATEGORIA,
          DESCRICAO). Tipo: <code>income</code>/<code>expense</code> ou <code>receita</code>/
          <code>despesa</code>. Valor positivo com <code>.</code> ou <code>,</code> decimal.
        </p>
        <div className="tx-actions" style={{ marginBottom: '0.5rem' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              downloadTextFile('example-import.csv', importCsvExampleText, 'text/csv', {
                utf8Bom: true,
              })
            }
          >
            Baixar exemplo (example-import.csv)
          </button>
        </div>
        <pre
          style={{
            margin: 0,
            padding: '0.75rem',
            fontSize: '0.8125rem',
            overflow: 'auto',
            maxHeight: 220,
            borderRadius: 'var(--radius)',
            border: '1px solid var(--border)',
            background: 'var(--bg)',
          }}
        >
          {importCsvExampleText}
        </pre>
      </details>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div
          style={{
            display: 'grid',
            gap: '1rem',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          }}
        >
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="f-from">De</label>
            <input
              id="f-from"
              type="date"
              value={from}
              onChange={(e) => setFilter('from', e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="f-to">Até</label>
            <input
              id="f-to"
              type="date"
              value={to}
              onChange={(e) => setFilter('to', e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="f-cat">Categoria</label>
            <select
              id="f-cat"
              value={categoryId}
              onChange={(e) => setFilter('categoryId', e.target.value)}
            >
              <option value="">Todas</option>
              {categoryOptions.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {listQuery.isLoading ? (
        <div className="skeleton" style={{ height: 240 }} />
      ) : listQuery.isError ? (
        <p>Não foi possível carregar as transações.</p>
      ) : (
        <>
          <div className="table-wrap card" style={{ padding: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Categoria</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th>Descrição</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((tx) => (
                  <tr key={tx.id}>
                    <td>{String(tx.occurredAt).slice(0, 10)}</td>
                    <td>{tx.category?.name ?? '—'}</td>
                    <td>
                      {tx.category?.type ? (
                        <span className={`pill ${tx.category.type}`}>{tx.category.type}</span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>{moneyBRL(tx.amount)}</td>
                    <td>{tx.description ?? '—'}</td>
                    <td>
                      <div className="tx-actions">
                        <button type="button" className="btn btn-sm" onClick={() => openEdit(tx)}>
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => {
                            if (confirm('Excluir esta transação?')) {
                              deleteMutation.mutate(tx.id);
                            }
                          }}
                        >
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta && meta.totalPages > 1 ? (
            <div className="tx-actions" style={{ marginTop: '1rem' }}>
              <button
                type="button"
                className="btn btn-sm"
                disabled={page <= 1}
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.set('page', String(page - 1));
                  setSearchParams(next);
                }}
              >
                Anterior
              </button>
              <span className="muted" style={{ fontSize: '0.875rem' }}>
                Página {meta.page} de {meta.totalPages} ({meta.total} itens)
              </span>
              <button
                type="button"
                className="btn btn-sm"
                disabled={page >= meta.totalPages}
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.set('page', String(page + 1));
                  setSearchParams(next);
                }}
              >
                Próxima
              </button>
            </div>
          ) : null}
        </>
      )}

      {createOpen ? (
        <dialog open className="card" style={{ position: 'fixed', inset: 0, margin: 'auto', width: 'min(480px, 92vw)', border: '1px solid var(--border)', background: 'var(--surface)' }}>
          <h2 style={{ marginTop: 0 }}>Nova transação</h2>
          <form onSubmit={onSubmitCreate}>
            <div className="field">
              <label>Categoria</label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              >
                <option value="">Selecione…</option>
                {categoryOptions.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Valor</label>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Data</label>
              <input
                required
                type="date"
                value={form.occurredAt}
                onChange={(e) => setForm((f) => ({ ...f, occurredAt: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Descrição</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="tx-actions" style={{ justifyContent: 'flex-end', width: '100%' }}>
              <button type="button" className="btn btn-sm" onClick={() => setCreateOpen(false)}>
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={createMutation.isPending}
              >
                Salvar
              </button>
            </div>
          </form>
        </dialog>
      ) : null}

      {editing ? (
        <dialog open className="card" style={{ position: 'fixed', inset: 0, margin: 'auto', width: 'min(480px, 92vw)', border: '1px solid var(--border)', background: 'var(--surface)' }}>
          <h2 style={{ marginTop: 0 }}>Editar transação</h2>
          <form onSubmit={onSubmitEdit}>
            <div className="field">
              <label>Categoria</label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              >
                {categoryOptions.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Valor</label>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Data</label>
              <input
                required
                type="date"
                value={form.occurredAt}
                onChange={(e) => setForm((f) => ({ ...f, occurredAt: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Descrição</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="tx-actions" style={{ justifyContent: 'flex-end', width: '100%' }}>
              <button type="button" className="btn btn-sm" onClick={() => setEditing(null)}>
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={updateMutation.isPending}
              >
                Salvar
              </button>
            </div>
          </form>
        </dialog>
      ) : null}

      {toast ? (
        <div className={`toast ${toast.type === 'ok' ? 'ok' : 'err'}`} role="status">
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}
