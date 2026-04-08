import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../ToastContainer'
import { Mail, Phone, X, ChevronDown } from 'lucide-react'
import './AuthModal.css'

const COUNTRIES = [
  { code: '+420', name: 'Чехія', flagCode: 'cz', prefix: '420' },
  { code: '+380', name: 'Україна', flagCode: 'ua', prefix: '380' },
]

function LoginModal() {
  const { isLoginOpen, setIsLoginOpen, setIsRegisterOpen, login, isAuthActionLoading } = useAuth()
  const { showToast } = useToast()
  const [identifier, setIdentifier] = useState('')
  const [identifierType, setIdentifierType] = useState('email')
  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES[0])
  const [showCountryDropdown, setShowCountryDropdown] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (isLoginOpen) {
      document.body.style.overflow = 'hidden'
      setError('')
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isLoginOpen])

  if (!isLoginOpen) return null

  const handleSubmit = async (e) => {
  e.preventDefault()
  setError('')
  
  console.log('🔐 LoginModal: Початок входу')
  console.log('  - identifier:', identifier)
  console.log('  - identifierType:', identifierType)
  console.log('  - password length:', password?.length)
  
  if (!identifier || !password) {
    console.log('❌ LoginModal: Порожні поля')
    setError('Будь ласка, заповніть всі поля')
    showToast('Будь ласка, заповніть всі поля', 'warning', 3000)
    return
  }
  
  let finalIdentifier = identifier
  if (identifierType === 'phone') {
    finalIdentifier = `${selectedCountry.code}${identifier}`
  }
  
  console.log('  - finalIdentifier:', finalIdentifier)
  console.log('🔄 LoginModal: Виклик login()...')
  
  try {
    const result = await login(finalIdentifier, password)
    console.log('✅ LoginModal: Вхід успішний!', result)
    showToast(`Вітаємо! Ви успішно увійшли`, 'success', 5000)
    setIdentifier('')
    setPassword('')
  } catch (err) {
    console.log('❌ LoginModal: Помилка входу:', err)
    console.log('  - message:', err.message)
    
    let errorMessage = ''
    if (err.message.includes('Invalid login')) {
      errorMessage = 'Невірний email/телефон або пароль'
    } else if (err.message.includes('Email not confirmed')) {
      errorMessage = 'Будь ласка, підтвердіть email перед входом'
    } else {
      errorMessage = err.message
    }
    
    setError(errorMessage)
    showToast(errorMessage, 'error', 4000)
  }
}

  const handleSwitchToRegister = () => {
    console.log('🔄 LoginModal: Перехід до реєстрації')
    setIsLoginOpen(false)
    setIsRegisterOpen(true)
  }

  return (
    <div className="auth-overlay">
      <div className="auth-modal">
        <div className="auth-header">
          <h2>Вхід</h2>
          <button className="auth-close" onClick={() => {
            console.log('❌ LoginModal: Закриття модалки')
            setIsLoginOpen(false)
          }}>
            <X size={20} />
          </button>
        </div>

        <div className="auth-body">
          <form onSubmit={handleSubmit} className="auth-form">
            {error && <div className="auth-error">{error}</div>}
            
            <div className="contact-type-toggle">
              <button
                type="button"
                className={`contact-type-btn ${identifierType === 'email' ? 'active' : ''}`}
                onClick={() => {
                  console.log('🔄 LoginModal: Змінено тип на email')
                  setIdentifierType('email')
                  setIdentifier('')
                }}
              >
                <Mail size={16} />
                <span>Email</span>
              </button>
              <button
                type="button"
                className={`contact-type-btn ${identifierType === 'phone' ? 'active' : ''}`}
                onClick={() => {
                  console.log('🔄 LoginModal: Змінено тип на телефон')
                  setIdentifierType('phone')
                  setIdentifier('')
                }}
              >
                <Phone size={16} />
                <span>Телефон</span>
              </button>
            </div>

            <div className="form-group">
              <label>{identifierType === 'email' ? 'Email' : 'Номер телефону'}</label>
              
              {identifierType === 'phone' ? (
                <div className="phone-input-wrapper">
                  <div className="country-selector">
                    <button 
                      type="button"
                      className="country-btn"
                      onClick={() => setShowCountryDropdown(!showCountryDropdown)}
                    >
                      <span className={`fi fi-${selectedCountry.flagCode} country-flag-icon`}></span>
                      <span className="country-code">{selectedCountry.code}</span>
                      <ChevronDown size={12} />
                    </button>
                    
                    {showCountryDropdown && (
                      <div className="country-dropdown">
                        {COUNTRIES.map((country) => (
                          <button
                            key={country.code}
                            type="button"
                            className="country-option"
                            onClick={() => {
                              console.log('🔄 LoginModal: Вибрано країну', country.code)
                              setSelectedCountry(country)
                              setShowCountryDropdown(false)
                            }}
                          >
                            <span className={`fi fi-${country.flagCode} country-flag-icon`}></span>
                            <span className="country-name">{country.name}</span>
                            <span className="country-code">{country.code}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <input
                    type="tel"
                    placeholder="123456789"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value.replace(/\D/g, ''))}
                    required
                  />
                </div>
              ) : (
                <input
                  type="email"
                  placeholder="example@email.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              )}
            </div>

            <div className="form-group">
              <label>Пароль</label>
              <input
                type="password"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="auth-btn auth-btn-primary" disabled={isAuthActionLoading}>
  {isAuthActionLoading ? <span className="auth-loader" /> : null}
  {isAuthActionLoading ? 'Вхід...' : 'Увійти'}
</button>
          </form>

          <div className="auth-footer">
            Немає акаунту?{' '}
            <button onClick={handleSwitchToRegister}>
              Зареєструватися
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginModal