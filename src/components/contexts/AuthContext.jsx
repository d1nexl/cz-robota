import { createContext, useState, useContext, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';

const hasRole = (profile) => Boolean(profile?.role_selected || profile?.role);

const fromSession = (account) => ({
  id: account.id,
  email: account.email,
  name: account.user_metadata?.name || account.email?.split('@')[0],
  role: null,
  role_selected: false,
  isNew: false,
});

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

  const userRef = useRef(user);
  const initDoneRef = useRef(false);

  const updatePresence = async (userId, isOnline) => {
    if (!userId) return;
    const { error } = await supabase
      .from('profiles')
      .update({ is_online: isOnline, last_seen: new Date().toISOString() })
      .eq('id', userId);
    if (error) console.error('Presence update error:', error);
  };

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Людина на сайті. Один раз на вхід, а не з кожної події
  useEffect(() => {
    updatePresence(user?.id, true);
  }, [user?.id]);

  // Ім'я й роль лежать у профілі, а не в даних входу
  useEffect(() => {
    if (!user?.id) return undefined;
    let cancelled = false;

    supabase
      .from('profiles')
      .select('name, role, role_selected, is_verified_employer')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data: profile, error }) => {
        if (cancelled) return;
        if (error) {
          console.error('Profile fetch error:', error);
          return;
        }
        setUser(
          (prev) =>
            prev && {
              ...prev,
              role: profile?.role || null,
              role_selected: hasRole(profile),
              isNew: !hasRole(profile),
              name: profile?.name || prev.name || 'Користувач',
              isVerifiedEmployer: Boolean(profile?.is_verified_employer),
            },
        );
        setIsRoleModalOpen(Boolean(profile) && !hasRole(profile));
      });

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
          setUser((prev) => (prev?.id === session.user.id ? prev : fromSession(session.user)));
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
      if (event === 'SIGNED_IN' && session?.user) {
        // Ця подія приходить і тоді, коли людина просто повернулась на вкладку.
        // Тоді нічого не чіпаємо, інакше ім'я з профілю змінилось би на старе
        if (userRef.current?.id === session.user.id) return;

        setUser(fromSession(session.user));

        setIsLoginOpen(false);
        setIsRegisterOpen(false);
        finishLoading();
      } else if (event === 'SIGNED_OUT') {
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

  const login = async (email, password) => {
    setIsAuthActionLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) throw error;

      return data.user;
    } catch (error) {
      console.error('Login error:', error.message);
      throw new Error(error.message);
    } finally {
      setIsAuthActionLoading(false);
    }
  };

  const register = async (name, email, password) => {
    setIsAuthActionLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name },
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Registration error:', error.message);
      throw new Error(error.message);
    } finally {
      setIsAuthActionLoading(false);
    }
  };

  const updateUserRole = async (role) => {
    setIsAuthActionLoading(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        throw new Error('Користувач не авторизований');
      }

      // Міняємо лише роль. Повний запис потрібен тільки тоді, коли профілю ще немає:
      // інакше ім'я з профілю стало б таким, як при реєстрації
      const patch = { role, role_selected: true };
      const { data: updated, error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', session.user.id)
        .select('id');
      if (error) throw error;
      if (!updated.length) {
        const { id, email, name } = fromSession(session.user);
        const { error: insertError } = await supabase.from('profiles').insert({ id, email, name, ...patch });
        if (insertError) throw insertError;
      }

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
    if (user?.id) {
      await updatePresence(user.id, false);
    }

    await supabase.auth.signOut();
  };

  // Зміни профілю одразу в шапці й меню, без перезавантаження сторінки
  const patchUser = (patch) => setUser((prev) => (prev ? { ...prev, ...patch } : prev));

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
