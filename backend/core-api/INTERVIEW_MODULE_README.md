# Interview Management Module

Complete interview scheduling and management system for the recruitment platform.

## Features

### 1. Interview Round System
- Create multiple interview rounds per job (Technical, Managerial, HR, Behavioral, Case Study)
- Configure round order, duration, and descriptions
- Activate/deactivate rounds as needed

### 2. Interview Scheduling
- Schedule interviews for shortlisted candidates
- Support multiple interview modes:
  - Google Meet (auto-generates meeting links)
  - Zoom (auto-generates meeting links)
  - Built-in video interview
  - In-person interviews
- Assign multiple interviewers per interview
- Set primary interviewer
- Add interview notes and location

### 3. Smart Notifications & Reminders
- Automatic notifications sent to candidates and interviewers
- Reminder system:
  - 24 hours before interview
  - 1 hour before interview
  - 10 minutes before interview
- Email and platform notifications
- Calendar integration support (Google Calendar, Outlook)

### 4. Interview Evaluation
- Comprehensive evaluation form with ratings for:
  - Technical skills
  - Communication
  - Problem solving
  - Cultural fit
  - Overall rating (required)
- Capture strengths, weaknesses, and detailed comments
- Final decision options:
  - Selected
  - Rejected
  - On Hold
  - Move to Next Round
- Automatic application status updates based on decision

### 5. Interview Recording
- Upload and store interview recordings
- Support for multiple storage providers
- Track recording duration and file size
- Secure access for company reviewers

### 6. Interview Delegation
- Assign interviews to specific employees
- Track interviewer assignments
- Support multiple interviewers per interview
- Designate primary interviewer

### 7. Dashboards

#### Company Dashboard
- Upcoming interviews count
- Completed interviews count
- Pending evaluations count
- Total candidates interviewed
- Candidate list with interview status
- Interview pipeline view

#### Student Dashboard
- Upcoming interviews with join links
- Interview history
- Interview status tracking
- Meeting details and location
- Interviewer information

#### College Dashboard
- View interviews for their students
- Coordinate campus drive interviews
- Monitor interview activity

#### Admin Dashboard
- System-wide interview analytics
- Monitor all interview activity
- Access recordings and evaluations

### 8. Analytics
- Average interview ratings
- Selection rate
- Rejection rate
- Interviews by round breakdown
- Interviews by status breakdown
- Hiring conversion rate
- Interview completion statistics

## API Endpoints

### Interview Rounds
- `POST /interviews/rounds` - Create interview round
- `GET /interviews/rounds/job/{job_id}` - List rounds for a job
- `PUT /interviews/rounds/{round_id}` - Update interview round

### Interviews
- `POST /interviews` - Schedule interview
- `GET /interviews` - List interviews (filtered by role)
- `GET /interviews/{interview_id}` - Get interview details
- `PUT /interviews/{interview_id}` - Update interview

### Evaluations
- `POST /interviews/evaluations` - Submit evaluation
- `GET /interviews/evaluations/{interview_id}` - Get evaluations

### Recordings
- `POST /interviews/recordings` - Upload recording
- `GET /interviews/recordings/{interview_id}` - Get recordings

### Dashboard & Analytics
- `GET /interviews/dashboard/stats` - Dashboard statistics
- `GET /interviews/dashboard/candidates` - Candidate interview info
- `GET /interviews/analytics` - Interview analytics

## Database Schema

### interview_rounds
- id, job_id, round_name, round_type, round_order
- description, duration_minutes, is_active
- created_at, updated_at

### interviews
- id, application_id, round_id, scheduled_at
- duration_minutes, mode, meeting_link, meeting_id
- meeting_password, location, status, notes
- created_at, updated_at

### interview_assignments
- id, interview_id, interviewer_user_id
- interviewer_name, interviewer_designation, interviewer_email
- is_primary, assigned_at

### interview_evaluations
- id, interview_id, interviewer_user_id
- technical_skills, communication, problem_solving, cultural_fit
- overall_rating, strengths, weaknesses, comments
- decision, evaluated_at

### interview_recordings
- id, interview_id, recording_url
- recording_duration_seconds, file_size_bytes
- storage_provider, metadata, created_at

### interview_notifications
- id, interview_id, user_id, notification_type
- scheduled_at, sent_at, is_sent, created_at

## Installation

1. Run database migration:
```bash
cd backend/core-api
python migrations/add_interview_tables.py
```

2. The interview router is already included in main.py

3. Frontend pages are available at:
   - Company: `/dashboard/company/interviews`
   - Student: `/dashboard/student/interviews`

## Usage Flow

### For Companies

1. **Setup Interview Rounds**
   - Navigate to job details
   - Create interview rounds (e.g., Technical Round 1, HR Round)
   - Configure round order and duration

2. **Schedule Interviews**
   - Select shortlisted candidate
   - Choose interview round
   - Set date, time, and duration
   - Select interview mode (Google Meet, Zoom, etc.)
   - Assign interviewers
   - System auto-generates meeting links

3. **Conduct Interview**
   - Interviewers receive notifications
   - Meeting link sent to all participants
   - Optional: Record interview session

4. **Evaluate Candidate**
   - Submit evaluation form after interview
   - Rate technical skills, communication, etc.
   - Make final decision (Select/Reject/Next Round)
   - System updates application status automatically

5. **View Analytics**
   - Track interview performance
   - Monitor selection rates
   - Analyze round-wise statistics

### For Students

1. **Receive Interview Invitation**
   - Get notification when interview is scheduled
   - View interview details in dashboard

2. **Prepare for Interview**
   - Check interview date, time, and mode
   - Review interviewer information
   - Note any special instructions

3. **Join Interview**
   - Click "Join Interview" button at scheduled time
   - Access meeting link directly from dashboard

4. **Track Status**
   - View interview history
   - Check evaluation status
   - Receive decision notifications

### For Colleges

1. **Coordinate Campus Drives**
   - View interviews scheduled for their students
   - Monitor interview activity
   - Assist with logistics for in-person interviews

### For Admins

1. **Monitor System**
   - View all interview activity
   - Access analytics and reports
   - Review recordings if needed

## Integration Points

### Google Meet Integration
- Requires Google Calendar API setup
- Auto-generates meeting links
- Adds events to calendar

### Zoom Integration
- Requires Zoom API credentials
- Creates instant meetings
- Generates meeting ID and password

### Calendar Integration
- Google Calendar API for event creation
- Outlook Calendar support
- Automatic calendar invites

### Email Notifications
- Interview scheduled notifications
- Reminder emails (24h, 1h, 10min before)
- Evaluation complete notifications
- Decision notifications

## Security & Permissions

- **Company**: Full access to their job interviews
- **Student**: View only their own interviews
- **College**: View interviews for their students
- **Admin**: Full system access
- **Interviewer**: Can evaluate assigned interviews

## Future Enhancements

1. Built-in video interview platform
2. AI-powered interview analysis
3. Automated scheduling with calendar availability
4. Interview feedback templates
5. Candidate comparison tools
6. Interview question banks
7. Live coding environment integration
8. Automated transcription and analysis
9. Interview performance trends
10. Candidate ranking system

## Support

For issues or questions, contact the development team.
