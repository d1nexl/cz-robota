import { createContext, useState, useContext, useEffect } from 'react'

const SavedJobsContext = createContext()

export function SavedJobsProvider({ children }) {
  const [savedJobs, setSavedJobs] = useState(() => {
    const saved = localStorage.getItem('savedJobs')
    return saved ? JSON.parse(saved) : []
  })

  useEffect(() => {
    localStorage.setItem('savedJobs', JSON.stringify(savedJobs))
  }, [savedJobs])

  const addToSaved = (job) => {
    if (!savedJobs.some(saved => saved.id === job.id)) {
      setSavedJobs([...savedJobs, job])
    }
  }

  const removeFromSaved = (jobId) => {
    setSavedJobs(savedJobs.filter(job => job.id !== jobId))
  }

  const isSaved = (jobId) => {
    return savedJobs.some(job => job.id === jobId)
  }

  const toggleSaved = (job) => {
    if (isSaved(job.id)) {
      removeFromSaved(job.id)
    } else {
      addToSaved(job)
    }
  }

  return (
    <SavedJobsContext.Provider value={{ savedJobs, addToSaved, removeFromSaved, isSaved, toggleSaved }}>
      {children}
    </SavedJobsContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSavedJobs = () => {
  const context = useContext(SavedJobsContext)
  if (!context) {
    throw new Error('useSavedJobs must be used within a SavedJobsProvider')
  }
  return context
}