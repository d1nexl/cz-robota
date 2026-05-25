// src/components/ResetPasswordPage.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import ResetPasswordModal from './ResetPasswordModal';

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(true);

  useEffect(() => {
    // Перевіряємо, чи є активна сесія recovery
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      // Якщо користувач не авторизований або це не recovery - редірект
      if (!session) {
        navigate('/');
      }
    };

    checkSession();
  }, [navigate]);

  const handleClose = () => {
    setIsModalOpen(false);
    navigate('/');
  };

  return <ResetPasswordModal isOpen={isModalOpen} onClose={handleClose} />;
}

export default ResetPasswordPage;
