# Express Backend API Reference

Base URL: `http://localhost:8001`

## Authentication

### Register
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "full_name": "John Doe",
  "role": "student|company|college|admin",
  "password": "password123"
}
```

### Login
```http
POST /auth/login
Content-Type: application/json

{
  "username": "user@example.com",
  "password": "password123"
}
```

Response:
```json
{
  "access_token": "jwt_token_here",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "full_name": "John Doe",
    "role": "student",
    "is_active": true
  }
}
```

## Jobs

### List Jobs
```http
GET /jobs
Authorization: Bearer {token}
```

### Get Job Details
```http
GET /jobs/:id
Authorization: Bearer {token}
```

### Apply for Job
```http
POST /jobs/:id/apply
Authorization: Bearer {token}
```

## Company Endpoints

All company endpoints require `Authorization: Bearer {token}` and company role.

### Profile
```http
GET /company/profile
PUT /company/profile
Body: {
  "name": "Company Name",
  "description": "Description",
  "industry": "Tech",
  "location": "City",
  "website": "https://example.com"
}
```

### Jobs Management
```http
GET /company/jobs
POST /company/jobs
GET /company/jobs/:job_id
PUT /company/jobs/:job_id
GET /company/jobs/:job_id/applications
```

### Applicant Management
```http
GET /company/applicants
POST /company/applications/:id/status
POST /company/applications/:id/assign-assessment
POST /company/applications/:id/shortlist
POST /company/applications/:id/reject
POST /company/applications/:id/offer
```

## College Endpoints

All college endpoints require `Authorization: Bearer {token}` and college role.

### Profile
```http
GET /college/profile
PUT /college/profile
```

### Student Management
```http
GET /college/students
PATCH /college/students/:id/verify
PATCH /college/students/:id/placement-status
```

### Jobs & Drives
```http
GET /college/jobs
GET /college/drives
POST /college/drives
POST /college/drives/:id/confirm
```

## Student Endpoints

All student endpoints require `Authorization: Bearer {token}` and student role.

### Profile
```http
GET /student/profile
PUT /student/profile
```

### File Uploads
```http
POST /student/photo/upload
Content-Type: multipart/form-data
Field: file

POST /student/document/upload
Content-Type: multipart/form-data
Field: file

POST /student/resume/upload
Content-Type: multipart/form-data
Field: file (PDF only)

DELETE /student/resume
```

### Jobs & Applications
```http
GET /student/jobs?hiring_type=campus|off-campus
GET /student/applications
```

## Notifications

```http
GET /notifications
Authorization: Bearer {token}

PATCH /notifications/:id/read
Authorization: Bearer {token}
```

## Static Files

Static files are served from `/static`:
- Profile photos: `/static/profile_photos/{filename}`
- Resumes: `/static/resumes/{filename}`
- Documents: `/static/documents/{filename}`

## Error Responses

### 400 Bad Request
```json
{
  "detail": "Error message"
}
```

### 401 Unauthorized
```json
{
  "detail": "Missing or invalid authorization header"
}
```

### 403 Forbidden
```json
{
  "detail": "Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "detail": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "detail": "Internal server error"
}
```

## Authentication Flow

1. Register or login to get JWT token
2. Include token in all subsequent requests:
   ```
   Authorization: Bearer {your_jwt_token}
   ```
3. Token expires in 1 hour
4. On 401 error, redirect to login

## Role-Based Access

- **Student**: Can view jobs, apply, manage profile, upload documents
- **Company**: Can post jobs, manage applicants, assign assessments
- **College**: Can manage students, verify profiles, coordinate placement drives
- **Admin**: Can manage all entities (to be implemented)

## Database

The backend uses SQLite database at:
`../backend/core-api/recruitment_dev.db`

All data is persisted in this database, shared with the original FastAPI backend.
