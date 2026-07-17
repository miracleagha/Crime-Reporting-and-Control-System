"""FastAPI application factory with lifespan events."""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.config import get_settings
from app.database import init_db
from app.models.user import User


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan - startup and shutdown events."""
    settings = get_settings()

    # Initialize database
    client = await init_db()

    # Create uploads directory
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs(os.path.join(settings.UPLOAD_DIR, "reports"), exist_ok=True)

    # Create admin user if not exists
    existing_admin = await User.find_one(User.email == settings.ADMIN_EMAIL)
    if not existing_admin:
        from datetime import datetime

        admin_user = User(
            email=settings.ADMIN_EMAIL,
            full_name="System Administrator",
            hashed_password=settings.ADMIN_PASSWORD_HASH,
            role="admin",
            is_active=True,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow(),
        )
        await admin_user.insert()
        print(f"Admin user created: {settings.ADMIN_EMAIL}")

    yield

    # Shutdown - close MongoDB connection
    client.close()


# Rate limiter
limiter = Limiter(key_func=get_remote_address)

# Create FastAPI app
app = FastAPI(
    title="Crime Reporting & Control System API",
    description=(
        "A comprehensive API for reporting crimes, tracking report status, "
        "and managing crime control measures. Supports file uploads, "
        "email notifications, and role-based access control."
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Store limiter in app state
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS middleware - allow all origins
settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Security headers middleware
@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    """Add security headers to all responses."""
    response: Response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response


# Include routers
from app.routers.auth import router as auth_router
from app.routers.reports import router as reports_router
from app.routers.admin import router as admin_router
from app.routers.files import router as files_router

app.include_router(auth_router)
app.include_router(reports_router)
app.include_router(admin_router)
app.include_router(files_router)


# Apply rate limiting to auth endpoints
@app.middleware("http")
async def rate_limit_auth(request: Request, call_next):
    """Apply rate limiting specifically to auth endpoints."""
    # Rate limiting is handled by slowapi decorators on specific endpoints
    return await call_next(request)


# Health check
@app.get("/health", tags=["Health"])
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "version": "1.0.0"}


@app.get("/", tags=["Root"])
async def root():
    """Root endpoint with API info."""
    return {
        "message": "Crime Reporting & Control System API",
        "version": "1.0.0",
        "docs": "/docs",
        "redoc": "/redoc",
    }
