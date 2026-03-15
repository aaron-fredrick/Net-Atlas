from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "NetAtlas"
    VERSION: str = "1.0.0"
    API_PREFIX: str = "/api/v1"
    DEBUG: bool = True
    
    # Scanner Settings
    DEFAULT_TIMEOUT: int = 2
    MAX_THREADS: int = 100
    
    class Config:
        case_sensitive = True

settings = Settings()
