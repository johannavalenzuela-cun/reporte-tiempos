from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/tempocheck"
    secret_key: str = "clave-de-desarrollo"
    token_minutos: int = 480
    cors_origins: str = "http://localhost:4200"
    zona_horaria: str = "America/Bogota"
    horas_semana: float = 44

    @property
    def origins(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
