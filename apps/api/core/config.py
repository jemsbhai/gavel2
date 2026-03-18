from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://localhost/gavel2"
    secret_key: str = "changeme"
    admin_password: str = "admin"
    min_views: int = 2
    timeout_minutes: float = 5.0
    disable_email: bool = False
    resend_api_key: Optional[str] = None
    email_from: str = "noreply@example.com"
    frontend_url: str = "http://localhost:3000"

    model_config = {"env_file": ".env"}


settings = Settings()
