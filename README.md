# Full-Stack Job Board

A modern, feature-rich job board application built with Next.js, React, Node.js, and Supabase. This application allows recruiters to post jobs and applicants to search and apply for positions with resume uploads.

## 🚀 Features

### For Job Seekers (Applicants)
- **User Registration & Authentication**: Secure signup and login system
- **Job Search & Discovery**: Advanced search with filters (location, job type, keywords)
- **Job Applications**: Easy application process with resume uploads and cover letters
- **Application Tracking**: Monitor application status and history with real-time updates
- **Personal Dashboard**: View recent applications and activity
- **Profile Management**: Update personal information and preferences
- **Resume Management**: Upload and manage multiple resume versions

### For Recruiters
- **Job Posting**: Create detailed job listings with requirements and salary ranges
- **Application Management**: Review and manage incoming applications with status updates
- **Candidate Tracking**: Track application status through the hiring pipeline
- **Company Dashboard**: Overview of posted jobs and applications
- **Resume Download**: Access and download applicant resumes
- **Job Management**: Edit, activate/deactivate, and delete job postings

### For Administrators
- **System Overview**: Comprehensive platform statistics and monitoring
- **User Management**: View, manage, and delete user accounts
- **Job Moderation**: Approve, reject, or modify job postings
- **Application Oversight**: Monitor all applications across the platform
- **System Health**: Track platform usage and performance metrics

### General Features
- **Responsive Design**: Mobile-first approach with modern UI/UX
- **Real-time Updates**: Live data synchronization with Supabase
- **Advanced Search & Filtering**: Job search with multiple criteria and pagination
- **User Profiles**: Comprehensive user management system with role-based access
- **Security**: Row-level security, authentication, and authorization
- **File Management**: Secure resume uploads with drag-and-drop support
- **Notifications**: Toast notifications for user feedback
- **Role-based Access Control**: Different features for different user types

## 🛠️ Tech Stack

### Frontend
- **Next.js 14**: React framework with App Router
- **React 18**: Modern React with hooks
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Beautiful icon library

### Backend & Database
- **Supabase**: Open-source Firebase alternative
- **PostgreSQL**: Robust relational database
- **Row Level Security**: Advanced security policies
- **Real-time subscriptions**: Live data updates

### Development Tools
- **ESLint**: Code quality and consistency
- **PostCSS**: CSS processing
- **Autoprefixer**: CSS vendor prefixing

## 📋 Prerequisites

Before running this application, you'll need:

- **Node.js 18+** and npm/yarn
- **Supabase account** (free tier available)
- **Modern web browser**

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd full-stack-job-board
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
```

### 3. Set Up Supabase

1. **Create a Supabase Project**:
   - Go to [supabase.com](https://supabase.com)
   - Sign up/login and create a new project
   - Note your project URL and anon key

2. **Set Environment Variables**:
   - Copy `env.example` to `.env.local`
   - Fill in your Supabase credentials:

```bash
cp env.example .env.local
```

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Set Up Database Schema

Run the following SQL in your Supabase SQL editor:

```sql
-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create users table
CREATE TABLE users (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  user_type TEXT CHECK (user_type IN ('recruiter', 'applicant')) NOT NULL,
  company TEXT,
  title TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create jobs table
CREATE TABLE jobs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  location TEXT NOT NULL,
  type TEXT CHECK (type IN ('full-time', 'part-time', 'contract', 'internship')) NOT NULL,
  salary_min INTEGER,
  salary_max INTEGER,
  description TEXT NOT NULL,
  requirements TEXT[] NOT NULL,
  recruiter_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create applications table
CREATE TABLE applications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE NOT NULL,
  applicant_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  resume_url TEXT NOT NULL,
  cover_letter TEXT,
  status TEXT CHECK (status IN ('pending', 'reviewed', 'shortlisted', 'rejected', 'hired')) DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(job_id, applicant_id)
);

-- Create indexes for better performance
CREATE INDEX idx_jobs_recruiter_id ON jobs(recruiter_id);
CREATE INDEX idx_jobs_is_active ON jobs(is_active);
CREATE INDEX idx_applications_job_id ON applications(job_id);
CREATE INDEX idx_applications_applicant_id ON applications(applicant_id);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users
CREATE POLICY "Users can view their own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- RLS Policies for jobs
CREATE POLICY "Anyone can view active jobs" ON jobs
  FOR SELECT USING (is_active = true);

CREATE POLICY "Recruiters can view their own jobs" ON jobs
  FOR SELECT USING (auth.uid() = recruiter_id);

CREATE POLICY "Recruiters can insert jobs" ON jobs
  FOR INSERT WITH CHECK (auth.uid() = recruiter_id);

CREATE POLICY "Recruiters can update their own jobs" ON jobs
  FOR UPDATE USING (auth.uid() = recruiter_id);

CREATE POLICY "Recruiters can delete their own jobs" ON jobs
  FOR DELETE USING (auth.uid() = recruiter_id);

-- RLS Policies for applications
CREATE POLICY "Applicants can view their own applications" ON applications
  FOR SELECT USING (auth.uid() = applicant_id);

CREATE POLICY "Recruiters can view applications for their jobs" ON applications
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM jobs WHERE jobs.id = applications.job_id AND jobs.recruiter_id = auth.uid()
    )
  );

CREATE POLICY "Applicants can insert applications" ON applications
  FOR INSERT WITH CHECK (auth.uid() = applicant_id);

CREATE POLICY "Recruiters can update application status" ON applications
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM jobs WHERE jobs.id = applications.job_id AND jobs.recruiter_id = auth.uid()
    )
  );

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### 5. Run the Development Server

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
full-stack-job-board/
├── app/                    # Next.js 14 App Router
│   ├── admin/             # Admin dashboard and management
│   ├── auth/              # Authentication pages (login/register)
│   ├── dashboard/         # User dashboard for both user types
│   ├── jobs/              # Job-related pages (listing, detail, post, apply)
│   ├── applications/      # Application management
│   ├── profile/           # User profile management
│   ├── globals.css        # Global styles and Tailwind CSS
│   ├── layout.tsx         # Root layout with auth provider
│   └── page.tsx           # Landing page with job search
├── components/             # Reusable React components
│   ├── auth/              # Authentication components (forms, provider)
│   ├── jobs/              # Job-related components (cards, forms)
│   └── layout/            # Layout components (header, navigation)
├── lib/                    # Utility libraries and configurations
│   ├── supabase.ts        # Supabase client configuration and types
│   └── utils.ts           # Common utility functions
├── public/                 # Static assets and images
├── .env.local             # Environment variables (Supabase config)
├── package.json            # Dependencies and scripts
├── tailwind.config.js     # Tailwind CSS configuration
├── tsconfig.json          # TypeScript configuration
├── next.config.js         # Next.js configuration
├── postcss.config.js      # PostCSS configuration
└── README.md              # Project documentation
```

## 🔐 Authentication Flow

1. **User Registration**: Users choose between 'recruiter' or 'applicant' role
2. **Profile Creation**: User profiles are created with role-specific information
3. **Login**: Secure authentication using Supabase Auth
4. **Role-based Access**: Different features based on user type

## 💼 Job Application Process

1. **Job Discovery**: Applicants search and browse available positions
2. **Application**: Submit application with resume and optional cover letter
3. **Tracking**: Monitor application status through the hiring pipeline
4. **Communication**: Recruiters can update application status

## 🎨 Customization

### Styling
- Modify `tailwind.config.js` for theme customization
- Update `app/globals.css` for global styles
- Use the provided CSS utility classes for consistent design

### Features
- Add new job categories or types
- Implement email notifications
- Add advanced search filters
- Integrate with external job boards

## 🚀 Deployment

### Vercel (Recommended)
1. Push code to GitHub
2. Connect repository to Vercel
3. Add environment variables
4. Deploy automatically

### Other Platforms
- **Netlify**: Similar to Vercel deployment
- **Railway**: Full-stack deployment
- **DigitalOcean**: Custom server deployment

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

If you encounter any issues:

1. Check the [Supabase documentation](https://supabase.com/docs)
2. Review the Next.js documentation
3. Open an issue in the repository
4. Check the browser console for errors

## 🔮 Future Enhancements

- **Real-time Chat**: Communication between recruiters and applicants
- **Interview Scheduling**: Integrated calendar for interviews
- **Analytics Dashboard**: Job posting performance metrics
- **Mobile App**: React Native mobile application
- **API Integration**: Connect with external job boards
- **Advanced Search**: AI-powered job matching
- **Email Notifications**: Automated status updates
- **File Management**: Advanced resume and document handling

---

Built with ❤️ using Next.js, React, and Supabase
