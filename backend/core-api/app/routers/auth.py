from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.security import verify_password, get_password_hash, create_access_token
from app.db.models.user import User, UserRoleEnum
from app.db.models.student import Student
from app.db.models.company import Company
from app.db.models.college import College
from app.db.session import get_db
from app.schemas.auth import LoginRequest, TokenResponse
from app.schemas.user import UserCreate, UserOut


router = APIRouter()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


@router.post("/register/")
def register_user(payload: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    user = User(
        email=payload.email,
        full_name=payload.full_name,
        role=UserRoleEnum(payload.role),
        password_hash=get_password_hash(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Automatically create the corresponding profile
    if user.role == UserRoleEnum.student:
        student = Student(user_id=user.id)
        db.add(student)
    elif user.role == UserRoleEnum.company:
        company = Company(user_id=user.id, name=user.full_name) # Default name to full_name
        db.add(company)
    elif user.role == UserRoleEnum.college:
        college = College(user_id=user.id, name="Update College Name") # Placeholder
        db.add(college)
    
    db.commit()
    return user


@router.post("/login/")
def login(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")

    token = create_access_token(subject=str(user.id), role=user.role.value)
    print(f"====== LOGIN TOKEN FOR {user.email}: {token} ======")
    user_out = UserOut.from_orm(user)
    return TokenResponse(access_token=token, user=user_out)

