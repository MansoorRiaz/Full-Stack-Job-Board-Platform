'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { useAuth } from '@/components/auth/AuthProvider'
import { supabase } from '@/lib/supabase'
import { toast } from 'react-hot-toast'
import { FileText, Building, MapPin, Calendar, Eye } from 'lucide-react'

interface Application {
  id: string
  job_id: string
  applicant_id: string
  resume_url: string
  cover_letter: string | null
  status: string
  created_at: string
  job?: {
    title: string
    company: string
    location: string
    type: string
  }
}

export default function ApplicationsPage() {
  const router = useRouter()
  const { user, userProfile, loading: authLoading } = useAuth()
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (authLoading) return
    
    if (!user) {
      router.push('/auth/login')
      return
    }
    
    fetchApplications()
  }, [user, authLoading])

  const fetchApplications = async () => {
    if (!user) return

    setLoading(true)
    try {
      console.log('Fetching applications for user:', user.id)
      
      // Simple query without complex joins
      const { data: apps, error: appsError } = await supabase
        .from('applications')
        .select('*')
        .eq('applicant_id', user.id)
        .order('created_at', { ascending: false })

      if (appsError) {
        console.error('Applications error:', appsError)
        toast.error('Failed to load applications')
        return
      }

      console.log('Found applications:', apps)

      // Fetch job details for each application
      const applicationsWithJobs = await Promise.all(
        (apps || []).map(async (app) => {
          const { data: job, error: jobError } = await supabase
            .from('jobs')
            .select('title, company, location, type')
            .eq('id', app.job_id)
            .single()

          if (jobError) {
            console.error('Job fetch error:', jobError)
          }

          return { ...app, job: job || undefined }
        })
      )

      setApplications(applicationsWithJobs)
    } catch (error) {
      console.error('Error fetching applications:', error)
      toast.error('Failed to load applications')
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', { 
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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Applications</h1>
          <p className="text-gray-600">Track the status of your job applications</p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading applications...</p>
          </div>
        ) : applications.length > 0 ? (
          <div className="space-y-4">
            {applications.map((application) => (
              <div key={application.id} className="bg-white p-6 rounded-lg shadow">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      {application.job?.title || 'Job Title Not Found'}
                    </h3>
                    
                    <div className="flex items-center text-gray-600 mb-2">
                      <Building className="w-4 h-4 mr-2" />
                      <span>{application.job?.company || 'Company Not Found'}</span>
                    </div>
                    
                    <div className="flex items-center text-gray-600 mb-2">
                      <MapPin className="w-4 h-4 mr-2" />
                      <span>{application.job?.location || 'Location Not Found'}</span>
                    </div>

                    <div className="flex items-center text-gray-500 text-sm">
                      <Calendar className="w-4 h-4 mr-2" />
                      <span>Applied {formatDate(application.created_at)}</span>
                    </div>
                  </div>

                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(application.status)}`}>
                    {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
                  </span>
                </div>

                {application.cover_letter && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Cover Letter</h4>
                    <p className="text-gray-600 text-sm line-clamp-3">
                      {application.cover_letter}
                    </p>
                  </div>
                )}

                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => router.push(`/jobs/${application.job_id}`)}
                    className="bg-primary-600 text-white px-4 py-2 rounded hover:bg-primary-700 flex items-center gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    View Job
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-gray-900 mb-2">No applications found</h3>
            <p className="text-gray-600 mb-4">
              You haven't applied to any jobs yet.
            </p>
            <button
              onClick={() => router.push('/jobs')}
              className="bg-primary-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-700"
            >
              Browse Jobs
            </button>
          </div>
        )}
      </div>
    </div>
  )
}