
from datetime import date
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import StockPrediction
import yfinance as yf
from datetime import timedelta
from app.ml.lstm_model import train_and_predict


router = APIRouter(
    prefix="/api/predictions",
    tags=["Predictions"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class PredictionCreate(BaseModel):
    symbol: str = Field(min_length=1, max_length=20)
    predicted_for: date
    predicted_price: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    model_name: str = Field(default="LSTM", max_length=50)


class PredictionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    symbol: str
    predicted_for: date
    predicted_price: Decimal
    actual_price: Optional[Decimal]
    model_name: str
    created_at: Optional[object]


@router.post("/", response_model=PredictionResponse)
def save_prediction(
    prediction: PredictionCreate,
    db: Session = Depends(get_db)
):
    new_prediction = StockPrediction(
        symbol=prediction.symbol.strip().upper(),
        predicted_for=prediction.predicted_for,
        predicted_price=prediction.predicted_price,
        model_name=prediction.model_name
    )

    try:
        db.add(new_prediction)
        db.commit()
        db.refresh(new_prediction)
        return new_prediction
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save prediction"
        )


@router.get("/{symbol}", response_model=list[PredictionResponse])
def get_prediction_history(
    symbol: str,
    db: Session = Depends(get_db)
):
    predictions = (
        db.query(StockPrediction)
        .filter(StockPrediction.symbol == symbol.upper())
        .order_by(StockPrediction.created_at.desc())
        .all()
    )

    return predictions
@router.post("/generate/{symbol}")
def generate_prediction(
    symbol: str,
    db: Session = Depends(get_db)
):
    try:
        stock = yf.Ticker(symbol.upper())
        history = stock.history(period="5y", interval="1d")

        if history.empty or len(history) < 100:
            raise HTTPException(
                status_code=404,
                detail="Insufficient stock data available"
            )

        prices = history["Close"].dropna().values

        result = train_and_predict(prices)

        predicted_for = date.today() + timedelta(days=1)

        new_prediction = StockPrediction(
            symbol=symbol.upper(),
            predicted_for=predicted_for,
            predicted_price=result["predicted_price"],
            model_name="LSTM"
        )

        db.add(new_prediction)
        db.commit()
        db.refresh(new_prediction)

        return {
            "symbol": symbol.upper(),
            "predicted_for": predicted_for,
            "predicted_price": result["predicted_price"],
            "mae": result["mae"],
            "rmse": result["rmse"],
            "model": "LSTM",
            "database_id": new_prediction.id
        }

    except HTTPException:
        raise

    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )
