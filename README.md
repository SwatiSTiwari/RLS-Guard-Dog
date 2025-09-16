# RLS Guard Dog 🐶 - Secure Classroom Progress Tracker

A comprehensive classroom progress tracking system built with Next.js, Supabase, and MongoDB, featuring robust Row-Level Security (RLS) implementation.

## 🚀 Features

### Security & Authentication
- **Multi-role authentication**: Students, Teachers, Head Teachers
- **Row-Level Security (RLS)**: Comprehensive policies ensuring data access control
- **Protected routes**: Server-side authentication checks
- **Role-based UI**: Dynamic interface based on user permissions

### Core Functionality
- **Student Dashboard**: Personal progress tracking and performance analytics
- **Teacher Dashboard**: Classroom management and student progress editing
- **Progress Management**: Add, edit, and delete student assignments
- **Real-time Updates**: Live data synchronization across the application
- **Class Analytics**: Performance statistics and averages

### Technical Stack
- **Frontend**: Next.js 13+ with TypeScript
- **Backend**: Supabase (PostgreSQL with RLS)
- **Authentication**: Supabase Auth
- **Analytics**: MongoDB via Edge Functions
- **UI**: Tailwind CSS + Radix UI components

## 🏗️ Architecture

### Database Schema
```sql
- schools: School information
- profiles: User profiles linked to Supabase Auth
- classrooms: Classroom management
- progress: Student progress records
```

### Row-Level Security Policies

#### Students
- Can only read their own progress records
- Cannot modify any progress data

#### Teachers
- Can read/edit progress for students in their assigned classrooms
- Can read student profiles in their classrooms

#### Head Teachers
- Can read/edit all progress within their school
- Full access to school-wide data

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Supabase account
- MongoDB Atlas account (for analytics)

### 1. Clone and Install
```bash
git clone <repository-url>
cd rls-classroom-tracker
npm install
```

### 2. Supabase Setup
1. Create a new Supabase project
2. Click "Connect to Supabase" in the Bolt interface
3. Run the migration files in order:
   ```
   supabase/migrations/create_classroom_schema.sql
   supabase/migrations/seed_sample_data.sql
   ```

### 3. Environment Variables
The Supabase connection will be automatically configured. For the Edge Function, you'll need:
```env
MONGODB_URL=your_mongodb_connection_string
```

### 4. Run Development Server
```bash
npm run dev
```

Visit `http://localhost:3000` to access the application.

## 🧪 Testing RLS Policies

### Test User Creation
1. **Head Teacher**: Create account with role "head_teacher"
2. **Teacher**: Create account with role "teacher" 
3. **Student**: Create account with role "student"

### Test Scenarios

#### Student Access Test
1. Sign in as a student
2. Verify you can only see your own progress
3. Try direct API calls to confirm RLS blocks other students' data

#### Teacher Access Test
1. Sign in as a teacher
2. Verify you can see/edit progress only for your assigned classrooms
3. Test adding new progress records
4. Confirm you cannot access other teachers' classroom data

#### Head Teacher Access Test
1. Sign in as a head teacher
2. Verify access to all school data
3. Test editing capabilities across all classrooms
4. Confirm cross-school data isolation

### Database Testing Queries
```sql
-- Test as different users
SET role authenticated;
SET request.jwt.claim.sub = '<user-id>';

-- Verify RLS policies
SELECT * FROM progress; -- Should respect user role
SELECT * FROM profiles; -- Should show appropriate data
```

## 🔧 API Endpoints

### Authentication
- `GET /auth` - Authentication page
- `POST /api/auth/*` - Supabase Auth endpoints

### Dashboard
- `GET /dashboard` - Role-based dashboard
- `GET /teacher` - Teacher-only protected route

### Edge Functions
- `POST /functions/v1/class-averages` - Calculate and store class analytics

## 📊 MongoDB Analytics

The Edge Function calculates:
- **Class Averages**: Mean scores per classroom
- **Student Counts**: Total students per classroom
- **Assignment Metrics**: Total assignments completed
- **Performance Trends**: Historical progress data

Data is stored in MongoDB collections:
- `class_averages`: Aggregated classroom statistics
- `performance_history`: Time-series progress data

## 🔒 Security Features

### RLS Enforcement
- All tables have RLS enabled
- Comprehensive policy coverage
- Role-based data filtering
- User identity verification using `auth.uid()`

### Authentication Security
- Secure session management
- Route-level protection
- Role-based redirects
- Server-side auth verification

### Data Protection
- Input validation
- SQL injection prevention
- CSRF protection
- Secure environment variables

## 🚀 Deployment

### Supabase Production
1. Set up production Supabase project
2. Run migrations in production
3. Configure environment variables
4. Deploy Edge Functions

### Vercel Deployment
```bash
npm run build
# Deploy to Vercel with Supabase environment variables
```

## 📝 Contributing

1. Fork the repository
2. Create a feature branch
3. Follow the existing code patterns
4. Ensure RLS policies are properly tested
5. Submit a pull request

## 🐛 Troubleshooting

### Common Issues

**RLS Policy Errors**
- Verify user is authenticated
- Check role assignments in profiles table
- Test policies with SQL queries

**Authentication Issues**
- Clear browser cache and cookies
- Check Supabase project configuration
- Verify environment variables

**Permission Denied**
- Confirm user profile exists
- Check school/classroom associations
- Verify RLS policies allow the operation

## 📚 Documentation

### RLS Policy Reference
- [Supabase RLS Documentation](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL RLS Guide](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

### Next.js Integration
- [Supabase Next.js Guide](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs)
- [Next.js Authentication](https://nextjs.org/docs/authentication)

## 📄 License

MIT License - see LICENSE file for details.

---

Built with ❤️ for secure educational technology