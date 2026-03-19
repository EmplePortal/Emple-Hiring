import requests

BASE_URL = "http://localhost:8001"

endpoints = [
    "/assessment",
    "/assessment/blueprints",
    "/assessment/question-banks",
    "/assessment/",
    "/assessment/blueprints/",
    "/assessment/question-banks/",
]

for ep in endpoints:
    url = BASE_URL + ep
    try:
        resp = requests.get(url)
        print(f"GET {url} -> {resp.status_code}")
    except Exception as e:
        print(f"GET {url} -> FAILED: {str(e)}")
