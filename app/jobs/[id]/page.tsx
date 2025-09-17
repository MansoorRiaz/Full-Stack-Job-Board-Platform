'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { useAuth } from '@/components/auth/AuthProvider'
import { supabase } from '@/lib/supabase'
import { Job } from '@/lib/supabase'
import { toast } from 'react-hot-toast'
import { 
  Building, 
  MapPin, 
  DollarSign, 
  Clock, 
  Calendar,
  FileText,
  CheckCircle,
  ArrowLeft,
  ExternalLink
} from 'lucide-react'
import { formatDate, formatSalary, getStatusColor } from '@/lib/utils'

export default function JobDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { user, userProfile, loading: authLoading } = useAuth()
  const [job, setJob] = useState<Job | null>(null)
  const [loading, setLoading] = useState(true)
  const [applying, setApplying] = useState(false)
  const [hasApplied, setHasApplied] = useState(false)
  const [applicationStatus, setApplicationStatus] = useState<string>('')

  const jobId = params.id as string

  useEffect(() => {
    fetchJobDetails()
    if (user && userProfile?.user_type === 'applicant') {
      checkApplicationStatus()
    }
  }, [jobId, user, userProfile])

  const fetchJobDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', jobId)
        .eq('is_active', true)
        .single()

      if (error) throw error
      setJob(data)
    } catch (error) {
      console.error('Error fetching job:', error)
      toast.error('Job not found or no longer available')
      router.push('/jobs')
    } finally {
      setLoading(false)
    }
  }

  const checkApplicationStatus = async () => {
    if (!user) return
    
    try {
      const { data, error } = await supabase
        .from('applications')
        .select('status')
        .eq('job_id', jobId)
        .eq('applicant_id', user.id)
        .single()

      if (data) {
        setHasApplied(true)
        setApplicationStatus(data.status)
      }
    } catch (error) {
      // No application found
    }
  }

  const handleApply = () => {
    if (!user) {
      toast.error('Please sign in to apply')
      router.push('/auth/login')
      return
    }

    if (userProfile?.user_type !== 'applicant') {
      toast.error('Only job seekers can apply for jobs')
      return
    }

    router.push(`/jobs/${jobId}/apply`)
  }

  const handleSignInToApply = () => {
    console.log('Sign in to apply clicked')
    router.push('/auth/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading job details...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!job) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={() => router.back()}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Jobs
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <div className="card">
              {/* Job Header */}
              <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">{job.title}</h1>
                
                <div className="flex items-center text-gray-600 mb-4">
                  <Building className="w-5 h-5 mr-2" />
                  <span className="text-lg">{job.company}</span>
                </div>

                <div className="flex flex-wrap gap-4 text-gray-600">
                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 mr-2" />
                    <span>{job.location}</span>
                  </div>
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 mr-2" />
                    <span className="capitalize">{job.type.replace('-', ' ')}</span>
                  </div>
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-2" />
                    <span>Posted {formatDate(job.created_at)}</span>
                  </div>
                </div>
              </div>

              {/* Salary Information */}
              {(job.salary_min || job.salary_max) && (
                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center text-gray-700">
                    <DollarSign className="w-5 h-5 mr-2" />
                    <span className="font-medium">{formatSalary(job.salary_min, job.salary_max)}</span>
                  </div>
                </div>
              )}

              {/* Job Description */}
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-3">Job Description</h2>
                <div className="prose max-w-none">
                  <p className="text-gray-700 whitespace-pre-wrap">{job.description}</p>
                </div>
              </div>

              {/* Requirements */}
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-3">Requirements</h2>
                <ul className="space-y-2">
                  {job.requirements.map((requirement, index) => (
                    <li key={index} className="flex items-start">
                      <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                      <span className="text-gray-700">{requirement}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Company Information */}
              <div className="border-t border-gray-200 pt-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-3">About {job.company}</h2>
                <p className="text-gray-600">
                  We're looking for talented individuals to join our team. If you're passionate about what you do and 
                  want to work with cutting-edge technology, we'd love to hear from you.
                </p>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="card sticky top-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Job Summary</h3>
              
              <div className="space-y-4 mb-6">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Job Type</span>
                  <span className="font-medium capitalize">{job.type.replace('-', ' ')}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Location</span>
                  <span className="font-medium">{job.location}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Posted</span>
                  <span className="font-medium">{formatDate(job.created_at)}</span>
                </div>
                
                {job.salary_min || job.salary_max ? (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Salary</span>
                    <span className="font-medium">{formatSalary(job.salary_min, job.salary_max)}</span>
                  </div>
                ) : null}
              </div>

              {/* Application Status or Apply Button */}
              {authLoading ? (
                <div className="text-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600 mx-auto mb-4"></div>
                  <p className="text-sm text-gray-600">Loading...</p>
                </div>
              ) : user && userProfile?.user_type === 'applicant' ? (
                hasApplied ? (
                  <div className="text-center">
                    <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(applicationStatus)}`}>
                        {applicationStatus.charAt(0).toUpperCase() + applicationStatus.slice(1)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-4">
                      You have already applied for this position
                    </p>
                    <button
                      onClick={() => router.push('/applications')}
                      className="btn-secondary w-full"
                    >
                      View My Applications
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleApply}
                    disabled={applying}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                  >
                    <FileText className="w-5 h-5" />
                    {applying ? 'Applying...' : 'Apply Now'}
                  </button>
                )
              ) : user && userProfile?.user_type === 'recruiter' ? (
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-4">
                    This is your job posting
                  </p>
                  <button
                    onClick={() => router.push(`/jobs/${jobId}/edit`)}
                    className="btn-secondary w-full"
                  >
                    Edit Job
                  </button>
                </div>
              ) : user && !userProfile ? (
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-4">
                    Complete your profile to apply for jobs
                  </p>
                  <button
                    onClick={() => router.push('/profile/setup')}
                    className="btn-primary w-full"
                  >
                    Complete Profile
                  </button>
                </div>
              ) : (
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-4">
                    Sign in to apply for this position
                  </p>
                  <p className="text-xs text-gray-500 mb-2">
                    Debug: {user ? `User: ${user.email}` : 'No user'} | 
                    {userProfile ? `Type: ${userProfile.user_type}` : 'No profile'} | 
                    AuthLoading: {authLoading ? 'true' : 'false'}
                  </p>
                  <button
                    onClick={handleSignInToApply}
                    className="btn-primary w-full"
                  >
                    Sign In to Apply
                  </button>
                </div>
              )}

              {/* Share Job */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Share this job</h4>
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(window.location.href)
                      toast.success('Job link copied to clipboard!')
                    }}
                    className="btn-secondary flex-1 text-sm"
                  >
                    Copy Link
                  </button>
                  <button
                    onClick={() => window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`, '_blank')}
                    className="btn-secondary text-sm px-3"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
