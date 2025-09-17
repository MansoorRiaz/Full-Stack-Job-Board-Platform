'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { useAuth } from '@/components/auth/AuthProvider'
import { supabase } from '@/lib/supabase'
import { Job, Application } from '@/lib/supabase'
import { toast } from 'react-hot-toast'
import { 
  Briefcase, 
  Users, 
  FileText, 
  Plus, 
  Eye, 
  Edit, 
  Trash2, 
  Calendar,
  Building,
  MapPin,
  DollarSign,
  Clock
} from 'lucide-react'

export default function DashboardPage() {
  const { user, userProfile } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    totalApplications: 0,
    pendingApplications: 0,
  })
  const [recentJobs, setRecentJobs] = useState<Job[]>([])
  const [recentApplications, setRecentApplications] = useState<Application[]>([])

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }
    
    fetchDashboardData()
  }, [user, userProfile])

  const fetchDashboardData = async () => {
    if (!user) {
      console.log('No user found')
      return
    }
    
    if (!userProfile) {
      console.log('No user profile found for user:', user.email)
      return
    }

    console.log('Fetching dashboard data for user:', user.email, 'type:', userProfile.user_type)
    setLoading(true)
    try {
      if (userProfile?.user_type === 'recruiter') {
        await fetchRecruiterData()
      } else if (userProfile?.user_type === 'applicant') {
        await fetchApplicantData()
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const fetchRecruiterData = async () => {
    if (!user) return
    console.log('Fetching recruiter data for user:', user.id)
    
    // Fetch ALL recruiter's jobs (not just 5)
    const { data: allJobs, error: jobsError } = await supabase
      .from('jobs')
      .select('*')
      .eq('recruiter_id', user.id)
      .order('created_at', { ascending: false })

    if (jobsError) {
      console.error('Jobs error:', jobsError)
      throw jobsError
    }

    console.log('Found jobs:', allJobs?.length || 0)

    // Fetch ALL applications for recruiter's jobs
    const jobIds = allJobs?.map(job => job.id) || []
    let allApplications = []
    
    if (jobIds.length > 0) {
      const { data: applications, error: applicationsError } = await supabase
        .from('applications')
        .select(`
          *,
          jobs(title, company),
          users(full_name, email)
        `)
        .in('job_id', jobIds)
        .order('created_at', { ascending: false })

      if (applicationsError) {
        console.error('Applications error:', applicationsError)
        throw applicationsError
      }

      allApplications = applications || []
      console.log('Found applications:', allApplications.length)
    }

    // Calculate comprehensive stats
    const totalJobs = allJobs?.length || 0
    const activeJobs = allJobs?.filter(job => job.is_active).length || 0
    const totalApplications = allApplications.length
    const pendingApplications = allApplications.filter(app => app.status === 'pending').length

    console.log('Recruiter stats:', { totalJobs, activeJobs, totalApplications, pendingApplications })

    setStats({ totalJobs, activeJobs, totalApplications, pendingApplications })
    setRecentJobs(allJobs?.slice(0, 5) || [])
    setRecentApplications(allApplications.slice(0, 5))
  }

  const fetchApplicantData = async () => {
    if (!user) return
    console.log('Fetching applicant data for user:', user.id)
    
    // Fetch user's applications
    console.log('Dashboard: Querying applications with user.id:', user.id)
    
    const { data: applications, error: applicationsError } = await supabase
      .from('applications')
      .select(`
        *,
        jobs(title, company, location, type)
      `)
      .eq('applicant_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5)
    
    console.log('Dashboard: Raw query result:', { applications, applicationsError })

    if (applicationsError) {
      console.error('Error fetching applications:', applicationsError)
      throw applicationsError
    }

    console.log('Found applications:', applications)

    // Calculate stats
    const totalApplications = applications?.length || 0
    const pendingApplications = applications?.filter(app => app.status === 'pending').length || 0

    console.log('Application stats:', { totalApplications, pendingApplications })

    setStats({ totalJobs: 0, activeJobs: 0, totalApplications, pendingApplications })
    setRecentApplications(applications || [])
  }

  const handleDeleteJob = async (jobId: string) => {
    if (!confirm('Are you sure you want to delete this job?')) return

    try {
      const { error } = await supabase
        .from('jobs')
        .delete()
        .eq('id', jobId)

      if (error) throw error

      toast.success('Job deleted successfully')
      fetchDashboardData()
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete job')
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'reviewed': return 'bg-blue-100 text-blue-800'
      case 'shortlisted': return 'bg-green-100 text-green-800'
      case 'rejected': return 'bg-red-100 text-red-800'
      case 'hired': return 'bg-purple-100 text-purple-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-gray-600">
            Welcome back, {userProfile?.full_name}! Here's what's happening with your {userProfile?.user_type === 'recruiter' ? 'job postings' : 'job applications'}.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {userProfile?.user_type === 'recruiter' && (
            <>
              <div className="card">
                <div className="flex items-center">
                  <div className="p-2 bg-primary-100 rounded-lg">
                    <Briefcase className="w-6 h-6 text-primary-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Jobs</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalJobs}</p>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Eye className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Active Jobs</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.activeJobs}</p>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="card">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Applications</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalApplications}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-gray-900">{stats.pendingApplications}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="flex flex-wrap gap-4">
            {userProfile?.user_type === 'recruiter' && (
              <button
                onClick={() => router.push('/jobs/post')}
                className="btn-primary flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Post New Job
              </button>
            )}
            <button
              onClick={() => router.push('/jobs')}
              className="btn-secondary flex items-center gap-2"
            >
              <Briefcase className="w-4 h-4" />
              Browse Jobs
            </button>
            {userProfile?.user_type === 'applicant' && (
              <button
                onClick={() => router.push('/applications')}
                className="btn-secondary flex items-center gap-2"
              >
                <FileText className="w-4 h-4" />
                View All Applications
              </button>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Jobs (Recruiters) */}
          {userProfile?.user_type === 'recruiter' && (
            <div className="card">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Recent Job Postings</h2>
                <button
                  onClick={() => router.push('/jobs')}
                  className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  View All →
                </button>
              </div>
              
              {recentJobs.length > 0 ? (
                <div className="space-y-4">
                  {recentJobs.map((job) => (
                    <div key={job.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-medium text-gray-900">{job.title}</h3>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => router.push(`/jobs/${job.id}`)}
                            className="text-primary-600 hover:text-primary-700 text-sm"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => router.push(`/jobs/${job.id}/edit`)}
                            className="text-gray-600 hover:text-gray-700 text-sm"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteJob(job.id)}
                            className="text-red-600 hover:text-red-700 text-sm"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center text-sm text-gray-600 mb-2">
                        <Building className="w-4 h-4 mr-2" />
                        <span>{job.company}</span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600 mb-2">
                        <MapPin className="w-4 h-4 mr-2" />
                        <span>{job.location}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          job.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {job.is_active ? 'Active' : 'Inactive'}
                        </span>
                        <span className="text-xs text-gray-500">{formatDate(job.created_at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">No jobs posted yet</p>
              )}
            </div>
          )}

          {/* Recent Applications */}
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900">
                {userProfile?.user_type === 'recruiter' ? 'Recent Applications' : 'My Recent Applications'}
              </h2>
              <button
                onClick={() => router.push(userProfile?.user_type === 'recruiter' ? '/applications' : '/applications')}
                className="text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                View All →
              </button>
            </div>
            
            {recentApplications.length > 0 ? (
              <div className="space-y-4">
                {recentApplications.map((application) => (
                  <div key={application.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-medium text-gray-900">
                        {userProfile?.user_type === 'recruiter' 
                          ? (application as any).users?.full_name || 'Unknown Applicant'
                          : (application as any).jobs?.title || 'Unknown Job'
                        }
                      </h3>
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(application.status)}`}>
                        {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
                      </span>
                    </div>
                    
                    {userProfile?.user_type === 'recruiter' ? (
                      <p className="text-sm text-gray-600 mb-2">
                        {(application as any).users?.email || 'No email'}
                      </p>
                    ) : (
                      <div className="text-sm text-gray-600 mb-2">
                        <div className="flex items-center mb-1">
                          <Building className="w-4 h-4 mr-2" />
                          <span>{(application as any).jobs?.company || 'Unknown Company'}</span>
                        </div>
                        <div className="flex items-center">
                          <MapPin className="w-4 h-4 mr-2" />
                          <span>{(application as any).jobs?.location || 'Unknown Location'}</span>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">{formatDate(application.created_at)}</span>
                      <button
                        onClick={() => router.push(`/applications/${application.id}`)}
                        className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                      >
                        View Details →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">
                {userProfile?.user_type === 'recruiter' ? 'No applications yet' : 'No applications submitted yet'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
