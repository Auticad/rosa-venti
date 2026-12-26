import { IconInfoCircle } from '@tabler/icons-react'
import { useEffect, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo'

const PAGES = [['/', 'Rosa'], ['/venti', 'Venti'], ['/dati', 'Dati'], ['/strumenti', 'Strumenti'], ['/studio', 'Studio'], ['/chiedi', 'Chiedi']]

export default function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  useEffect(() => { if (!pathname.startsWith('/venti/')) window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="page">
      <header className="navbar">
        <div className="container-xl">
          <Link to="/" className="navbar-brand fw-bold text-decoration-none"><Logo />Rosa dei venti</Link>
          <nav className="top-nav" aria-label="Pagine">
            {PAGES.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>{label}</NavLink>)}
          </nav>
          <NavLink to="/informazioni" className="btn btn-icon btn-ghost-secondary info-link" aria-label="Informazioni" title="Informazioni"><IconInfoCircle size={22} /></NavLink>
        </div>
      </header>
      <main className="page-wrapper"><div className="page-body"><div className="container-xl">{children}</div></div></main>
    </div>
  )
}
