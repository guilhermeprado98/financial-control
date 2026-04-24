# Controle financeiro

Monorepo com **NestJS** + **Sequelize** / **PostgreSQL**, **JWT**, API REST documentada em **Swagger** (`/api`), frontend **React 19** + **Vite** + **TanStack Query**, e **Docker Compose** (Postgres + API + Nginx).

## Funcionalidades

- Autenticação: registro e login com JWT; dados isolados por usuário.
- CRUD de **categorias** (tipo receita/despesa) e **transações** (valor positivo, data, descrição).
- **Dashboard**: saldo, totais, filtros por período e categoria; gráficos (fluxo diário e barras por categoria).
- **Importação CSV** de transações (`POST /transactions/import`).
- **Câmbio**: taxas via API pública Frankfurter (`GET /exchange/rates`).
- Paginação e filtros na listagem de transações; feedback de loading e toasts no frontend.

## Pré-requisitos

- Node.js 20+
- Docker Desktop (para subir tudo via Compose)
- Opcional: PostgreSQL local se for rodar sem Docker

## Variáveis de ambiente

Copie [`.env.example`](.env.example) para `.env` na raiz (e/ou em `backend/` para o Sequelize CLI local).

| Variável       | Descrição                                      |
| -------------- | ---------------------------------------------- |
| `DB_*`         | Conexão Postgres                               |
| `JWT_SECRET`   | Segredo para assinar JWT (troque em produção) |
| `PORT`         | Porta da API (padrão `4000`)                   |
| `VITE_API_URL` | URL da API no **build** do frontend            |

Para desenvolvimento local com `npm run dev` no frontend **sem** `VITE_API_URL`, o Vite faz **proxy** das rotas `/auth`, `/categories`, etc. para `http://localhost:4000`.

## Subir com Docker Compose

Na raiz do repositório:

```bash
docker compose up --build
```

Serviços:

| Serviço    | URL / porta        |
| ---------- | ------------------ |
| Frontend   | http://localhost:3000 |
| API        | http://localhost:4000 |
| Swagger    | http://localhost:4000/api |
| PostgreSQL | `localhost:5432` (usuário `finance`, senha `finance_secret`, DB `finance_db`) |

**pgAdmin / DBeaver:** host `localhost`, porta **`5432`**. Se a porta estiver ocupada por outro Postgres no Windows, pare esse serviço antes de subir o Compose ou mude o mapeamento `ports` no `docker-compose.yml`. Entre os containers, o backend usa o serviço `postgres` na porta **5432** (rede interna).

O backend executa **migrations** Sequelize automaticamente antes de iniciar (`docker-entrypoint.sh`).

**Primeiro uso:** registre um usuário em `/register`, crie categorias e depois transações.

### Limpar dados do Postgres (volume)

```bash
docker compose down -v
```

## Desenvolvimento sem Docker

### Banco

Suba um Postgres local com as credenciais alinhadas ao `.env`, ou apenas:

```bash
docker compose up postgres -d
```

### Backend

```bash
cd backend
cp ../.env.example ../.env   # ajuste caminhos / variáveis
npm install
npm run migration:run
npm run start:dev
```

API: http://localhost:4000 — Swagger: http://localhost:4000/api

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:5173 (proxy para API em `4000` se `VITE_API_URL` estiver vazio).

### Build de produção do frontend com API explícita

```bash
cd frontend
set VITE_API_URL=http://localhost:4000
npm run build
```

No Docker, `VITE_API_URL` é injetado no **build** da imagem (veja `docker-compose.yml`).

## CSV de importação

Cabeçalhos esperados (inglês ou aliases em PT):

`date`, `amount`, `type`, `category`, `description`

- `type`: `income` / `expense` ou `receita` / `despesa`
- `amount`: número positivo (use `.` ou `,` decimal)

Exemplo em [`example-import.csv`](example-import.csv).

## Testes

```bash
cd backend && npm test
cd ../frontend && npm run test
```

## Stack resumida

| Camada   | Tecnologia                                      |
| -------- | ----------------------------------------------- |
| API      | NestJS 11, Sequelize, Passport JWT, Swagger    |
| UI       | React 19, Vite, React Router 7, TanStack Query |
| Gráficos | Recharts                                       |
| DB       | PostgreSQL 16                                  |
| Deploy local | Docker Compose + Nginx (estático)          |
