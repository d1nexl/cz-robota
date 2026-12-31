import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { fetchRow } from '../../utils/fetchRow';

const GigsContext = createContext();

// null: такої фушки немає. Якщо база не відповіла, кидає помилку
const getGigById = (id) => fetchRow('gigs', '*', id);

export function GigsProvider({ children }) {
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Прострочені не показуємо. Видаляє їх сама база
  const refreshGigs = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: loadError } = await supabase
      .from('gigs')
      .select('*')
      .gte('expires_at', new Date().toISOString())
      .order('is_top', { ascending: false })
      .order('is_vip', { ascending: false })
      .order('created_at', { ascending: false });
    if (loadError) {
      console.error('Gigs load error:', loadError);
      setError(loadError.message);
    } else {
      setGigs(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshGigs();
  }, [refreshGigs]);

  const addGig = useCallback(
    async (gigData) => {
      const { data, error: addError } = await supabase.from('gigs').insert([gigData]).select().single();
      if (addError) throw addError;
      refreshGigs();
      return data;
    },
    [refreshGigs],
  );

  const value = useMemo(
    () => ({ gigs, loading, error, addGig, getGigById, refreshGigs }),
    [gigs, loading, error, addGig, refreshGigs],
  );

  return <GigsContext.Provider value={value}>{children}</GigsContext.Provider>;
}

export const useGigs = () => {
  const context = useContext(GigsContext);
  if (!context) throw new Error('useGigs must be used within GigsProvider');
  return context;
};
