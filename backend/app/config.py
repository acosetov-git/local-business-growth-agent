from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    # OpenRouter
    openrouter_api_key: str = ""
    primary_model: str = "anthropic/claude-sonnet-4"
    compare_model: str = "openai/gpt-4o"
    openrouter_base_url: str = "https://openrouter.ai/api/v1"

    # Optional integrations
    firecrawl_api_key: str = ""
    enable_firecrawl: bool = False
    serper_api_key: str = ""
    enable_serper: bool = False
    # How many nearby competitors to fetch (paginated, ~10 per Serper request).
    serper_places_limit: int = 6
    # How many competitor websites to scrape via Firecrawl (0 disables; needs
    # both use_serper and use_firecrawl on the request).
    competitor_scrape_limit: int = 5

    # App
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
