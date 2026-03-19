# Interview Management Workflow Guide

## Overview
The interview management system is now fully integrated into your recruitment platform with a seamless workflow that matches the existing design patterns.

## Complete Workflow

### Step 1: Post a Job
1. Navigate to **Jobs** page
2. Click "Post New Job"
3. Fill in job details and publish

### Step 2: Review Applicants
1. Navigate to **Applicants** page
2. View all applicants grouped by job
3. Review candidate profiles, resumes, and details
4. Shortlist promising candidates

### Step 3: Create Interview Rounds (First Time Setup)
Before scheduling interviews, you need to create interview rounds for each job:

**Option A: Via API (Recommended for now)**
```bash
POST /interviews/rounds
{
  "job_id": 1,
  "round_name": "Technical Round",
  "round_type": "technical",
  "round_order": 1,
  "duration_minutes": 60,
  "description": "Technical assessment and coding interview"
}
```

**Common Interview Rounds:**
- Technical Round (technical, 60 mins)
- Managerial Round (managerial, 45 mins)
- HR Round (hr, 30 mins)
- Behavioral Round (behavioral, 45 mins)

**Note:** A UI for managing interview rounds will be added in the next iteration. For now, use the API directly or create rounds programmatically.

### Step 4: Schedule Interviews
1. Go to **Applicants** page
2. Find a shortlisted candidate
3. Click the **"Schedule"** button (blue button with video icon)
4. In the modal:
   - Select interview round
   - Choose date & time
   - Select interview mode (Google Meet, Zoom, Built-in, In Person)
   - Enter interviewer name and email
   - Add optional notes
5. Click **"Schedule Interview"**

### Step 5: Track Interviews
1. Navigate to **Interviews** page (Calendar icon in sidebar)
2. View all scheduled, in-progress, and completed interviews
3. See stats: Upcoming, Completed, Pending Evaluations, Total Candidates
4. Filter by status: All, Scheduled, Completed
5. Search by candidate name or job title

### Step 6: Conduct Interview
- Meeting links are automatically generated based on selected mode
- Candidates receive notifications 24 hours, 1 hour, and 10 minutes before interview
- Interviewers receive the same notifications

### Step 7: Evaluate Candidates
After completing an interview:
1. Click "Evaluate" button on completed interview card
2. Rate candidate on:
   - Technical skills
   - Communication
   - Problem solving
   - Cultural fit
   - Overall rating
3. Add strengths, weaknesses, and comments
4. Make decision: Selected, Rejected, On Hold, or Move to Next Round

### Step 8: View Analytics
1. Go to **Interviews** page
2. View analytics dashboard showing:
   - Total interviews conducted
   - Average candidate rating
   - Selection rate
   - Rejection rate
   - Interviews by round
   - Interviews by status

## Key Features

### Design Consistency
- Interview pages now match the card-based grid layout of Jobs and Applicants pages
- Consistent color scheme, shadows, and spacing
- Same button styles and interactions

### Integrated Workflow
- Schedule interviews directly from applicants list
- No need to navigate to separate pages
- Modal-based scheduling for quick actions
- Seamless integration with existing recruitment pipeline

### Smart Notifications
- Automatic reminders at 24h, 1h, and 10min before interview
- Email and in-platform notifications
- Calendar integration support

### Meeting Integration
- Google Meet link generation
- Zoom meeting creation
- Built-in video interview option
- In-person interview support

### Multi-Round Support
- Create multiple interview rounds per job
- Sequential progression through rounds
- Automatic status updates based on evaluation decisions

## Current Limitations & Next Steps

### To Be Added:
1. **Interview Round Manager UI** - Visual interface to create/edit/delete interview rounds from the Jobs page
2. **Calendar View** - Calendar-based view of all scheduled interviews
3. **Bulk Scheduling** - Schedule multiple candidates at once
4. **Interview Templates** - Save and reuse interview round configurations
5. **Video Recording** - Record and store interview sessions
6. **Candidate Feedback** - Allow candidates to provide feedback after interviews

### Workaround for Now:
- Create interview rounds via API before scheduling interviews
- Use the provided API endpoints to manage rounds programmatically
- Or add a few default rounds for each job when it's created

## API Endpoints Reference

### Interview Rounds
- `POST /interviews/rounds` - Create interview round
- `GET /interviews/rounds/job/{job_id}` - List rounds for a job
- `PUT /interviews/rounds/{round_id}` - Update round

### Interviews
- `POST /interviews` - Schedule interview
- `GET /interviews` - List all interviews
- `GET /interviews/{interview_id}` - Get interview details
- `PUT /interviews/{interview_id}` - Update interview

### Evaluations
- `POST /interviews/evaluations` - Submit evaluation
- `GET /interviews/evaluations/{interview_id}` - Get evaluations

### Dashboard & Analytics
- `GET /interviews/dashboard/stats` - Get dashboard statistics
- `GET /interviews/dashboard/candidates` - Get candidates info
- `GET /interviews/analytics` - Get interview analytics

## Tips for Best Experience

1. **Create rounds first** - Set up interview rounds for each job before scheduling
2. **Use consistent naming** - Keep round names clear and consistent across jobs
3. **Schedule in advance** - Give candidates at least 24 hours notice
4. **Add detailed notes** - Include specific topics or requirements in interview notes
5. **Evaluate promptly** - Complete evaluations within 24 hours of interview
6. **Review analytics** - Use analytics to improve your interview process

## Support

If you encounter any issues:
1. Check browser console for error messages
2. Verify interview rounds exist for the job
3. Ensure all required fields are filled in scheduling form
4. Check that backend server is running on port 8001
5. Verify frontend server is running on port 3000 or 3001
