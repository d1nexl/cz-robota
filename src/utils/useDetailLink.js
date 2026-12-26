import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

// Вакансії, фушки й резюме відкриваються панеллю поверх поточної сторінки.
// У стані переходу зберігаємо, що лишилось під панеллю і скільки кроків до неї.
export function useDetailLink(to) {
  const location = useLocation();
  const navigate = useNavigate();

  const background = location.state?.backgroundLocation;
  const state = {
    backgroundLocation: background || {
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
      key: location.key,
      state: null,
    },
    depth: (background ? location.state.depth || 0 : 0) + 1,
  };

  return { state, open: () => navigate(to, { state }) };
}

// «Назад»: на попередню сторінку сайту, а для прямого заходу на головну
export function useGoBack() {
  const navigate = useNavigate();
  return useCallback(() => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/');
  }, [navigate]);
}
