import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import './App.css'

// Components
import Login from './components/Login'
import EmployeeDashboard from './components/EmployeeDashboard'
import HRDashboard from './components/HRDashboard'
import AttendanceScanner from './components/AttendanceScanner'
import LeaveRequest from './components/LeaveRequest'
import LeaveManagement from './components/LeaveManagement'
import Reports from './components/Reports'
import CompanyQRManagement from './components/CompanyQRManagement'
import EmployeeManagement from './components/EmployeeManagement'

// Utils
import { getAuthToken, getUserType, removeAuthToken } from './lib/auth'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userType, setUserType] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is already logged in
    const token = getAuthToken()
    const type = getUserType()
    
    if (token && type) {
      setIsAuthenticated(true)
      setUserType(type)
    }
    
    setLoading(false)
  }, [])

  const handleLogin = (token, type) => {
    setIsAuthenticated(true)
    setUserType(type)
  }

  const handleLogout = () => {
    removeAuthToken()
    setIsAuthenticated(false)
    setUserType(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Đang tải...</div>
      </div>
    )
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          {!isAuthenticated ? (
            <>
              <Route path="/login" element={<Login onLogin={handleLogin} />} />
              <Route path="*" element={<Navigate to="/login" replace />} />
            </>
          ) : userType === 'employee' ? (
            <>
              <Route path="/" element={<EmployeeDashboard onLogout={handleLogout} />} />
              <Route path="/attendance" element={<AttendanceScanner />} />
              <Route path="/leave-request" element={<LeaveRequest />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </>
          ) : userType === 'hr' ? (
            <>
              <Route path="/" element={<HRDashboard onLogout={handleLogout} />} />
              <Route path="/leave-management" element={<LeaveManagement />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/company-qr-management" element={<CompanyQRManagement />} />
              <Route path="/employee-management" element={<EmployeeManagement />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </>
          ) : (
            <Route path="*" element={<Navigate to="/login" replace />} />
          )}
        </Routes>
      </div>
    </Router>
  )
}

export default App

