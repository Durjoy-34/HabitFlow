import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from app.core.config import settings
from app.core.database import engine, Base, AsyncSessionLocal
from app.services.seed_service import seed_initial_data

from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.habits import router as habits_router
from app.api.v1.friends import router as friends_router
from app.api.v1.leaderboard import router as leaderboard_router
from app.api.v1.rewards import router as rewards_router
from app.api.v1.notifications import router as notifications_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    # Seed initial badges & rewards catalog
    async with AsyncSessionLocal() as session:
        await seed_initial_data(session)

    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="2.0.0",
    description="HabitFlow — Database-Driven Habit Management System API",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers with API_V1_STR prefix
prefix = settings.API_V1_STR
app.include_router(auth_router, prefix=prefix)
app.include_router(users_router, prefix=prefix)
app.include_router(habits_router, prefix=prefix)
app.include_router(friends_router, prefix=prefix)
app.include_router(leaderboard_router, prefix=prefix)
app.include_router(rewards_router, prefix=prefix)
app.include_router(notifications_router, prefix=prefix)

# Serve Frontend static directory
frontend_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend"))
if os.path.exists(frontend_path):
    app.mount("/static", StaticFiles(directory=frontend_path), name="static")

    @app.get("/")
    def serve_index():
        return FileResponse(os.path.join(frontend_path, "index.html"))
