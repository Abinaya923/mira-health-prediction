import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ChevronRight, AlertTriangle, UserPlus } from 'lucide-react'
import { createPatient } from '../api/patients'
import PatientForm from '../components/PatientForm'

export default function NewPatientPage() {
  const navigate = useNavigate()
  const [serverErrors, setServerErrors] = useState(null)
  const [topError, setTopError] = useState(null)

  const handleSubmit = async (payload) => {
    setServerErrors(null)
    setTopError(null)
    try {
      const created = await createPatient(payload)
      navigate('/', { state: { flash: `Patient #${created.id} created successfully.` } })
    } catch (e) {
      const data = e?.response?.data
      if (data?.errors) {
        setServerErrors(data.errors)
      } else {
        setTopError(data?.error || e.message || 'Failed to create patient')
      }
    }
  }

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link to="/">Patients</Link>
        <ChevronRight size={14} className="breadcrumb-sep" />
        <span>Add New</span>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            <UserPlus size={22} style={{ verticalAlign: 'middle', marginRight: 8 }} />
            Add a new patient
          </h1>
          <p className="page-subtitle">
            Enter the patient's details and blood test results. The AI model will generate
            health remarks automatically.
          </p>
        </div>
      </div>

      {topError && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} />
          <div>{topError}</div>
        </div>
      )}

      <div className="card-modern">
        <div className="card-body">
          <PatientForm
            onSubmit={handleSubmit}
            submitLabel="Create & Run AI Prediction"
            serverErrors={serverErrors}
          />
        </div>
      </div>
    </div>
  )
}
