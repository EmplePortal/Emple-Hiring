# Quick Guide: Creating Interview Rounds

## Why You Need This
Before you can schedule interviews, you need to create interview rounds for each job. This is a one-time setup per job.

## Method 1: Using cURL (Command Line)

### Step 1: Get Your Auth Token
Login to your platform and get your authentication token from the browser's developer tools (Network tab → any API request → Headers → Authorization).

### Step 2: Create Rounds

```bash
# Technical Round
curl -X POST "http://localhost:8001/interviews/rounds" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "job_id": 1,
    "round_name": "Technical Round",
    "round_type": "technical",
    "round_order": 1,
    "duration_minutes": 60,
    "description": "Technical assessment and coding interview"
  }'

# Managerial Round
curl -X POST "http://localhost:8001/interviews/rounds" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "job_id": 1,
    "round_name": "Managerial Round",
    "round_type": "managerial",
    "round_order": 2,
    "duration_minutes": 45,
    "description": "Discussion with hiring manager"
  }'

# HR Round
curl -X POST "http://localhost:8001/interviews/rounds" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "job_id": 1,
    "round_name": "HR Round",
    "round_type": "hr",
    "round_order": 3,
    "duration_minutes": 30,
    "description": "HR discussion and offer details"
  }'
```

## Method 2: Using Python Script

Create a file `create_rounds.py`:

```python
import requests

# Configuration
BASE_URL = "http://localhost:8001"
TOKEN = "YOUR_TOKEN_HERE"  # Get from browser dev tools
JOB_ID = 1  # Change to your job ID

headers = {
    "Authorization": f"Bearer {TOKEN}",
    "Content-Type": "application/json"
}

# Define rounds
rounds = [
    {
        "job_id": JOB_ID,
        "round_name": "Technical Round",
        "round_type": "technical",
        "round_order": 1,
        "duration_minutes": 60,
        "description": "Technical assessment and coding interview"
    },
    {
        "job_id": JOB_ID,
        "round_name": "Managerial Round",
        "round_type": "managerial",
        "round_order": 2,
        "duration_minutes": 45,
        "description": "Discussion with hiring manager"
    },
    {
        "job_id": JOB_ID,
        "round_name": "HR Round",
        "round_type": "hr",
        "round_order": 3,
        "duration_minutes": 30,
        "description": "HR discussion and offer details"
    }
]

# Create rounds
for round_data in rounds:
    response = requests.post(
        f"{BASE_URL}/interviews/rounds",
        headers=headers,
        json=round_data
    )
    if response.status_code == 201:
        print(f"✓ Created: {round_data['round_name']}")
    else:
        print(f"✗ Failed: {round_data['round_name']} - {response.text}")
```

Run it:
```bash
python create_rounds.py
```

## Method 3: Using Postman

1. Open Postman
2. Create a new POST request
3. URL: `http://localhost:8001/interviews/rounds`
4. Headers:
   - `Authorization`: `Bearer YOUR_TOKEN_HERE`
   - `Content-Type`: `application/json`
5. Body (raw JSON):
```json
{
  "job_id": 1,
  "round_name": "Technical Round",
  "round_type": "technical",
  "round_order": 1,
  "duration_minutes": 60,
  "description": "Technical assessment and coding interview"
}
```
6. Click Send
7. Repeat for other rounds

## Method 4: Using Browser Console

1. Open your platform in browser
2. Login as company user
3. Open Developer Tools (F12)
4. Go to Console tab
5. Paste and run:

```javascript
// Configuration
const jobId = 1; // Change to your job ID

const rounds = [
  {
    job_id: jobId,
    round_name: "Technical Round",
    round_type: "technical",
    round_order: 1,
    duration_minutes: 60,
    description: "Technical assessment and coding interview"
  },
  {
    job_id: jobId,
    round_name: "Managerial Round",
    round_type: "managerial",
    round_order: 2,
    duration_minutes: 45,
    description: "Discussion with hiring manager"
  },
  {
    job_id: jobId,
    round_name: "HR Round",
    round_type: "hr",
    round_order: 3,
    duration_minutes: 30,
    description: "HR discussion and offer details"
  }
];

// Create rounds
for (const round of rounds) {
  fetch('http://localhost:8001/interviews/rounds', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token')}` // Adjust if token is stored differently
    },
    body: JSON.stringify(round)
  })
  .then(res => res.json())
  .then(data => console.log('✓ Created:', round.round_name, data))
  .catch(err => console.error('✗ Failed:', round.round_name, err));
}
```

## Round Types Available

- `technical` - Technical assessment, coding, system design
- `managerial` - Manager interview, leadership discussion
- `hr` - HR round, culture fit, compensation
- `behavioral` - Behavioral questions, soft skills
- `case_study` - Case study presentation, problem solving

## Common Round Configurations

### Software Engineer
```json
[
  {"round_name": "Technical Screening", "round_type": "technical", "round_order": 1, "duration_minutes": 45},
  {"round_name": "Coding Interview", "round_type": "technical", "round_order": 2, "duration_minutes": 60},
  {"round_name": "System Design", "round_type": "technical", "round_order": 3, "duration_minutes": 60},
  {"round_name": "Hiring Manager", "round_type": "managerial", "round_order": 4, "duration_minutes": 45},
  {"round_name": "HR Discussion", "round_type": "hr", "round_order": 5, "duration_minutes": 30}
]
```

### Product Manager
```json
[
  {"round_name": "Product Sense", "round_type": "case_study", "round_order": 1, "duration_minutes": 60},
  {"round_name": "Execution", "round_type": "case_study", "round_order": 2, "duration_minutes": 60},
  {"round_name": "Behavioral", "round_type": "behavioral", "round_order": 3, "duration_minutes": 45},
  {"round_name": "Leadership", "round_type": "managerial", "round_order": 4, "duration_minutes": 45},
  {"round_name": "HR Round", "round_type": "hr", "round_order": 5, "duration_minutes": 30}
]
```

### Data Scientist
```json
[
  {"round_name": "Technical Screening", "round_type": "technical", "round_order": 1, "duration_minutes": 45},
  {"round_name": "ML Case Study", "round_type": "case_study", "round_order": 2, "duration_minutes": 90},
  {"round_name": "Coding Round", "round_type": "technical", "round_order": 3, "duration_minutes": 60},
  {"round_name": "Hiring Manager", "round_type": "managerial", "round_order": 4, "duration_minutes": 45},
  {"round_name": "HR Discussion", "round_type": "hr", "round_order": 5, "duration_minutes": 30}
]
```

### Entry Level / Intern
```json
[
  {"round_name": "Technical Interview", "round_type": "technical", "round_order": 1, "duration_minutes": 45},
  {"round_name": "Hiring Manager", "round_type": "managerial", "round_order": 2, "duration_minutes": 30},
  {"round_name": "HR Round", "round_type": "hr", "round_order": 3, "duration_minutes": 20}
]
```

## Verification

After creating rounds, verify they were created:

```bash
curl -X GET "http://localhost:8001/interviews/rounds/job/1" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

Or in browser console:
```javascript
fetch('http://localhost:8001/interviews/rounds/job/1', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('token')}`
  }
})
.then(res => res.json())
.then(data => console.log('Rounds:', data));
```

## Troubleshooting

### Error: 401 Unauthorized
- Your token is invalid or expired
- Login again and get a fresh token

### Error: 404 Not Found (Job)
- The job_id doesn't exist
- Check your job ID in the Jobs page

### Error: 403 Forbidden
- You're not logged in as a company user
- Login with company account

### Error: 422 Validation Error
- Check your JSON syntax
- Ensure all required fields are present
- Verify round_type is one of the valid values

## Next Steps

Once you've created interview rounds:
1. Go to Applicants page
2. Find a shortlisted candidate
3. Click "Schedule" button
4. Select the round you just created
5. Fill in interview details
6. Submit!

## Future Enhancement

A visual UI for managing interview rounds will be added in the next iteration, making this process much easier. For now, use one of the methods above to create rounds for your jobs.
