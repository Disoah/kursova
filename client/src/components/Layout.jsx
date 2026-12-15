import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useFavorites } from '../context/FavoritesContext.jsx';

const NAV_ITEMS = [
  { to: '/generator', label: 'Генератор' },
  { to: '/catalog', label: 'Каталог' },
  { to: '/recipients', label: 'Отримувачі' },
  { to: '/history', label: 'Історія' }
];

/** Загальний макет сторінок: шапка з навігацією, вміст, підвал. */
export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { count } = useFavorites();
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <header className="app-header sticky-top no-print">
        <nav className="navbar navbar-expand-lg container" aria-label="Головна навігація">
          <Link to="/" className="navbar-brand brand">
            <span className="brand__icon" aria-hidden="true">🎁</span>
            <span>
              <span className="brand__title">Ідея подарунка</span>
              <span className="brand__subtitle">генератор ідей</span>
            </span>
          </Link>
          <button
            type="button"
            className="navbar-toggler"
            aria-controls="main-nav"
            aria-expanded={menuOpen}
            aria-label="Меню"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="navbar-toggler-icon" />
          </button>
          <div id="main-nav" className={`collapse navbar-collapse ${menuOpen ? 'show' : ''}`}>
            <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1">
              {NAV_ITEMS.map((item) => (
                <li className="nav-item" key={item.to}>
                  <NavLink to={item.to} className="nav-link">
                    {item.label}
                  </NavLink>
                </li>
              ))}
              <li className="nav-item">
                <NavLink to="/favorites" className="nav-link">
                  Обране <span className="badge rounded-pill text-bg-primary ms-1">{count}</span>
                </NavLink>
              </li>
              <li className="nav-item ms-lg-2">
                <Link to="/generator" className="btn btn-primary btn-sm px-3">
                  Підібрати подарунок
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      </header>

      <main className="app-main container">
        <Outlet />
      </main>

      <footer className="app-footer no-print">
        <div className="container d-flex flex-column flex-md-row justify-content-between gap-2">
          <span>© 2026 «Генератор ідей для подарунків» · курсова робота, Дідоха В. І., гр. ОІ-35</span>
          <span className="d-flex gap-3">
            <Link to="/catalog">Каталог</Link>
            <Link to="/stats">Статистика</Link>
            <Link to="/admin">Керування ідеями</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
