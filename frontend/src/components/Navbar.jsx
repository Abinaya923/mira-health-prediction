import { Link, NavLink } from 'react-router-dom'
import { Activity, Users, Plus } from 'lucide-react'

export default function Navbar() {
  return (
    <nav className="app-nav">
      <div className="container page" style={{ padding: 0 }}>
        <Link to="/" className="brand">
          <div className="brand-logo">
            <Activity size={22} strokeWidth={2.5} />
          </div>
          <div className="brand-text">
            <span className="brand-name">MIRA</span>
            <span className="brand-sub">Health Prediction</span>
          </div>
        </Link>
        <ul className="nav-links">
          <li>
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
              <Users size={16} /> Patients
            </NavLink>
          </li>
          <li>
            <NavLink to="/patients/new" className={({ isActive }) => (isActive ? 'active' : '')}>
              <Plus size={16} /> Add New
            </NavLink>
          </li>
        </ul>
      </div>
    </nav>
  )
}
