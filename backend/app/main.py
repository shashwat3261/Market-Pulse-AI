
from app.routes.stocks import router as stocks_router
from app.routes.predictions import router as predictions_router
from app.routes.watchlist import router as watchlist_router
from app.routes.news import router as news_router
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from app.database import engine, Base
from app import models


app = FastAPI(
    title="MarketPulse AI",
    description="AI-powered stock market analysis and prediction platform",
    version="1.0.0"
)
app.include_router(stocks_router)
app.include_router(predictions_router)
app.include_router(watchlist_router)
app.include_router(news_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "https://market-pulse-ai-gamma.vercel.app"
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {
        "message": "Welcome to MarketPulse AI",
        "status": "Running"
    }

@app.get("/health")
def health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"status": "healthy", "database": "connected"}
    except Exception:
        return {"status": "unhealthy", "database": "disconnected"}

Base.metadata.create_all(bind=engine)