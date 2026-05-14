from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://user:pass@localhost:5432/ease_dashboard"

    # AWS Cognito
    COGNITO_REGION: str = "us-east-1"
    COGNITO_USER_POOL_ID: str = ""
    COGNITO_APP_CLIENT_ID: str = ""
    COGNITO_DOMAIN: str = ""

    # AWS S3
    S3_BUCKET: str = "ease-dashboard-documents"
    S3_REGION: str = "us-east-1"

    # App
    APP_NAME: str = "EASE Dashboard"
    API_PREFIX: str = "/api/v1"
    CORS_ORIGINS: list[str] = [
        "https://easecompliance.ai",
        "http://localhost:3000",
    ]

    # Redis
    REDIS_URL: str = ""  # e.g. redis://ease-dashboard-cache.xxx.cache.amazonaws.com:6379

    # Stripe (EASE platform billing)
    STRIPE_SECRET_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""

    # Stripe — Elite Registered Agent (separate account)
    STRIPE_SECRET_KEY_ELITE_RA: str = ""
    STRIPE_WEBHOOK_SECRET_ELITE_RA: str = ""

    # Credential encryption (Fernet key for client_credentials passwords)
    CREDENTIAL_ENCRYPTION_KEY: str = ""

    # Microsoft Graph API (for Teams/Outlook calendar integration)
    MICROSOFT_CLIENT_ID: str = ""
    MICROSOFT_CLIENT_SECRET: str = ""
    MICROSOFT_TENANT_ID: str = "common"
    MICROSOFT_REDIRECT_URI: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
