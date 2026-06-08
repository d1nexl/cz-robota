// src/components/contexts/GigsContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';

const GigsContext = createContext();

export const useGigs = () => {
  const context = useContext(GigsContext);
  if (!context) throw new Error('useGigs must be used within GigsProvider');
  return context;
};

export const GigsProvider = ({ children }) => {
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const fetchGigs = useCallback(async () => {
  setLoading(true);
  try {
    const { data, error } = await supabase
      .from('gigs')
      .select('*')
      .gte('expires_at', new Date().toISOString())
      .order('is_top', { ascending: false })  // TOP першими
      .order('is_vip', { ascending: false })  // потім VIP
      .order('created_at', { ascending: false });

    if (error) throw error;
    setGigs(data || []);
  } catch (error) {
    console.error('Error fetching gigs:', error);
  } finally {
    setLoading(false);
  }
}, []);

  useEffect(() => {
    fetchGigs();
  }, [fetchGigs, refreshTrigger]);

  const addGig = async (gigData) => {
  try {
    // Валідація перед відправкою
    if (!gigData.title) throw new Error('Назва обов\'язкова');
    if (!gigData.city) throw new Error('Місто обов\'язкове');
    if (!gigData.salary) throw new Error('Оплата обов\'язкова');
    if (!gigData.start_date) throw new Error('Дата початку обов\'язкова');
    if (!gigData.end_date) throw new Error('Дата завершення обов\'язкова');
    if (!gigData.user_id) throw new Error('Користувач не визначений');
    
    const { data, error } = await supabase
      .from('gigs')
      .insert([gigData])
      .select()
      .single();

    if (error) {
      console.error('Supabase error:', error);
      throw new Error(error.message);
    }
    
    setRefreshTrigger(prev => prev + 1);
    return data;
  } catch (error) {
    console.error('Error adding gig:', error);
    throw error;
  }
};


  const getGigById = useCallback(async (id) => {
  try {
    const { data, error } = await supabase
      .from('gigs')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    console.log('✅ Gig fetched:', { id: data.id, title: data.title, is_top: data.is_top });
    return data;
  } catch (error) {
    console.error('Error fetching gig:', error);
    return null;
  }
}, []);

  const deleteExpiredGigs = useCallback(async () => {
    try {
      const { error } = await supabase
        .from('gigs')
        .delete()
        .lt('expires_at', new Date().toISOString());

      if (error) throw error;
      setRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error deleting expired gigs:', error);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      deleteExpiredGigs();
    }, 60 * 60 * 1000);

    return () => clearInterval(interval);
  }, [deleteExpiredGigs]);

  return (
    <GigsContext.Provider value={{ gigs, loading, addGig, getGigById, refreshGigs: () => setRefreshTrigger(prev => prev + 1) }}>
      {children}
    </GigsContext.Provider>
  );
};