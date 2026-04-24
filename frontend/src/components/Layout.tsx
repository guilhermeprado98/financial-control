import { Navigate, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const linkStyle = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'active' : undefined;

export function Layout() {
  const { token, email, logout } = useAuth();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <header className="topbar">
        <strong>Controle Financeiro</strong>
        <nav className="nav">
          <NavLink to="/" end className={linkStyle}>
            Dashboard
          </NavLink>
          <NavLink to="/transactions" className={linkStyle}>
            Transações
          </NavLink>
          <NavLink to="/categories" className={linkStyle}>
            Categorias
          </NavLink>
          <span className="muted">{email}</span>
          <button type="button" className="btn" onClick={logout}>
            Sair
          </button>
        </nav>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
