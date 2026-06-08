from pathlib import Path

from pydantic_settings import BaseSettings


BACKEND_DIR = Path(__file__).resolve().parents[1]
PROJECT_DIR = BACKEND_DIR.parent


class Settings(BaseSettings):
    app_name: str = "FraudOps Sentinel"
    env: str = "development"

    elasticsearch_url: str = "http://localhost:9200"

    fraud_high_risk_threshold: int = 70
    fraud_critical_risk_threshold: int = 85

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash"

    class Config:
        env_file = (
            PROJECT_DIR / ".env",
            BACKEND_DIR / ".env",
        )
        env_file_encoding = "utf-8"


settings = Settings()
