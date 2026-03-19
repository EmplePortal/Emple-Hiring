from sqlalchemy import Column, ForeignKey, Integer, UniqueConstraint

from app.db.session import Base


class JobEligibilityCollege(Base):
    __tablename__ = "job_eligibility_colleges"
    __table_args__ = (UniqueConstraint("job_id", "college_id", name="uq_job_college"),)

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=False)
    college_id = Column(Integer, ForeignKey("colleges.id"), nullable=False)

