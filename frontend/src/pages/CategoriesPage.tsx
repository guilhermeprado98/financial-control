import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { parseApiError } from '../lib/format';
import type { Category, PaginatedCategories } from '../lib/types';

export function CategoriesPage() {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Number(searchParams.get('page') ?? '1') || 1;

  const [name, setName] = useState('');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const [editing, setEditing] = useState<Category | null>(null);

  const listQuery = useQuery({
    queryKey: ['categories', 'list', { page }],
    queryFn: async () => {
      const { data } = await api.get<PaginatedCategories>('/categories', {
        params: { page, limit: 20 },
      });
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/categories', { name, type });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['categories'] });
      setName('');
      setToast({ type: 'ok', text: 'Categoria criada.' });
      const next = new URLSearchParams(searchParams);
      next.set('page', '1');
      setSearchParams(next);
    },
    onError: (e: unknown) => setToast({ type: 'err', text: parseApiError(e) }),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      await api.patch(`/categories/${editing.id}`, {
        name,
        type,
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['categories'] });
      setEditing(null);
      setName('');
      setToast({ type: 'ok', text: 'Categoria atualizada.' });
    },
    onError: (e: unknown) => setToast({ type: 'err', text: parseApiError(e) }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/categories/${id}`);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['categories'] });
      setToast({ type: 'ok', text: 'Categoria excluída.' });
    },
    onError: (e: unknown) => setToast({ type: 'err', text: parseApiError(e) }),
  });

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  function onCreate(e: FormEvent) {
    e.preventDefault();
    createMutation.mutate();
  }

  function onUpdate(e: FormEvent) {
    e.preventDefault();
    updateMutation.mutate();
  }

  function startEdit(c: Category) {
    setEditing(c);
    setName(c.name);
    setType(c.type);
  }

  const meta = listQuery.data?.meta;
  const rows = listQuery.data?.data ?? [];

  return (
    <div>
      <h1>Categorias</h1>
      <p className="muted">Receitas e despesas — nome único por tipo. Lista paginada (20 por página, URL com ?page=).</p>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h2 style={{ marginTop: 0 }}>{editing ? 'Editar categoria' : 'Nova categoria'}</h2>
        <form onSubmit={editing ? onUpdate : onCreate}>
          <div className="field">
            <label htmlFor="name">Nome</label>
            <input
              id="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="type">Tipo</label>
            <select
              id="type"
              value={type}
              onChange={(e) => setType(e.target.value as 'income' | 'expense')}
            >
              <option value="income">Receita</option>
              <option value="expense">Despesa</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {editing ? (
              <button type="button" className="btn" onClick={() => { setEditing(null); setName(''); }}>
                Cancelar edição
              </button>
            ) : null}
            <button
              type="submit"
              className="btn btn-primary"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editing ? 'Salvar' : 'Adicionar'}
            </button>
          </div>
        </form>
      </div>

      {listQuery.isLoading ? (
        <div className="skeleton" style={{ height: 160 }} />
      ) : listQuery.isError ? (
        <p>Não foi possível carregar as categorias.</p>
      ) : (
        <div className="table-wrap card" style={{ padding: 0 }}>
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Tipo</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>
                    <span className={`pill ${c.type}`}>{c.type}</span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button type="button" className="btn" onClick={() => startEdit(c)}>
                      Editar
                    </button>{' '}
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => {
                        if (confirm('Excluir categoria? Transações ligadas podem impedir.')) {
                          deleteMutation.mutate(c.id);
                        }
                      }}
                    >
                      Excluir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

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

      {toast ? (
        <div className={`toast ${toast.type === 'ok' ? 'ok' : 'err'}`} role="status">
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}
