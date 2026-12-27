import { createContext, useState, useContext, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';

const hasRole = (profile) => Boolean(profile?.role_selected || profile?.role);

const AuthContext = createContext();

// Функція з таймаутом
const withTimeout = (promise, ms, timeoutMessage) => {
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(
      () => reject(new Error(timeoutMessage || `Timeout after ${ms}ms`)),
      ms,
    );
  });
  return Promise.race([promise, timeoutPromise]);
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true); // тільки для стартової ініціалізації auth
  const [isAuthActionLoading, setIsAuthActionLoading] = useState(false); // для login/register/update role
  // const [showEmailConfirmationMessage, setShowEmailConfirmationMessage] =
  //   useState(false);
  // const [lastRegisteredEmail, setLastRegisteredEmail] = useState("");

  const userRef = useRef(user);
  const initDoneRef = useRef(false);

  const updatePresence = async (userId, isOnline) => {
    if (!userId) return;

    try {
      const payload = isOnline
        ? {
            is_online: true,
            last_seen: new Date().toISOString(),
          }
        : {
            is_online: false,
            last_seen: new Date().toISOString(),
          };

      const { error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', userId);

      if (error) {
        console.error('Presence update error:', error);
      }
    } catch (err) {
      console.error('Presence update failed:', err);
    }
  };

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const fetchUserProfile = async (authUser, source = 'unknown') => {
  console.log(`📋 [fetchUserProfile] (source: ${source}) for:`, authUser?.email);
  if (!authUser) return null;

  try {
    const { data: profile, error } = await withTimeout(
      supabase.from('profiles').select('*').eq('id', authUser.id).single(),
      5000,
      'Profile fetch timeout',
    );

    if (error && error.code !== 'PGRST116') {
      console.error('Profile fetch error:', error);
    }

    const userData = {
      id: authUser.id,
      email: authUser.email,
      name: profile?.name || authUser.user_metadata?.name || authUser.email?.split('@')[0],
      role: profile?.role || null,
      role_selected: hasRole(profile),
      isNew: !hasRole(profile),
      isVerifiedEmployer: profile?.is_verified_employer || false, // <-- ДОДАНО
    };

    setUser(userData);
    console.log('✅ User set:', userData.email, 'role:', userData.role, 'verified:', userData.isVerifiedEmployer);

    if (profile?.id && !hasRole(profile)) {
      setIsRoleModalOpen(true);
    }

    return userData;
  } catch (err) {
    console.warn('⚠️ Profile fetch failed, using auth data only:', err.message);
    const basicUserData = {
      id: authUser.id,
      email: authUser.email,
      name: authUser.user_metadata?.name || authUser.email?.split('@')[0],
      role: null,
      role_selected: false,
      isNew: true,
      isVerifiedEmployer: false, // <-- ДОДАНО
    };
    setUser(basicUserData);
    return basicUserData;
  }
};

// --- ОНОВЛЮЄМО ефект, який завантажує профіль після логіну ---
useEffect(() => {
  if (!user?.id) return;

  let cancelled = false;

  const loadProfile = async () => {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (cancelled) return;

      if (error && error.code !== 'PGRST116') {
        console.error('Profile fetch error:', error);
        return;
      }

      setUser((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          role: profile?.role || null,
          role_selected: hasRole(profile),
          isNew: !hasRole(profile),
          name: profile?.name || prev?.name || prev?.email?.split('@')[0] || 'Користувач',
          isVerifiedEmployer: profile?.is_verified_employer || false, // <-- ДОДАНО
        };
      });

      if (profile?.id && !hasRole(profile)) {
        setIsRoleModalOpen(true);
      } else {
        setIsRoleModalOpen(false);
      }
    } catch (err) {
      console.error('Profile load failed:', err);
    }
  };

  loadProfile();

  return () => {
    cancelled = true;
  };
}, [user?.id]);

  useEffect(() => {
    let isMounted = true;

    const finishLoading = () => {
      if (isMounted) setIsLoading(false);
    };

    const initAuth = async () => {
      if (initDoneRef.current) return;
      initDoneRef.current = true;

      try {
        const {
          data: { session },
        } = await withTimeout(
          supabase.auth.getSession(),
          5000,
          'getSession timeout',
        );

        if (session?.user && isMounted) {
          setUser({
            id: session.user.id,
            email: session.user.email,
            name:
              session.user.user_metadata?.name ||
              session.user.email?.split('@')[0],
            role: null,
            role_selected: false,
            isNew: false,
          });
        }
      } catch (err) {
        console.error('❌ Auth init error/timeout:', err.message);
      } finally {
        finishLoading();
      }
    };

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      console.log(
        `🔔 Auth event: ${event}, user: ${session?.user?.email || 'none'}`,
      );

      if (event === 'SIGNED_IN' && session?.user) {
        setUser((prev) => ({
          ...prev,
          id: session.user.id,
          email: session.user.email,
          name:
            session.user.user_metadata?.name ||
            session.user.email?.split('@')[0],
        }));

        updatePresence(session.user.id, true);

        setIsLoginOpen(false);
        setIsRegisterOpen(false);
        finishLoading();
      } else if (event === 'SIGNED_OUT') {
        if (userRef.current?.id) {
          updatePresence(userRef.current.id, false);
        }

        setUser(null);
        setIsRoleModalOpen(false);
        finishLoading();
      }
    });

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    let cancelled = false;

    const loadProfile = async () => {
      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (cancelled) return;

        if (error && error.code !== 'PGRST116') {
          console.error('Profile fetch error:', error);
          return;
        }

        setUser((prev) => {
          if (!prev) return prev;

          return {
            ...prev,
            role: profile?.role || null,
            role_selected: hasRole(profile),
            isNew: !hasRole(profile),
            name:
              profile?.name ||
              prev?.name ||
              prev?.email?.split('@')[0] ||
              'Користувач',
          };
        });

        if (profile?.id && !hasRole(profile)) {
          setIsRoleModalOpen(true);
        } else {
          setIsRoleModalOpen(false);
        }
      } catch (err) {
        console.error('Profile load failed:', err);
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const login = async (identifier, password) => {
    console.log('🔐 LOGIN ATTEMPT');
    setIsAuthActionLoading(true);

    try {
      let email = identifier;

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      console.log('✅ Login successful');
      return data.user;
    } catch (error) {
      console.error('Login error:', error.message);
      throw new Error(error.message);
    } finally {
      setIsAuthActionLoading(false);
    }
  };

  const register = async (
    name,
    identifier,
    countryCode,
    password,
    identifierType = 'email',
  ) => {
    console.log('📝 REGISTER ATTEMPT');
    setIsAuthActionLoading(true);

    try {
      let email = identifier;
      if (identifierType === 'phone') {
        const cleanPhone = identifier.replace(/\D/g, '');
        email = `${countryCode?.replace('+', '')}${cleanPhone}@phone.local`;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name },
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) throw error;

      console.log('✅ Registration successful');
      return data;
    } catch (error) {
      console.error('Registration error:', error.message);
      throw new Error(error.message);
    } finally {
      setIsAuthActionLoading(false);
    }
  };

  const updateUserRole = async (role) => {
    console.log('🎭 UPDATE USER ROLE:', role);
    setIsAuthActionLoading(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        throw new Error('Користувач не авторизований');
      }

      const { error } = await supabase.from('profiles').upsert({
        id: session.user.id,
        email: session.user.email,
        role: role,
        role_selected: true,
        name:
          session.user.user_metadata?.name || session.user.email?.split('@')[0],
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;

      setUser((prev) => ({
        ...prev,
        role: role,
        role_selected: true,
        isNew: false,
      }));

      setIsRoleModalOpen(false);
      return true;
    } catch (error) {
      console.error('Error updating role:', error);
      throw error;
    } finally {
      setIsAuthActionLoading(false);
    }
  };

  // Хто дає вакансію, той роботодавець. Ставимо самі, якщо людина ще нічого не вибрала:
  // запитання про роль можна закрити, і тоді профіль лишався б «Шукаю роботу»
  const markEmployer = async () => {
    if (!user?.id || user.role) return;
    const { data, error } = await supabase
      .from('profiles')
      .update({ role: 'employer', role_selected: true })
      .eq('id', user.id)
      .is('role', null)
      .select('id');
    if (error) {
      console.error('Role update error:', error);
      return;
    }
    if (data?.length) patchUser({ role: 'employer', role_selected: true, isNew: false });
    setIsRoleModalOpen(false);
  };

  const logout = async () => {
    console.log('🚪 LOGOUT');

    if (user?.id) {
      await updatePresence(user.id, false);
    }

    await supabase.auth.signOut();
  };

  // Зміни профілю одразу в шапці й меню, без перезавантаження сторінки
  const patchUser = (patch) => setUser((prev) => (prev ? { ...prev, ...patch } : prev));

  const getUserRole = () => user?.role || null;

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!userRef.current?.id) return;

      const url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/profiles?id=eq.${userRef.current.id}`;

      const body = JSON.stringify({
        is_online: false,
        last_seen: new Date().toISOString(),
      });

      navigator.sendBeacon?.(
        url,
        new Blob([body], {
          type: 'application/json',
        }),
      );
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const updatePassword = async (newPassword) => {
    setIsAuthActionLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error updating password:', error);
      throw error;
    } finally {
      setIsAuthActionLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        currentUser: user,
        isLoginOpen,
        isRegisterOpen,
        isRoleModalOpen,
        isLoading,
        isAuthActionLoading,
        setIsLoginOpen,
        setIsRegisterOpen,
        setIsRoleModalOpen,
        login,
        register,
        logout,
        markEmployer,
        updateUserRole,
        patchUser,
        getUserRole,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
