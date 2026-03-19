import requests

# Replace with your actual token and IDs
COMPANY_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxNCIsInJvbGUiOiJjb21wYW55IiwiZXhwIjoxNzczNzMzNzA0fQ.y2ECBwALH4tQtz7RSe6aXkd8gG8oeqgHMWYIFNjw1Mg"
APPLICATION_ID = 2 # Assuming STUDENT2's application is ID 2
ASSESSMENT_ID = "87f3b5b7-1da3-4b40-87b7-1fa93a64b984" # SDE TEST

headers = {
    "Authorization": f"Bearer {COMPANY_TOKEN}"
}

data = {
    "assessment_id": ASSESSMENT_ID
}

response = requests.post(f"http://localhost:8001/company/applications/{APPLICATION_ID}/assign-assessment", headers=headers, json=data)

print(response.status_code)
print(response.json())
