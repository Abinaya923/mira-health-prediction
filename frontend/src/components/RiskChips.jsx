import { AlertCircle, Droplet, HeartPulse, ShieldCheck } from 'lucide-react'

/**
 * Parse the server-formatted remarks string into a list of risks.
 * Server format example:
 *   "[AT RISK] Possible diabetes risk (glucose 145.0 mg/dL >= 126). Possible anemia ..."
 *   "[No significant risks detected] Glucose is in the normal range ..."
 *
 * This is purely presentational — does not change any data.
 */
function detectRisks(remarks) {
  if (!remarks) return { atRisk: false, risks: [] }
  const atRisk = remarks.includes('[AT RISK]')
  const risks = []
  if (/diabetes risk/i.test(remarks)) risks.push({ key: 'diabetes', label: 'Diabetes Risk', Icon: Droplet })
  if (/anemia/i.test(remarks)) risks.push({ key: 'anemia', label: 'Anemia Risk', Icon: HeartPulse })
  if (/high cholesterol/i.test(remarks)) risks.push({ key: 'chol', label: 'High Cholesterol', Icon: AlertCircle })
  if (/borderline cholesterol/i.test(remarks)) risks.push({ key: 'chol-bd', label: 'Borderline Cholesterol', Icon: AlertCircle, warn: true })
  if (/glucose is low/i.test(remarks)) risks.push({ key: 'glu-low', label: 'Low Glucose', Icon: Droplet, warn: true })
  if (/haemoglobin is high/i.test(remarks)) risks.push({ key: 'hb-high', label: 'High Haemoglobin', Icon: HeartPulse, warn: true })
  return { atRisk, risks }
}

export default function RiskChips({ remarks }) {
  const { atRisk, risks } = detectRisks(remarks)

  if (!remarks) {
    return <span className="pill pill-neutral">Pending</span>
  }

  if (!atRisk && risks.length === 0) {
    return (
      <span className="pill pill-success">
        <ShieldCheck size={12} /> Healthy
      </span>
    )
  }

  return (
    <div className="risk-chips">
      {risks.map((r) => (
        <span
          key={r.key}
          className={`pill ${r.warn ? 'pill-warning' : 'pill-danger'}`}
          title={r.label}
        >
          <r.Icon size={12} /> {r.label}
        </span>
      ))}
      {risks.length === 0 && (
        <span className="pill pill-danger">
          <AlertCircle size={12} /> At Risk
        </span>
      )}
    </div>
  )
}
