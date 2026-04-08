// src/components/Auth/RoleSelectionModal.jsx
import { useState } from 'react'
import { Briefcase, Users, Check, Building2, UserCheck } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../ToastContainer'
import './RoleSelectionModal.css'

function RoleSelectionModal({ isOpen, onClose, onRoleSelected }) {
  const { user, updateUserRole, setIsRoleModalOpen } = useAuth()
  const { showToast } = useToast()
  const [selectedRole, setSelectedRole] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen) return null

  const handleRoleSelect = (role) => {
    setSelectedRole(role)
  }

  const handleConfirm = async () => {
    if (!selectedRole) {
      showToast('Будь ласка, оберіть ваш статус', 'error', 2000)
      return
    }

    setIsSubmitting(true)
    
    try {
      await updateUserRole(selectedRole)
      showToast(`Вітаємо! Ви обрали роль: ${selectedRole === 'employer' ? 'Роботодавець' : 'Шукач роботи'}`, 'success', 2000)
      onRoleSelected(selectedRole)
      onClose()
    } catch (error) {
      console.error('Role selection error:', error)
      if (error.message === 'Користувач не авторизований') {
        showToast('Будь ласка, увійдіть в акаунт спочатку', 'error', 3000)
      } else {
        showToast('Сталася помилка, спробуйте пізніше', 'error', 2000)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="role-modal-overlay">
      <div className="role-modal">
        <div className="role-modal-header">
          <h2>Ласкаво просимо! 👋</h2>
          <p>Оберіть ваш статус, щоб ми могли налаштувати платформу для вас</p>
        </div>

        <div className="role-modal-body">
          <div className="role-cards">
            <div 
              className={`role-card ${selectedRole === 'jobseeker' ? 'selected' : ''}`}
              onClick={() => handleRoleSelect('jobseeker')}
            >
              <div className="role-card-icon jobseeker">
                <UserCheck size={32} />
              </div>
              <h3>Шукаю роботу</h3>
              <p>Я шукаю вакансії та хочу знайти роботу своєї мрії</p>
              <div className="role-card-features">
                <span>✓ Перегляд вакансій</span>
                <span>✓ Створення резюме</span>
                <span>✓ Відгуки на вакансії</span>
              </div>
              {selectedRole === 'jobseeker' && (
                <div className="role-card-check">
                  <Check size={20} />
                </div>
              )}
            </div>

            <div 
              className={`role-card ${selectedRole === 'employer' ? 'selected' : ''}`}
              onClick={() => handleRoleSelect('employer')}
            >
              <div className="role-card-icon employer">
                <Building2 size={32} />
              </div>
              <h3>Роботодавець</h3>
              <p>Я шукаю працівників та хочу розмістити вакансії</p>
              <div className="role-card-features">
                <span>✓ Розміщення вакансій</span>
                <span>✓ Перегляд резюме</span>
                <span>✓ Пошук кандидатів</span>
              </div>
              {selectedRole === 'employer' && (
                <div className="role-card-check">
                  <Check size={20} />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="role-modal-footer">
          <button 
            className="role-modal-confirm"
            onClick={handleConfirm}
            disabled={!selectedRole || isSubmitting}
          >
            {isSubmitting ? 'Збереження...' : 'Підтвердити вибір'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default RoleSelectionModal