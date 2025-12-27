from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    VULN_DETECTOR_URL: str = "http://localhost:8001"
    API_PORT: int = 8002

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()

