import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from app.core.config import settings

try:
    import aiosqlite
    has_aiosqlite = True
except ImportError:
    has_aiosqlite = False

db_url = settings.DATABASE_URL
if "sqlite" in db_url:
    if has_aiosqlite:
        if not db_url.startswith("sqlite+aiosqlite://"):
            db_url = "sqlite+aiosqlite:///" + db_url.split(":///")[-1]
    else:
        db_url = "sqlite:///" + db_url.split(":///")[-1]

connect_args = {"check_same_thread": False} if "sqlite" in db_url else {}

if db_url.startswith("sqlite+aiosqlite://") or db_url.startswith("mysql+asyncmy://"):
    engine = create_async_engine(
        db_url,
        echo=False,
        future=True,
        connect_args=connect_args
    )
else:
    # Standard engine wrapped with async session adapter if needed
    engine = create_async_engine(
        db_url,
        echo=False,
        future=True,
        connect_args=connect_args
    )

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False
)

Base = declarative_base()

async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()

