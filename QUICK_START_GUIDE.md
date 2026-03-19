# Quick Start Guide - Interview Module

## 🚀 System is Running!

Your recruitment platform with the new Interview Management Module is now operational.

## 📍 Access Points

### Backend API
- **URL:** http://127.0.0.1:8001
- **API Docs:** http://127.0.0.1:8001/docs
- **Health Check:** http://127.0.0.1:8001/health

### Frontend Application
- **URL:** http://localhost:3000
- **Company Interviews:** http://localhost:3000/dashboard/company/interviews
- **Student Interviews:** http://localhost:3000/dashboard/student/interviews

## 🎯 Quick Test Flow

### 1. Login as Company User
```
Navigate to: http://localhost:3000/login
Use your company credentials
```

### 2. Create Interview Rounds
```
1. Go to a job posting
2. Navigate to Interview Rounds section
3. Click "Add Round"
4. Fill in:
   - Round Name: "Technical Round 1"
   - Round Type: Technical
   - Duration: 60 minutes
5. Click "Create Round"
```

### 3. Schedule an Interview
```
1. Go to Applications
2. Select a shortlisted candidate
3. Click "Schedule Interview"
4. Fill in:
   - Select Round
   - Date & Time
   - Interview Mode (Google Meet/Zoom/Built-in/In-person)
   - Add Interviewers
5. Click "Schedule Interview"
```

### 4. View Interview Dashboard
```
Navigate to: /dashboard/company/interviews
You'll see:
- Upcoming interviews count
- Completed interviews count
- Pending evaluations
- Full candidate list
```

### 5. Submit Evaluation (After Interview)
```
1. Go to completed interview
2. Click "Submit Evaluation"
3. Rate candidate on:
   - Technical Skills (1-5)
   - Communication (1-5)
   - Problem Solving (1-5)
   - Cultural Fit (1-5)
   - Overall Rating (1-5)
4. Add comments
5. Select decision:
   - Selected
   - Rejected
   - Move to Next Round
   - On Hold
6. Submit
```

### 6. View Analytics
```
Navigate to: /dashboard/company/interviews
Click "Analytics" tab
View:
- Average ratings
- Selection rates
- Interviews by round
- Interviews by status
```

## 🧪 API Testing with cURL

### Create Interview Round
```bash
curl -X POST http://127.0.0.1:8001/interviews/rounds \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "job_id": 1,
    "round_name": "Technical Round",
    "round_type": "technical",
    "round_order": 1,
    "duration_minutes": 60
  }'
```

### Schedule Interview
```bash
curl -X POST http://127.0.0.1:8001/interviews \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "application_id": 1,
    "round_id": 1,
    "scheduled_at": "2026-03-15T10:00:00",
    "duration_minutes": 60,
    "mode": "google_meet",
    "interviewers": [
      {
        "interviewer_user_id": 5,
        "interviewer_name": "John Doe",
        "interviewer_email": "john@company.com",
        "is_primary": true
      }
    ]
  }'
```

### Get Dashboard Stats
```bash
curl -X GET http://127.0.0.1:8001/interviews/dashboard/stats \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Submit Evaluation
```bash
curl -X POST http://127.0.0.1:8001/interviews/evaluations \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "interview_id": 1,
    "technical_skills": 4.5,
    "communication": 4.0,
    "problem_solving": 5.0,
    "cultural_fit": 4.5,
    "overall_rating": 4.5,
    "comments": "Excellent candidate",
    "decision": "selected"
  }'
```

## 📊 Database Tables

All interview tables are created in your SQLite database:

```sql
-- View interview rounds
SELECT * FROM interview_rounds;

-- View scheduled interviews
SELECT * FROM interviews;

-- View interview assignments
SELECT * FROM interview_assignments;

-- View evaluations
SELECT * FROM interview_evaluations;

-- View recordings
SELECT * FROM interview_recordings;

-- View notifications
SELECT * FROM interview_notifications;
```

## 🔧 Troubleshooting

### Backend Not Starting
```bash
cd backend/core-api
python -c "from app.main import app; print('OK')"
# If error, check dependencies
pip install -r requirements.txt
```

### Frontend Not Starting
```bash
cd frontend-next
npm install
npm run dev
```

### Database Issues
```bash
cd backend/core-api
python migrations/add_interview_tables.py
```

### Port Already in Use
```bash
# Backend (change port)
uvicorn app.main:app --reload --port 8002

# Frontend (change port)
PORT=3001 npm run dev
```

## 🎨 UI Components

### Company Dashboard
- **Stats Cards:** Upcoming, Completed, Pending Evaluations, Total Candidates
- **Candidate Table:** Full list with status, ratings, scheduled dates
- **Analytics Tab:** Visual charts and statistics

### Student Dashboard
- **Upcoming Interviews:** Cards with join buttons
- **Interview History:** Past interviews with status
- **Interview Details:** Meeting links, interviewer info, notes

### Schedule Form
- **Round Selection:** Dropdown of available rounds
- **Date/Time Picker:** Schedule interview
- **Mode Selection:** Google Meet, Zoom, Built-in, In-person
- **Interviewer Management:** Add multiple interviewers

### Evaluation Form
- **Rating Sliders:** 1-5 scale for each category
- **Text Areas:** Strengths, weaknesses, comments
- **Decision Dropdown:** Select, Reject, Next Round, On Hold

## 📱 Mobile Responsive

All components are mobile-responsive:
- ✅ Dashboard cards stack on mobile
- ✅ Tables scroll horizontally
- ✅ Forms adapt to screen size
- ✅ Touch-friendly buttons

## 🌙 Dark Mode

Full dark mode support:
- ✅ All components support dark mode
- ✅ Automatic theme detection
- ✅ Smooth transitions
- ✅ Proper contrast ratios

## 🔐 Authentication

All endpoints require authentication:
```javascript
// Frontend automatically adds token
// Token stored in localStorage and cookies
// Automatic logout on 401 response
```

## 📈 Performance Tips

1. **Use Pagination:** For large interview lists
2. **Filter by Status:** Reduce data load
3. **Cache Dashboard Stats:** Update periodically
4. **Lazy Load Components:** Import on demand

## 🎓 Best Practices

### For Companies
1. Create all interview rounds before scheduling
2. Assign primary interviewer for coordination
3. Add detailed notes for each interview
4. Submit evaluations promptly
5. Review analytics regularly

### For Students
1. Check dashboard daily for updates
2. Join interviews 5 minutes early
3. Test meeting links beforehand
4. Keep profile updated

### For Developers
1. Use TypeScript types for type safety
2. Handle errors gracefully
3. Add loading states
4. Validate inputs on both frontend and backend
5. Log important events

## 🚀 Production Deployment

### Environment Variables
```bash
# Backend (.env)
DATABASE_URL=postgresql://user:pass@host/db
REDIS_URL=redis://host:6379/0
JWT_SECRET_KEY=your-secret-key
GOOGLE_CALENDAR_API_KEY=your-key
ZOOM_API_KEY=your-key

# Frontend (.env.local)
NEXT_PUBLIC_API_URL=https://api.yourapp.com
```

### Build Commands
```bash
# Backend
cd backend/core-api
pip install -r requirements.txt
python migrations/add_interview_tables.py

# Frontend
cd frontend-next
npm install
npm run build
npm start
```

## 📞 Support Resources

- **Documentation:** INTERVIEW_MODULE_README.md
- **Setup Guide:** INTERVIEW_MODULE_SETUP.md
- **Test Results:** SYSTEM_TEST_RESULTS.md
- **API Docs:** http://127.0.0.1:8001/docs

## ✅ Checklist

- [x] Backend running on port 8001
- [x] Frontend running on port 3000
- [x] Database tables created
- [x] No compilation errors
- [x] All imports working
- [x] API endpoints accessible
- [x] Frontend pages loading
- [ ] Test interview scheduling
- [ ] Test evaluation submission
- [ ] Test analytics view
- [ ] Configure external integrations (optional)

---

**System Status:** ✅ OPERATIONAL
**Ready for:** Development & Testing
**Next Step:** Test the interview flow!
