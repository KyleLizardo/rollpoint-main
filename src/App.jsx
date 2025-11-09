import React, { useEffect, useState } from 'react'
import { Route, Routes, Navigate } from 'react-router-dom'
import Login from './components/Login'
import AdminDashboard from './components/AdminDashboard'
import ProtectedRoute from './components/ProtectedRoute'
import { supabase } from './supabaseClient'
import VerifyEmail from "./components/EmailVerification";
const App = () => {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const getSession = async () => {
      const { data, error } = await supabase.auth.getSession()
      if (data?.session) {
        setSession(data.session)
      }
      setLoading(false)
    }

    getSession()

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session)
        setLoading(false)
      }
    )

    return () => {
      listener.subscription.unsubscribe()
    }
  }, [])

  if (loading) {
    return <div>Loading...</div>
  }

    return (
      <div className="appclass">

        <Routes>
          {/* Login route */}
<Route path="/email-verification" element={<VerifyEmail />} />

          <Route
            path="/"
            element={
              session ? (
                <Navigate to="/admin" replace />
              ) : (
                <Login onLogin={(user) => setSession(user)} />
              )
            }
          />

          {/* Protected admin route */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminDashboard
                  onLogout={async () => {
                    await supabase.auth.signOut()
                    setSession(null)
                  }}
                />
              </ProtectedRoute>
            }
          />

          {/* Catch-all route */}
          <Route
            path="*"
            element={
              session ? <Navigate to="/admin" replace /> : <Navigate to="/" replace />
            }
          />
        </Routes>
      </div>
    )
  }

  export default App