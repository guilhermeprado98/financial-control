require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const buildUrl = () => {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const user = process.env.DB_USER || 'finance';
  const pass = process.env.DB_PASSWORD || 'finance_secret';
  const host = process.env.DB_HOST || 'localhost';
  const port = process.env.DB_PORT || '5432';
  const name = process.env.DB_NAME || 'finance_db';
  return `postgres://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}:${port}/${name}`;
};

module.exports = {
  development: {
    url: buildUrl(),
    dialect: 'postgres',
    logging: false,
  },
  production: {
    url: buildUrl(),
    dialect: 'postgres',
    logging: false,
  },
};
