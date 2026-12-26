import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import Logo from './Logo'

const PAGES = [['/', 'Rosa'], ['/venti', 'Venti'], ['/metodo', 'Metodo'], ['/informazioni', 'Informazioni']]

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="page">
      <header className="navbar">
        <div className="container-xl">
          <Link to="/" className="navbar-brand fw-bold text-decoration-none"><Logo />Rosa dei venti</Link>
          <nav className="top-nav" aria-label="Pagine">
            {PAGES.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>{label}</NavLink>)}
          </nav>
        </div>
      </header>
      <main className="page-wrapper"><div className="page-body"><div className="container-xl">{children}</div></div></main>
    </div>
  )
}
