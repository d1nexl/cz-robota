import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useJobs } from './contexts/JobsContext'
import { useAuth } from './contexts/AuthContext'

export function DebugPanel() {
  const [dbStatus, setDbStatus] = useState('checking')
  const [jobsCount, setJobsCount] = useState(0)
  const [storageInfo, setStorageInfo] = useState({})
  const { jobs, isLoading } = useJobs()
  const { user } = useAuth()
  
  useEffect(() => {
    const checkDB = async () => {
      try {
        const { data, error, count } = await supabase
          .from('jobs')
          .select('*', { count: 'exact', head: true })
        
        if (error) {
          console.error('DB check error:', error)
          setDbStatus(`Error: ${error.message}`)
        } else {
          setDbStatus('Connected')
          setJobsCount(count || 0)
        }
      } catch (err) {
        setDbStatus(`Error: ${err.message}`)
      }
    }
    
    checkDB()
  }, [])
  
  const checkStorage = () => {
    const storageKey = 'sb-grvsddlatmilvljurfsa-auth-token'
    const data = localStorage.getItem(storageKey)
    console.log('🔍 ========== STORAGE DEBUG ==========')
    console.log('Storage key:', storageKey)
    console.log('Has data:', !!data)
    
    if (data) {
      try {
        const parsed = JSON.parse(data)
        console.log('Full parsed data:', parsed)
        console.log('Keys:', Object.keys(parsed))
        console.log('Has user:', !!parsed.user)
        console.log('Has access_token:', !!parsed.access_token)
        console.log('Has refresh_token:', !!parsed.refresh_token)
        if (parsed.user) {
          console.log('User email:', parsed.user.email)
        }
        setStorageInfo({
          hasData: true,
          hasUser: !!parsed.user,
          userEmail: parsed.user?.email,
          hasTokens: !!(parsed.access_token || parsed.accessToken)
        })
      } catch (e) {
        console.error('Failed to parse:', e)
        setStorageInfo({ hasData: true, parseError: e.message })
      }
    } else {
      console.log('No data in localStorage')
      setStorageInfo({ hasData: false })
    }
  }
  
  const clearAndReload = () => {
    console.log('🧹 Clearing localStorage and reloading...')
    localStorage.clear()
    window.location.reload()
  }
  
  return (
    <div style={{
      position: 'fixed',
      bottom: 10,
      left: 10,
      background: '#1a1a1a',
      color: '#00ff00',
      padding: '12px',
      fontSize: 11,
      fontFamily: 'monospace',
      zIndex: 9999,
      borderRadius: 4,
      border: '1px solid #333',
      pointerEvents: 'auto',
      minWidth: '200px'
    }}>
      <div>🔌 DB: {dbStatus}</div>
      <div>📊 Jobs in DB: {jobsCount}</div>
      <div>💼 Jobs in state: {jobs.length}</div>
      <div>🔐 Auth: {user ? `✅ ${user.email}` : '❌ No'}</div>
      <div>🔄 Loading: {isLoading ? 'yes' : 'no'}</div>
      {storageInfo.hasData !== undefined && (
        <div style={{ marginTop: 5, fontSize: 10, color: '#aaa' }}>
          <div>💾 Storage: {storageInfo.hasData ? '✅ Has data' : '❌ Empty'}</div>
          {storageInfo.userEmail && <div>📧 Stored: {storageInfo.userEmail}</div>}
        </div>
      )}
      <div style={{ marginTop: 8, display: 'flex', gap: '8px', flexDirection: 'column' }}>
        <button 
          onClick={checkStorage}
          style={{
            pointerEvents: 'auto',
            cursor: 'pointer',
            background: '#333',
            color: '#0f0',
            border: '1px solid #0f0',
            borderRadius: 3,
            padding: '4px 8px',
            fontSize: 10
          }}
        >
          🔍 Check Storage
        </button>
        <button 
          onClick={clearAndReload}
          style={{
            pointerEvents: 'auto',
            cursor: 'pointer',
            background: '#333',
            color: '#f00',
            border: '1px solid #f00',
            borderRadius: 3,
            padding: '4px 8px',
            fontSize: 10
          }}
        >
          🧹 Clear & Reload
        </button>
      </div>
    </div>
  )
}