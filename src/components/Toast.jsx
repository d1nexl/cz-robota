import { useEffect, useState } from 'react'
import { X, CheckCircle, AlertCircle, Info, Heart, Mail, Sparkles, AlertTriangle } from 'lucide-react'
import './Toast.css'

function Toast({ message, type = 'success', duration = 3000, onClose }) {
  const [isVisible, setIsVisible] = useState(true)
  const [isExiting, setIsExiting] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsExiting(true)
      setTimeout(() => {
        setIsVisible(false)
        onClose()
      }, 300)
    }, duration)

    return () => clearTimeout(timer)
  }, [duration, onClose])

  if (!isVisible) return null

  const getIcon = () => {
    switch (type) {
      case 'success': return <CheckCircle size={20} />
      case 'error': return <AlertCircle size={20} />
      case 'info': return <Info size={20} />
      case 'heart': return <Heart size={20} />
      case 'mail': return <Mail size={20} />
      case 'warning': return <AlertTriangle size={20} />
      default: return <CheckCircle size={20} />
    }
  }

  const getIconColor = () => {
    switch (type) {
      case 'success': return '#10b981'
      case 'error': return '#dc2626'
      case 'info': return '#3b82f6'
      case 'heart': return '#ec4899'
      case 'mail': return '#8b5cf6'
      case 'warning': return '#f59e0b'
      default: return '#10b981'
    }
  }

  return (
    <div className={`toast toast--${type} ${isExiting ? 'toast--exiting' : ''}`}>
      <div className="toast-icon" style={{ color: getIconColor() }}>
        {getIcon()}
      </div>
      <div className="toast-content">
        <p className="toast-message">{message}</p>
      </div>
      <button className="toast-close" onClick={() => {
        setIsExiting(true)
        setTimeout(() => {
          setIsVisible(false)
          onClose()
        }, 300)
      }}>
        <X size={16} />
      </button>
    </div>
  )
}

export default Toast