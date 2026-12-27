import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
import { splitSkills } from '../../utils/skills'

const ResumesContext = createContext()

export function ResumesProvider({ children }) {
  const [resumes, setResumes] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchResumes = useCallback(async () => {
    console.log('🟢 FETCH RESUMES FROM DB - STARTED', new Date().toISOString())
    setIsLoading(true)
    setError(null)
    
    try {
      const { data, error } = await supabase
        .from('resumes')
        .select('*')
        .order('created_at', { ascending: false })
      
      if (error) {
        console.error('❌ Supabase error:', error)
        throw error
      }
      
      console.log(`✅ Fetched ${data?.length || 0} resumes from DB`)
      
      if (!data || data.length === 0) {
        setResumes([])
        return
      }
      
      // Імена всіх людей одним запитом, а не окремим для кожного резюме
      const people = [...new Set(data.map((resume) => resume.user_id).filter(Boolean))]
      const { data: profiles } = await supabase.from('profiles').select('id, name').in('id', people)
      const names = new Map((profiles || []).map(({ id, name }) => [id, name]))
      const transformedResumes = data.map((resume) => transformResumeData(resume, names.get(resume.user_id)))
      
      setResumes(transformedResumes)
      console.log('✅ Resumes state updated with', transformedResumes.length, 'items')
      
    } catch (error) {
      console.error('❌ Error fetching resumes:', error)
      setError(error.message)
      setResumes([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  const transformResumeData = (resume, userName) => {
    return {
      id: resume.id,
      title: resume.title,
      name: userName || resume.name,
      city: resume.city,
      salary: resume.salary,
      schedule: resume.schedule,
      experience: resume.experience,
      language: resume.language,
      education: resume.education,
      skills: splitSkills(resume.skills),
      contacts: resume.contacts || [],
      description: resume.description || '',
      isVip: resume.is_vip || false,
      date: resume.date || new Date(resume.created_at).toLocaleDateString('uk-UA'),
      created_at: resume.created_at,
      user_id: resume.user_id,
      userId: resume.user_id,
      userAvatar: null,
      userRating: 4.5
    }
  }

  const addResume = async (resumeData) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) throw new Error('Користувач не авторизований')

      const newResume = {
        title: resumeData.title,
        name: resumeData.name,
        city: resumeData.city,
        salary: resumeData.salary,
        schedule: resumeData.schedule,
        experience: resumeData.experience,
        language: resumeData.language,
        education: resumeData.education,
        skills: resumeData.skills || [],
        contacts: resumeData.contacts || [],
        description: resumeData.description || '',
        is_vip: resumeData.is_vip || false,
        user_id: session.user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      const { data, error } = await supabase
        .from('resumes')
        .insert([newResume])
        .select()
        .single()

      if (error) throw error

      const { data: profile } = await supabase
        .from('profiles')
        .select('name')
        .eq('id', session.user.id)
        .single()

      const transformedResume = transformResumeData(data, profile?.name || session.user.email?.split('@')[0])
      setResumes(prev => [transformedResume, ...prev])
      return transformedResume
    } catch (error) {
      console.error('Error adding resume:', error)
      throw error
    }
  }

  const getResumeById = async (id) => {
  try {
    // Без parseInt
    const localResume = resumes.find(resume => resume.id === id)
    if (localResume) return localResume
    
    const { data, error } = await supabase
      .from('resumes')
      .select('*')
      .eq('id', id)  // id вже рядок
      .single()
    
    if (error) throw error
    if (!data) return null
    
    const { data: profile } = await supabase
      .from('profiles')
      .select('name')
      .eq('id', data.user_id)
      .single()
    
    return transformResumeData(data, profile?.name)
  } catch (error) {
    console.error('Error fetching resume:', error)
    return null
  }
}

  const updateResume = async (id, updates) => {
    try {
      const { data, error } = await supabase
        .from('resumes')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single()

      if (error) throw error

      const { data: profile } = await supabase
        .from('profiles')
        .select('name')
        .eq('id', data.user_id)
        .single()

      const transformedResume = transformResumeData(data, profile?.name)
      setResumes(prev => prev.map(resume => resume.id === id ? transformedResume : resume))
      return transformedResume
    } catch (error) {
      console.error('Error updating resume:', error)
      throw error
    }
  }

  const deleteResume = async (id) => {
    try {
      const { error } = await supabase
        .from('resumes')
        .delete()
        .eq('id', id)

      if (error) throw error

      setResumes(prev => prev.filter(resume => resume.id !== id))
    } catch (error) {
      console.error('Error deleting resume:', error)
      throw error
    }
  }

  // Завантажуємо дані при монтуванні
  useEffect(() => {
    console.log('🟢 ResumesProvider mounted - fetching data from DB')
    fetchResumes()
  }, [fetchResumes])

  return (
    <ResumesContext.Provider value={{
      resumes,
      isLoading,
      error,
      addResume,
      getResumeById,
      updateResume,
      deleteResume,
      fetchResumes,
      refreshResumes: fetchResumes
    }}>
      {children}
    </ResumesContext.Provider>
  )
}

export const useResumes = () => {
  const context = useContext(ResumesContext)
  if (!context) {
    throw new Error('useResumes must be used within a ResumesProvider')
  }
  return context
}