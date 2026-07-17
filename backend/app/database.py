"""MongoDB async client and Beanie initialization."""

from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie

from app.config import get_settings
from app.models.user import User
from app.models.crime_report import CrimeReport
from app.models.crime_control_measure import CrimeControlMeasure
from app.models.audit_log import AuditLog


async def init_db():
    """Initialize MongoDB connection and Beanie ODM."""
    settings = get_settings()
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    database = client[settings.DB_NAME]

    await init_beanie(
        database=database,
        document_models=[
            User,
            CrimeReport,
            CrimeControlMeasure,
            AuditLog,
        ],
    )
    return client
