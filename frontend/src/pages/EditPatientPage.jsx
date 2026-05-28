import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { ChevronRight, AlertTriangle, Pencil, ShieldCheck, AlertCircle, Bot } from 'lucide-react'
import { getPatient, updatePatient } from '../api/patients'
import PatientForm from '../components/PatientForm'
import RiskChips from '../components/RiskChips'

function RemarksPanel({ remarks }) {
  if (!remarks) return null
  const atRisk = remarks.startsWith('[AT RISK]')
  // Strip the "[AT RISK]" / "[No significant risks detected]" prefix for display
  const cleanText = remarks.replace(/^\[(AT RISK|No significant risks detected)\]\s*/, '')

  return (
    <div className={`remarks-panel ${atRisk ? 'risk' : ''}`}>
      <div className="remarks-panel-icon">
        {atRisk ? <AlertCircle size={22} /> : <ShieldCheck size={22} />}
      </div>
      <div className="remarks-panel-body">
        <p className="remarks-panel-title">
          <Bot size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
          AI Health Insight
        </p>
        <div style={{ marginBottom: 8 }}><RiskChips remarks={remarks} /></div>
        <p className="remarks-panel-text">{cleanText}</p>
      </div>
    </div>
  )
}

export default function EditPatientPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [patient, setPatient] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [serverErrors, setServerErrors] = useState(null)

  useEffect(() => {
    let mounted = true
    getPatient(id)
      .then((p) => mounted && setPatient(p))
      .catch((e) => mounted && setError(e?.response?.data?.error || e.message))
      .finally(() => mounted && setLoading(false))
    return () => { mounted = false }
  }, [id])

  const handleSubmit = async (payload) => {
    setServerErrors(null)
    try {
      const updated = await updatePatient(id, payload)
      setPatient(updated)
      navigate('/', { state: { flash: `Patient #${updated.id} updated successfully.` } })
    } catch (e) {
      const data = e?.response?.data
      if (data?.errors) {
        setServerErrors(data.errors)
      } else {
        setError(data?.error || e.message || 'Update failed')
      }
    }
  }

  if (loading) {
    return (
      <div className="page">
        <div className="spinner-wrap"><div className="spinner" /></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <div className="alert alert-danger">
          <AlertTriangle size={18} />
          <div>{error}</div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link to="/">Patients</Link>
        <ChevronRight size={14} className="breadcrumb-sep" />
        <span>Edit #{id}</span>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Pencil size={20} style={{ verticalAlign: 'middle', marginRight: 8 }} />
            Edit patient
          </h1>
          <p className="page-subtitle">
            Updating any blood test value will trigger the AI model to re-generate the remarks.
          </p>
        </div>
      </div>

      <div style={{ marginBottom: 20 }}>
        <RemarksPanel remarks={patient?.remarks} />
      </div>

      <div className="card-modern">
        <div className="card-body">
          <PatientForm
            initialValues={patient}
            onSubmit={handleSubmit}
            submitLabel="Save & Re-Run AI Prediction"
            serverErrors={serverErrors}
          />
        </div>
      </div>
    </div>
  )
}
