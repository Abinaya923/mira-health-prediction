import { useState, useEffect } from 'react'
import { User, Calendar, Mail, Droplet, HeartPulse, Activity, AlertCircle, Sparkles } from 'lucide-react'

const blank = {
  full_name: '',
  dob: '',
  email: '',
  glucose: '',
  haemoglobin: '',
  cholesterol: '',
}

export default function PatientForm({ initialValues, onSubmit, submitLabel = 'Save', serverErrors }) {
  const [values, setValues] = useState(blank)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (initialValues) {
      setValues({
        full_name: initialValues.full_name ?? '',
        dob: initialValues.dob ?? '',
        email: initialValues.email ?? '',
        glucose: initialValues.glucose ?? '',
        haemoglobin: initialValues.haemoglobin ?? '',
        cholesterol: initialValues.cholesterol ?? '',
      })
    }
  }, [initialValues])

  useEffect(() => {
    if (serverErrors) {
      const flat = {}
      Object.entries(serverErrors).forEach(([k, v]) => {
        flat[k] = Array.isArray(v) ? v.join(' ') : String(v)
      })
      setErrors(flat)
    }
  }, [serverErrors])

  const todayStr = new Date().toISOString().slice(0, 10)

  const handleChange = (e) => {
    const { name, value } = e.target
    setValues((s) => ({ ...s, [name]: value }))
    setErrors((s) => ({ ...s, [name]: undefined }))
  }

  const validate = () => {
    const e = {}
    if (!values.full_name || values.full_name.trim().length < 2) {
      e.full_name = 'Full name must be at least 2 characters.'
    }
    if (!values.dob) {
      e.dob = 'Date of birth is required.'
    } else if (values.dob > todayStr) {
      e.dob = 'Date of birth cannot be in the future.'
    }
    if (!values.email) {
      e.email = 'Email is required.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      e.email = 'Please enter a valid email address.'
    }
    ;['glucose', 'haemoglobin', 'cholesterol'].forEach((f) => {
      const v = values[f]
      if (v === '' || v === null || v === undefined) {
        e[f] = 'This field is required.'
      } else if (Number.isNaN(Number(v))) {
        e[f] = 'Must be a number.'
      } else if (Number(v) <= 0) {
        e[f] = 'Must be greater than 0.'
      }
    })
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    try {
      await onSubmit({
        ...values,
        glucose: Number(values.glucose),
        haemoglobin: Number(values.haemoglobin),
        cholesterol: Number(values.cholesterol),
      })
    } finally {
      setSubmitting(false)
    }
  }

  const fieldError = (name) =>
    errors[name] ? (
      <div className="form-error">
        <AlertCircle size={13} /> {errors[name]}
      </div>
    ) : null

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* ----- Personal Information ----- */}
      <div className="form-section">
        <div className="form-section-header">
          <div className="form-section-icon"><User size={16} /></div>
          <h4 className="form-section-title">Personal Information</h4>
        </div>

        <div className="form-grid">
          <div className="form-field form-field-6">
            <label className="form-label form-label-required" htmlFor="full_name">
              <User size={14} /> Full Name
            </label>
            <input
              id="full_name"
              type="text"
              name="full_name"
              className={`form-control ${errors.full_name ? 'is-invalid' : ''}`}
              value={values.full_name}
              onChange={handleChange}
              placeholder="e.g. Jane Doe"
              maxLength={100}
            />
            {fieldError('full_name')}
          </div>

          <div className="form-field form-field-6">
            <label className="form-label form-label-required" htmlFor="dob">
              <Calendar size={14} /> Date of Birth
            </label>
            <input
              id="dob"
              type="date"
              name="dob"
              className={`form-control ${errors.dob ? 'is-invalid' : ''}`}
              value={values.dob}
              onChange={handleChange}
              max={todayStr}
            />
            {fieldError('dob')}
          </div>

          <div className="form-field">
            <label className="form-label form-label-required" htmlFor="email">
              <Mail size={14} /> Email Address
            </label>
            <input
              id="email"
              type="email"
              name="email"
              className={`form-control ${errors.email ? 'is-invalid' : ''}`}
              value={values.email}
              onChange={handleChange}
              placeholder="patient@example.com"
            />
            {fieldError('email')}
          </div>
        </div>
      </div>

      {/* ----- Blood Test Results ----- */}
      <div className="form-section">
        <div className="form-section-header">
          <div className="form-section-icon"><Activity size={16} /></div>
          <h4 className="form-section-title">Blood Test Results</h4>
        </div>

        <div className="form-grid">
          <div className="form-field form-field-4">
            <label className="form-label form-label-required" htmlFor="glucose">
              <Droplet size={14} /> Glucose
            </label>
            <input
              id="glucose"
              type="number"
              step="any"
              min="0"
              name="glucose"
              className={`form-control ${errors.glucose ? 'is-invalid' : ''}`}
              value={values.glucose}
              onChange={handleChange}
              placeholder="e.g. 95"
            />
            <div className="form-hint">Normal: 70–100 mg/dL (fasting)</div>
            {fieldError('glucose')}
          </div>

          <div className="form-field form-field-4">
            <label className="form-label form-label-required" htmlFor="haemoglobin">
              <HeartPulse size={14} /> Haemoglobin
            </label>
            <input
              id="haemoglobin"
              type="number"
              step="any"
              min="0"
              name="haemoglobin"
              className={`form-control ${errors.haemoglobin ? 'is-invalid' : ''}`}
              value={values.haemoglobin}
              onChange={handleChange}
              placeholder="e.g. 14"
            />
            <div className="form-hint">Normal: 12–17 g/dL</div>
            {fieldError('haemoglobin')}
          </div>

          <div className="form-field form-field-4">
            <label className="form-label form-label-required" htmlFor="cholesterol">
              <Activity size={14} /> Cholesterol
            </label>
            <input
              id="cholesterol"
              type="number"
              step="any"
              min="0"
              name="cholesterol"
              className={`form-control ${errors.cholesterol ? 'is-invalid' : ''}`}
              value={values.cholesterol}
              onChange={handleChange}
              placeholder="e.g. 180"
            />
            <div className="form-hint">Desirable: &lt; 200 mg/dL</div>
            {fieldError('cholesterol')}
          </div>
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? (
            <>
              <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
              Saving…
            </>
          ) : (
            <>
              <Sparkles size={16} /> {submitLabel}
            </>
          )}
        </button>
      </div>
    </form>
  )
}
