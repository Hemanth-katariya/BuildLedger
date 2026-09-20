// frontend/src/context/ProjectContext.jsx
import { createContext, useContext, useState, useCallback } from 'react'
import { projectsApi } from '../utils/api'
import { trackEvent } from '../utils/analytics'                        

const ProjectContext = createContext(null)

export function ProjectProvider({ children }) {
  const [projects, setProjects] = useState([])
  const [currentProject, setCurrentProject] = useState(null)
  const [loadingProjects, setLoadingProjects] = useState(false)

  const fetchProjects = useCallback(async (params) => {
    setLoadingProjects(true)
    try {
      const res = await projectsApi.list(params)
      setProjects(res.data.projects)
      return res.data.projects
    } finally {
      setLoadingProjects(false)
    }
  }, [])

  const fetchProject = useCallback(async (id) => {
    const res = await projectsApi.get(id)
    setCurrentProject({ ...res.data.project, memberRole: res.data.role })
    return res.data
  }, [])

  const createProject = async (data) => {
    const res = await projectsApi.create(data)
    trackEvent('create_project', { currency: data.currency || 'INR' }) 
    setProjects(prev => [{ ...res.data.project, totalSpent: 0 }, ...prev])
    return res.data.project
  }

  const updateProject = async (id, data) => {
    const res = await projectsApi.update(id, data)
    setProjects(prev => prev.map(p => p._id === id ? { ...p, ...res.data.project } : p))
    setCurrentProject(prev => prev?._id === id ? { ...prev, ...res.data.project } : prev)
    return res.data.project
  }

  const joinProject = async (inviteCode) => {
    const res = await projectsApi.join(inviteCode)
    // Gated projects (requireJoinApproval) don't add a member immediately —
    // the request is queued and there's no project to show yet.
    if (res.data.status === 'pending') {
      return { pending: true, message: res.data.message }
    }
    trackEvent('join_project')
    setProjects(prev => [{ ...res.data.project, totalSpent: 0 }, ...prev])
    return { pending: false, project: res.data.project }
  }

  const unarchiveProject = async (id, params) => {
    await projectsApi.unarchive(id)
    return fetchProjects(params)
  }

  return (
    <ProjectContext.Provider value={{
      projects, currentProject, loadingProjects,
      fetchProjects, fetchProject, createProject, updateProject, joinProject, unarchiveProject,
      setCurrentProject,
    }}>
      {children}
    </ProjectContext.Provider>
  )
}

export const useProjects = () => useContext(ProjectContext)
