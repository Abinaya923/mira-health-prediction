import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Users, AlertTriangle, ShieldCheck, Activity, Plus, Pencil, Trash2, UserPlus, Search, X } from 'lucide-react'
import { listPatients, deletePatient } from '../api/patients'
import RiskChips from '../components/RiskChips'

function StatCard({ icon: Icon, label, value, tone = 'primary' }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon icon-${tone}`}>
        <Icon size={22} />
      </div>
      <div className="stat-meta">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{value}</span>
      </div>
    </div>
  )
}

function initialsFor(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?'
}

function ageFrom(dob) {
  if (!dob) return ''
  const d = new Date(dob)
  if (Number.isNaN(d.getTime())) return ''
  const diff = Date.now() - d.getTime()
  const age = new Date(diff).getUTCFullYear() - 1970
  return `${age}y`
}

export default function PatientListPage() {
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  const refresh = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await listPatients()
      setPatients(data)
    } catch (e) {
      setError(e?.response?.data?.error || e.message || 'Failed to load patients')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deletePatient(deleteTarget.id)
      setDeleteTarget(null)
      refresh()
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to delete patient')
    } finally {
      setDeleting(false)
    }
  }

  const stats = useMemo(() => {
    const atRisk = patients.filter((p) => p.remarks?.startsWith('[AT RISK]')).length
    return {
      total: patients.length,
      atRisk,
      healthy: patients.length - atRisk,
    }
  }, [patients])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return patients
    return patients.filter(
      (p) =>
        p.full_name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q)
    )
  }, [patients, search])

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Patient Records</h1>
          <p className="page-subtitle">Manage patients and view AI-generated health insights.</p>
        </div>
        <Link to="/patients/new" className="btn btn-primary">
          <Plus size={16} /> Add Patient
        </Link>
      </div>

      {error && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} />
          <div>{error}</div>
        </div>
      )}

      {/* KPI cards */}
      <div className="stats-grid">
        <StatCard icon={Users} label="Total Patients" value={stats.total} tone="primary" />
        <StatCard icon={ShieldCheck} label="Healthy" value={stats.healthy} tone="success" />
        <StatCard icon={AlertTriangle} label="At Risk" value={stats.atRisk} tone="danger" />
        <StatCard icon={Activity} label="ML Predictions" value={stats.total} tone="accent" />
      </div>

      {/* Search bar */}
      {patients.length > 0 && (
        <div style={{ position: 'relative', marginBottom: 16, maxWidth: 380 }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-subtle)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            className="form-control"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 40 }}
          />
        </div>
      )}

      {/* Table */}
      <div className="table-wrap">
        {loading ? (
          <div className="spinner-wrap"><div className="spinner" /></div>
        ) : patients.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><UserPlus size={32} /></div>
            <h3 className="empty-title">No patient records yet</h3>
            <p className="empty-text">
              Add your first patient to see an AI-generated health prediction in action.
            </p>
            <Link to="/patients/new" className="btn btn-primary">
              <Plus size={16} /> Add Your First Patient
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><Search size={32} /></div>
            <h3 className="empty-title">No matches</h3>
            <p className="empty-text">No patients match "{search}".</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Date of Birth</th>
                  <th style={{ textAlign: 'right' }}>Glucose</th>
                  <th style={{ textAlign: 'right' }}>Haemoglobin</th>
                  <th style={{ textAlign: 'right' }}>Cholesterol</th>
                  <th>AI Remarks</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const glucoseBad = p.glucose >= 126
                  const hbBad = p.haemoglobin < 12
                  const cholBad = p.cholesterol > 240
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="cell-name">
                          <div className="avatar">{initialsFor(p.full_name)}</div>
                          <div>
                            <div>{p.full_name}</div>
                            <div className="cell-email">{p.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>{p.dob}</div>
                        <div className="cell-email">{ageFrom(p.dob)}</div>
                      </td>
                      <td className={`numeric ${glucoseBad ? 'numeric-bad' : ''}`} style={{ textAlign: 'right' }}>
                        {p.glucose}
                      </td>
                      <td className={`numeric ${hbBad ? 'numeric-bad' : ''}`} style={{ textAlign: 'right' }}>
                        {p.haemoglobin}
                      </td>
                      <td className={`numeric ${cholBad ? 'numeric-bad' : ''}`} style={{ textAlign: 'right' }}>
                        {p.cholesterol}
                      </td>
                      <td style={{ maxWidth: 320 }}>
                        <RiskChips remarks={p.remarks} />
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button
                            className="btn-icon"
                            onClick={() => navigate(`/patients/${p.id}/edit`)}
                            title="Edit"
                            aria-label={`Edit ${p.full_name}`}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            className="btn-icon btn-icon-danger"
                            onClick={() => setDeleteTarget(p)}
                            title="Delete"
                            aria-label={`Delete ${p.full_name}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete modal */}
      {deleteTarget && (
        <div className="modal-backdrop" onClick={() => setDeleteTarget(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-icon"><Trash2 size={20} /></div>
              <h3 className="modal-title">Delete patient?</h3>
            </div>
            <div className="modal-body">
              This will permanently remove <strong>{deleteTarget.full_name}</strong> and their
              health record. This action cannot be undone.
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>
                <X size={15} /> Cancel
              </button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
                <Trash2 size={15} /> {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
