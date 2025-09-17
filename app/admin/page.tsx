'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { useAuth } from '@/components/auth/AuthProvider'
import { supabase } from '@/lib/supabase'
import { toast } from 'react-hot-toast'
import { 
  Users, 
  Briefcase, 
  FileText, 
  TrendingUp, 
  Shield, 
  Settings,
  Eye,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  BarChart3,
  Calendar,
  Building
} from 'lucide-react'
import { formatDate } from '@/lib/utils'

interface AdminStats {
  totalUsers: number
  totalJobs: number
  totalApplications: number
  activeJobs: number
  pendingApplications: number
  recentUsers: any[]
  recentJobs: any[]
  recentApplications: any[]
}

export default function AdminPage() {
  const router = useRouter()
  const { user, userProfile } = useAuth()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalJobs: 0,
    totalApplications: 0,
    activeJobs: 0,
    pendingApplications: 0,
    recentUsers: [],
    recentJobs: [],
    recentApplications: [],
  })

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }
    
    // Check if user is admin (you can implement your own admin logic)
    if (userProfile?.user_type !== 'admin') {
      toast.error('Access denied. Admin privileges required.')
      router.push('/dashboard')
      return
    }
    
    fetchAdminData()
  }, [user, userProfile])

  const fetchAdminData = async () => {
    setLoading(true)
    try {
      // Fetch user statistics
      const { count: userCount } = await supabase
        .from('users')
        .select('*', { count: 'exact' })

      // Fetch job statistics
      const { count: jobCount } = await supabase
        .from('jobs')
        .select('*', { count: 'exact' })

      const { count: activeJobCount } = await supabase
        .from('jobs')
        .select('*', { count: 'exact' })
        .eq('is_active', true)

      // Fetch application statistics
      const { count: applicationCount } = await supabase
        .from('applications')
        .select('*', { count: 'exact' })

      const { count: pendingApplicationCount } = await supabase
        .from('applications')
        .select('*', { count: 'exact' })
        .eq('status', 'pending')

      // Fetch recent data
      const { data: recentUsers } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5)

      const { data: recentJobs } = await supabase
        .from('jobs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5)

      const { data: recentApplications } = await supabase
        .from('applications')
        .select(`
          *,
          jobs(title, company),
          users(full_name, email)
        `)
        .order('created_at', { ascending: false })
        .limit(5)

      setStats({
        totalUsers: userCount || 0,
        totalJobs: jobCount || 0,
        totalApplications: applicationCount || 0,
        activeJobs: activeJobCount || 0,
        pendingApplications: pendingApplicationCount || 0,
        recentUsers: recentUsers || [],
        recentJobs: recentJobs || [],
        recentApplications: recentApplications || [],
      })
    } catch (error) {
      console.error('Error fetching admin data:', error)
      toast.error('Failed to load admin data')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleJobStatus = async (jobId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('jobs')
        .update({ is_active: !currentStatus })
        .eq('id', jobId)

      if (error) throw error

      toast.success(`Job ${currentStatus ? 'deactivated' : 'activated'} successfully`)
      fetchAdminData()
    } catch (error: any) {
      toast.error(error.message || 'Failed to update job status')
    }
  }

  const handleDeleteJob = async (jobId: string) => {
    if (!confirm('Are you sure you want to delete this job? This action cannot be undone.')) {
      return
    }

    try {
      const { error } = await supabase
        .from('jobs')
        .delete()
        .eq('id', jobId)

      if (error) throw error

      toast.success('Job deleted successfully')
      fetchAdminData()
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete job')
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return
    }

    try {
      const { error } = await supabase.auth.admin.deleteUser(userId)

      if (error) throw error

      toast.success('User deleted successfully')
      fetchAdminData()
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete user')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading admin dashboard...</p>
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">Manage the entire platform and monitor system health</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <div className="card">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalUsers}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <Briefcase className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Jobs</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalJobs}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <FileText className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Applications</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalApplications}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <TrendingUp className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Jobs</p>
                <p className="text-2xl font-bold text-gray-900">{stats.activeJobs}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-gray-900">{stats.pendingApplications}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Users */}
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Recent Users</h2>
              <button
                onClick={() => router.push('/admin/users')}
                className="text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                View All →
              </button>
            </div>
            
            {stats.recentUsers.length > 0 ? (
              <div className="space-y-3">
                {stats.recentUsers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{user.full_name}</p>
                      <p className="text-sm text-gray-600">{user.email}</p>
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {user.user_type}
                      </span>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => router.push(`/admin/users/${user.id}`)}
                        className="text-primary-600 hover:text-primary-700"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No users found</p>
            )}
          </div>

          {/* Recent Jobs */}
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Recent Jobs</h2>
              <button
                onClick={() => router.push('/admin/jobs')}
                className="text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                View All →
              </button>
            </div>
            
            {stats.recentJobs.length > 0 ? (
              <div className="space-y-3">
                {stats.recentJobs.map((job) => (
                  <div key={job.id} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-medium text-gray-900 line-clamp-1">{job.title}</h3>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleToggleJobStatus(job.id, job.is_active)}
                          className={`text-xs px-2 py-1 rounded ${
                            job.is_active 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {job.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center text-sm text-gray-600 mb-2">
                      <Building className="w-4 h-4 mr-2" />
                      <span>{job.company}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">{formatDate(job.created_at)}</span>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => router.push(`/admin/jobs/${job.id}`)}
                          className="text-primary-600 hover:text-primary-700"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteJob(job.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No jobs found</p>
            )}
          </div>

          {/* Recent Applications */}
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Recent Applications</h2>
              <button
                onClick={() => router.push('/admin/applications')}
                className="text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                View All →
              </button>
            </div>
            
            {stats.recentApplications.length > 0 ? (
              <div className="space-y-3">
                {stats.recentApplications.map((application) => (
                  <div key={application.id} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-medium text-gray-900 line-clamp-1">
                        {(application as any).jobs?.title || 'Unknown Job'}
                      </h3>
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        application.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        application.status === 'reviewed' ? 'bg-blue-100 text-blue-800' :
                        application.status === 'shortlisted' ? 'bg-green-100 text-green-800' :
                        application.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 mb-2">
                      <p>{(application as any).users?.full_name || 'Unknown Applicant'}</p>
                      <p>{(application as any).jobs?.company || 'Unknown Company'}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">{formatDate(application.created_at)}</span>
                      <button
                        onClick={() => router.push(`/admin/applications/${application.id}`)}
                        className="text-primary-600 hover:text-primary-700"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No applications found</p>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card mt-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <button
              onClick={() => router.push('/admin/users')}
              className="btn-secondary flex items-center gap-2"
            >
              <Users className="w-4 h-4" />
              Manage Users
            </button>
            
            <button
              onClick={() => router.push('/admin/jobs')}
              className="btn-secondary flex items-center gap-2"
            >
              <Briefcase className="w-4 h-4" />
              Manage Jobs
            </button>
            
            <button
              onClick={() => router.push('/admin/applications')}
              className="btn-secondary flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              View Applications
            </button>
            
            <button
              onClick={() => router.push('/admin/settings')}
              className="btn-secondary flex items-center gap-2"
            >
              <Settings className="w-4 h-4" />
              System Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
