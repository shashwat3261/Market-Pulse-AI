
from sqlalchemy import Column, Integer, String, Numeric, Date, DateTime, func
from app.database import Base


class StockPrediction(Base):
    __tablename__ = "stock_predictions"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String(20), nullable=False, index=True)
    predicted_for = Column(Date, nullable=False)
    predicted_price = Column(Numeric(12, 2), nullable=False)
    actual_price = Column(Numeric(12, 2), nullable=True)
    model_name = Column(String(50), default="LSTM")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Watchlist(Base):
    __tablename__ = "watchlist"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String(20), nullable=False, unique=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())