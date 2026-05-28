import { Routes, Route, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { CheckCircle, AlertTriangle } from 'lucide-react'
import Navbar from './components/Navbar'
import PatientListPage from './pages/PatientListPage'
import NewPatientPage from './pages/NewPatientPage'
import EditPatientPage from './pages/EditPatientPage'
import './App.css'

function FlashMessage() {
  const location = useLocation()
  const [flash, setFlash] = useState(location.state?.flash)

  useEffect(() => {
    if (location.state?.flash) {
      setFlash(location.state.flash)
      const timer = setTimeout(() => setFlash(null), 4000)
      window.history.replaceState({}, document.title)
      return () => clearTimeout(timer)
    }
  }, [location])

  if (!flash) return null
  return (
    <div className="page" style={{ paddingBottom: 0, paddingTop: 24 }}>
      <div className="alert alert-success">
        <CheckCircle size={18} />
        <div>{flash}</div>
      </div>
    </div>
  )
}

function NotFound() {
  return (
    <div className="page">
      <div className="alert alert-warning">
        <AlertTriangle size={18} />
        <div>Page not found.</div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <>
      <Navbar />
      <FlashMessage />
      <Routes>
        <Route path="/" element={<PatientListPage />} />
        <Route path="/patients/new" element={<NewPatientPage />} />
        <Route path="/patients/:id/edit" element={<EditPatientPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  )
}
