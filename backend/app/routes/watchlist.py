
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Watchlist

router = APIRouter(
    prefix="/api/watchlist",
    tags=["Watchlist"]
)

@router.get("/")
def get_watchlist(db: Session = Depends(get_db)):
    return db.query(Watchlist).order_by(Watchlist.created_at.desc()).all()


@router.post("/{symbol}")
def add_to_watchlist(symbol: str, db: Session = Depends(get_db)):
    symbol = symbol.upper().strip()

    if not symbol:
        raise HTTPException(status_code=400, detail="Invalid stock symbol")

    existing = db.query(Watchlist).filter(
        Watchlist.symbol == symbol
    ).first()

    if existing:
        raise HTTPException(status_code=409, detail="Stock already exists in watchlist")

    stock = Watchlist(symbol=symbol)

    db.add(stock)
    db.commit()
    db.refresh(stock)

    return stock


@router.delete("/{symbol}")
def remove_from_watchlist(symbol: str, db: Session = Depends(get_db)):
    stock = db.query(Watchlist).filter(
        Watchlist.symbol == symbol.upper()
    ).first()

    if not stock:
        raise HTTPException(status_code=404, detail="Stock not found in watchlist")

    db.delete(stock)
    db.commit()

    return {"message": f"{symbol.upper()} removed from watchlist"}
