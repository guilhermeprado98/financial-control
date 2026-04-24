import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { moneyBRL } from '../lib/format';
import type { SummaryResponse } from '../lib/types';

export function DashboardPage() {
  const today = new Date();
  const defaultFrom = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
  const defaultTo = today.toISOString().slice(0, 10);

  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const [categoryId, setCategoryId] = useState<string>('');

  const summaryQuery = useQuery({
    queryKey: ['summary', from, to, categoryId],
    queryFn: async () => {
      const params: Record<string, string> = { from, to };
      if (categoryId) params.categoryId = categoryId;
      const { data } = await api.get<SummaryResponse>('/reports/summary', {
        params,
      });
      return data;
    },
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get<
        { id: number; name: string; type: string }[]
      >('/categories');
      return data;
    },
  });

  const exchangeQuery = useQuery({
    queryKey: ['exchange', 'BRL'],
    queryFn: async () => {
      const { data } = await api.get<{
        base: string;
        date: string;
        rates: Record<string, number>;
      }>('/exchange/rates', {
        params: { base: 'BRL', symbols: 'USD,EUR' },
      });
      return data;
    },
    retry: 1,
  });

  const chartData = useMemo(() => {
    const s = summaryQuery.data?.series ?? [];
    return s.map((d) => ({
      ...d,
      saldoDia: d.income - d.expense,
    }));
  }, [summaryQuery.data]);

  const barData = useMemo(() => {
    const rows = summaryQuery.data?.byCategory ?? [];
    return rows.map((r) => ({
      name: r.name,
      total: r.total,
      kind: r.type,
    }));
  }, [summaryQuery.data]);

  return (
    <div>
      <h1>Dashboard</h1>
      <p className="muted">
        Resumo por período. Os gráficos usam os mesmos filtros abaixo.
      </p>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div
          style={{
            display: 'grid',
            gap: '1rem',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          }}
        >
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="from">De</label>
            <input
              id="from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="to">Até</label>
            <input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="cat">Categoria (opcional)</label>
            <select
              id="cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">Todas</option>
              {(categoriesQuery.data ?? []).map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {summaryQuery.isLoading ? (
        <div className="grid cols-3" style={{ marginBottom: '1rem' }}>
          <div className="skeleton" style={{ height: 88 }} />
          <div className="skeleton" style={{ height: 88 }} />
          <div className="skeleton" style={{ height: 88 }} />
        </div>
      ) : summaryQuery.isError ? (
        <p role="alert">Não foi possível carregar o resumo.</p>
      ) : (
        <div className="grid cols-3" style={{ marginBottom: '1rem' }}>
          <div className="card">
            <div className="muted">Receitas</div>
            <div style={{ fontSize: '1.35rem', color: 'var(--income)' }}>
              {moneyBRL(summaryQuery.data?.totalIncome ?? 0)}
            </div>
          </div>
          <div className="card">
            <div className="muted">Despesas</div>
            <div style={{ fontSize: '1.35rem', color: 'var(--expense)' }}>
              {moneyBRL(summaryQuery.data?.totalExpense ?? 0)}
            </div>
          </div>
          <div className="card">
            <div className="muted">Saldo</div>
            <div style={{ fontSize: '1.35rem' }}>
              {moneyBRL(summaryQuery.data?.balance ?? 0)}
            </div>
          </div>
        </div>
      )}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h2 style={{ marginTop: 0 }}>Câmbio (referência)</h2>
        {exchangeQuery.isLoading ? (
          <div className="skeleton" style={{ height: 40 }} />
        ) : exchangeQuery.isError ? (
          <p className="muted">Indisponível no momento.</p>
        ) : (
          <p>
            Base <strong>{exchangeQuery.data?.base}</strong> —{' '}
            {Object.entries(exchangeQuery.data?.rates ?? {}).map(([code, rate]) => (
              <span key={code} style={{ marginRight: '0.75rem' }}>
                {code}: {rate.toFixed(4)}
              </span>
            ))}
            <span className="muted"> ({exchangeQuery.data?.date})</span>
          </p>
        )}
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h2 style={{ marginTop: 0 }}>Fluxo diário</h2>
        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" stroke="var(--muted)" />
              <YAxis stroke="var(--muted)" />
              <Tooltip
                formatter={(v: number) => moneyBRL(v)}
                contentStyle={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                }}
              />
              <Legend />
              <Line type="monotone" dataKey="income" name="Receitas" stroke="var(--income)" dot={false} />
              <Line type="monotone" dataKey="expense" name="Despesas" stroke="var(--expense)" dot={false} />
              <Line type="monotone" dataKey="saldoDia" name="Saldo dia" stroke="var(--accent)" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Por categoria</h2>
        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" stroke="var(--muted)" />
              <YAxis stroke="var(--muted)" />
              <Tooltip
                formatter={(v: number) => moneyBRL(v)}
                contentStyle={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                }}
              />
              <Bar dataKey="total" fill="var(--accent)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
