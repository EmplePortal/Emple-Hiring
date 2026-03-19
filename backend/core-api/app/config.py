from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "Recruitment Platform Core API"
    environment: str = "development"
    database_url: str = "sqlite:///./recruitment_dev.db"
    redis_url: str = "redis://localhost:6379/0"
    jwt_secret_key: str = "CHANGE_ME_SECRET_KEY"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    class Config:
        env_file = ".env"


settings = Settings()
