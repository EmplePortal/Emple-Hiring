from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.db.session import Base, engine
from .routers import (
    auth,
    jobs,
    applications,
    company,
    college,
    student,
    admin,
    notifications,
    assessment,
    interviews,
)


def create_app() -> FastAPI:
    app = FastAPI(title="Recruitment Platform Core API", version="0.1.0")

    # DB initialization
    Base.metadata.create_all(bind=engine)

    # Mount static files
    if not os.path.exists("static/resumes"):
        os.makedirs("static/resumes")
    if not os.path.exists("static/documents"):
        os.makedirs("static/documents")
    if not os.path.exists("static/profile_photos"):
        os.makedirs("static/profile_photos")
    app.mount("/static", StaticFiles(directory="static"), name="static")

    # Include routers
    app.include_router(auth.router, prefix="/auth", tags=["auth"])
    app.include_router(jobs.router, prefix="/jobs", tags=["jobs"])
    app.include_router(applications.router, prefix="/applications", tags=["applications"])
    app.include_router(company.router, prefix="/company", tags=["company"])
    app.include_router(college.router, prefix="/college", tags=["college"])
    app.include_router(student.router, prefix="/student", tags=["student"])
    app.include_router(admin.router, prefix="/admin", tags=["admin"])
    app.include_router(notifications.router, prefix="/notifications", tags=["notifications"])
    app.include_router(assessment.router, prefix="/assessment", tags=["assessment"])
    app.include_router(interviews.router, prefix="/interviews", tags=["interviews"])

    # CORS Middleware added LAST to be OUTERMOST for response
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:3001",
            "http://127.0.0.1:3001",
            "http://localhost:3002",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health")
    def health_check():
        return {"status": "ok"}

    return app


app = create_app()
