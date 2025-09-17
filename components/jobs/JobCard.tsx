'use client'

import { useState } from 'react'
import Link from 'next/link'
import { MapPin, Building, Clock, DollarSign, Calendar } from 'lucide-react'
import { Job } from '@/lib/supabase'
import { useAuth } from '@/components/auth/AuthProvider'
import { supabase } from '@/lib/supabase'
import { toast } from 'react-hot-toast'

interface JobWithApplication extends Job {
  hasApplied?: boolean
  applicationStatus?: string
}

interface JobCardProps {
  job: JobWithApplication
}

export function JobCard({ job }: JobCardProps) {
  const { user, userProfile, loading: authLoading } = useAuth()
  const [applying, setApplying] = useState(false)

  const formatSalary = (min?: number, max?: number) => {
    if (!min && !max) return 'Salary not specified'
    if (min && max) return `$${min.toLocaleString()} - $${max.toLocaleString()}`
    if (min) return `From $${min.toLocaleString()}`
    if (max) return `Up to $${max.toLocaleString()}`
    return 'Salary not specified'
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    })
  }

  const handleQuickApply = async () => {
    if (!user) {
      toast.error('Please sign in to apply')
      return
    }

    if (userProfile?.user_type !== 'applicant') {
      toast.error('Only job seekers can apply for jobs')
      return
    }

    setApplying(true)
    try {
      // Check if already applied
      const { data: existingApplication } = await supabase
        .from('applications')
        .select('id')
        .eq('job_id', job.id)
        .eq('applicant_id', user.id)
        .single()

      if (existingApplication) {
        toast.error('You have already applied for this job')
        return
      }

      // Redirect to full application form
      window.location.href = `/jobs/${job.id}/apply`
    } catch (error) {
      console.error('Error checking application:', error)
      toast.error('Something went wrong')
    } finally {
      setApplying(false)
    }
  }

  return (
    <div className="card hover:shadow-md transition-shadow duration-200">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-gray-900 mb-2 hover:text-primary-600 transition-colors">
            <Link href={`/jobs/${job.id}`}>
              {job.title}
            </Link>
          </h3>
          
          <div className="flex items-center text-gray-600 mb-2">
            <Building className="w-4 h-4 mr-2" />
            <span>{job.company}</span>
          </div>
          
          <div className="flex items-center text-gray-600 mb-2">
            <MapPin className="w-4 h-4 mr-2" />
            <span>{job.location}</span>
          </div>
        </div>
        
        <div className="text-right">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
            job.type === 'full-time' ? 'bg-green-100 text-green-800' :
            job.type === 'part-time' ? 'bg-blue-100 text-blue-800' :
            job.type === 'contract' ? 'bg-purple-100 text-purple-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {job.type.replace('-', ' ')}
          </span>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center text-gray-600 mb-2">
          <DollarSign className="w-4 h-4 mr-2" />
          <span className="text-sm">{formatSalary(job.salary_min, job.salary_max)}</span>
        </div>
        
        <div className="flex items-center text-gray-600 mb-2">
          <Calendar className="w-4 h-4 mr-2" />
          <span className="text-sm">Posted {formatDate(job.created_at)}</span>
        </div>
      </div>

      <p className="text-gray-700 text-sm mb-4 line-clamp-3">
        {job.description}
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        {job.requirements.slice(0, 3).map((requirement, index) => (
          <span
            key={index}
            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
          >
            {requirement}
          </span>
        ))}
        {job.requirements.length > 3 && (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            +{job.requirements.length - 3} more
          </span>
        )}
      </div>

      <div className="flex justify-between items-center">
        <Link
          href={`/jobs/${job.id}`}
          className="text-primary-600 hover:text-primary-700 font-medium text-sm"
        >
          View Details →
        </Link>
        
        {!authLoading && user && userProfile?.user_type === 'applicant' && (
          job.hasApplied ? (
            <div className="flex items-center gap-2">
              <span className="text-xs px-3 py-1 rounded-full bg-green-100 text-green-800 font-medium">
                Applied
              </span>
              <span className="text-xs text-gray-500 capitalize">
                {job.applicationStatus}
              </span>
            </div>
          ) : (
            <button
              onClick={handleQuickApply}
              disabled={applying}
              className="btn-primary text-sm px-4 py-2"
            >
              {applying ? 'Applying...' : 'Quick Apply'}
            </button>
          )
        )}
      </div>
    </div>
  )
}
