'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { useAuth } from '@/components/auth/AuthProvider'
import { supabase } from '@/lib/supabase'
import { toast } from 'react-hot-toast'
import { 
  FileText, 
  Building, 
  MapPin, 
  Calendar, 
  User,
  Download,
  Filter,
  Search,
  CheckCircle,
  XCircle,
  Eye,
  Clock
} from 'lucide-react'

interface Application {
  id: string
  job_id: string
  applicant_id: string
  resume_url: string
  cover_letter: string | null
  status: string
  created_at: string
  jobs?: {
    title: string
    company: string
    location: string
    type: string
  }
  users?: {
    full_name: string
    email: string
  }
}

export default function RecruiterApplicationsPage() {
  const router = useRouter()
  const { user, userProfile, loading: authLoading } = useAuth()
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [jobFilter, setJobFilter] = useState<string>('all')
  const [jobs, setJobs] = useState<any[]>([])

  useEffect(() => {
    if (authLoading) return
    
    if (!user || userProfile?.user_type !== 'recruiter') {
      router.push('/auth/login')
      return
    }
    
    fetchRecruiterJobs()
    fetchApplications()
  }, [user, userProfile, authLoading, searchTerm, statusFilter, jobFilter])

  const fetchRecruiterJobs = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('id, title, company')
        .eq('recruiter_id', user.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (error) throw error
      setJobs(data || [])
    } catch (error) {
      console.error('Error fetching jobs:', error)
    }
  }

  const fetchApplications = async () => {
    if (!user) return

    setLoading(true)
    try {
      console.log('Fetching applications for recruiter:', user.id)
      
      // Get all job IDs for this recruiter
      const { data: recruiterJobs, error: jobsError } = await supabase
        .from('jobs')
        .select('id')
        .eq('recruiter_id', user.id)

      if (jobsError) throw jobsError

      const jobIds = recruiterJobs?.map(job => job.id) || []
      
      if (jobIds.length === 0) {
        setApplications([])
        return
      }

      // Build query for applications
      console.log('Fetching applications for job IDs:', jobIds)
      
      let query = supabase
        .from('applications')
        .select(`
          *,
          jobs(title, company, location, type),
          users(full_name, email)
        `)
        .in('job_id', jobIds)

      // Apply filters
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter)
      }

      if (jobFilter !== 'all') {
        query = query.eq('job_id', jobFilter)
      }

      if (searchTerm) {
        // This is a simplified search - in production you'd want better search
        query = query.or(`users.full_name.ilike.%${searchTerm}%,users.email.ilike.%${searchTerm}%`)
      }

      const { data, error } = await query
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Applications query error:', error)
        throw error
      }

      console.log('Found applications:', data?.length || 0)
      console.log('Sample application data:', data?.[0])
      setApplications(data || [])
    } catch (error) {
      console.error('Error fetching applications:', error)
      toast.error('Failed to load applications')
    } finally {
      setLoading(false)
    }
  }

  const updateApplicationStatus = async (applicationId: string, newStatus: string) => {
    try {
      console.log('Updating application status:', applicationId, 'to', newStatus)
      
      const { data, error } = await supabase
        .from('applications')
        .update({ status: newStatus })
        .eq('id', applicationId)
        .select()

      if (error) {
        console.error('Status update error:', error)
        throw error
      }

      console.log('Status update successful:', data)
      toast.success(`Application status updated to ${newStatus}`)
      
      // Refresh applications
      await fetchApplications()
    } catch (error: any) {
      console.error('Error updating status:', error)
      toast.error('Failed to update status: ' + error.message)
    }
  }

  const downloadResume = (resumeUrl: string, applicantName: string) => {
    const link = document.createElement('a')
    link.href = resumeUrl
    link.download = `resume-${applicantName.replace(/\s+/g, '-')}.pdf`
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    })
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading applications...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!user || userProfile?.user_type !== 'recruiter') {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Applications Received</h1>
          <p className="text-gray-600">Manage applications for your job postings</p>
        </div>

        {/* Filters */}
        <div className="bg-white p-6 rounded-lg shadow mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Applicants
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name or email"
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="reviewed">Reviewed</option>
                <option value="shortlisted">Shortlisted</option>
                <option value="rejected">Rejected</option>
                <option value="hired">Hired</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Position
              </label>
              <select
                value={jobFilter}
                onChange={(e) => setJobFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="all">All Jobs</option>
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => {
                  setSearchTerm('')
                  setStatusFilter('all')
                  setJobFilter('all')
                }}
                className="w-full bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700"
              >
                Clear Filters
              </button>
            </div>
          </div>

          <div className="mt-4 text-sm text-gray-600">
            Showing {applications.length} application{applications.length !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Debug Info */}
        {applications.length > 0 && (
          <div className="bg-yellow-50 p-4 rounded-lg mb-4">
            <p className="text-sm text-yellow-800">
              Debug: Found {applications.length} applications. 
              Sample data: {JSON.stringify(applications[0], null, 2).substring(0, 200)}...
            </p>
          </div>
        )}

        {/* Applications List */}
        {applications.length > 0 ? (
          <div className="space-y-4">
            {applications.map((application) => (
              <div key={application.id} className="bg-white p-6 rounded-lg shadow">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                  {/* Applicant Info */}
                  <div className="lg:col-span-2">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">
                          {application.users?.full_name || 'Unknown Applicant'}
                        </h3>
                        <p className="text-gray-600 text-sm">{application.users?.email || 'No email available'}</p>
                        
                        <div className="mt-2">
                          <span className="text-sm font-medium text-gray-700">Applied for: </span>
                          <span className="text-sm text-gray-900">{application.jobs?.title}</span>
                        </div>
                        
                        <div className="flex items-center text-gray-500 text-sm mt-1">
                          <Calendar className="w-4 h-4 mr-1" />
                          <span>Applied {formatDate(application.created_at)}</span>
                        </div>
                      </div>

                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(application.status)}`}>
                        {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
                      </span>
                    </div>

                    {application.cover_letter && (
                      <div className="mt-4">
                        <h4 className="text-sm font-medium text-gray-900 mb-2">Cover Letter</h4>
                        <p className="text-gray-600 text-sm line-clamp-3">
                          {application.cover_letter}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="lg:col-span-2 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Update Status
                      </label>
                      <select
                        value={application.status}
                        onChange={(e) => updateApplicationStatus(application.id, e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                      >
                        <option value="pending">Pending</option>
                        <option value="reviewed">Reviewed</option>
                        <option value="shortlisted">Shortlisted</option>
                        <option value="rejected">Rejected</option>
                        <option value="hired">Hired</option>
                      </select>
                    </div>

                    <div className="flex space-x-3">
                      <button
                        onClick={() => downloadResume(application.resume_url, application.users?.full_name || 'applicant')}
                        className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 flex items-center justify-center gap-2"
                      >
                        <Download className="w-4 h-4" />
                        Download Resume
                      </button>
                      
                      <button
                        onClick={() => router.push(`/jobs/${application.job_id}`)}
                        className="flex-1 bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 flex items-center justify-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        View Job
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-gray-900 mb-2">No applications found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || statusFilter !== 'all' || jobFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'No applications have been submitted to your job postings yet'
              }
            </p>
            {searchTerm || statusFilter !== 'all' || jobFilter !== 'all' ? (
              <button
                onClick={() => {
                  setSearchTerm('')
                  setStatusFilter('all')
                  setJobFilter('all')
                }}
                className="bg-primary-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-700"
              >
                Clear Filters
              </button>
            ) : (
              <button
                onClick={() => router.push('/jobs/post')}
                className="bg-primary-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-700"
              >
                Post Your First Job
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
