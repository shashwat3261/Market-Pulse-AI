
from fastapi import APIRouter, HTTPException, Query
import yfinance as yf

router = APIRouter(
    prefix="/api/stocks",
    tags=["Stocks"]
)

@router.get("/{symbol}")
def get_stock_data(
    symbol: str,
    period: str = Query("1mo"),
):
    allowed_periods = ["1mo", "3mo", "6mo", "1y", "2y", "5y"]

    if period not in allowed_periods:
        raise HTTPException(
            status_code=400,
            detail="Invalid period selected"
        )

    try:
        stock = yf.Ticker(symbol.upper())
        history = stock.history(
            period=period,
            interval="1d",
            auto_adjust=False
        )

        if history.empty:
            raise HTTPException(
                status_code=404,
                detail="No stock data found for this symbol"
            )

        history = history.reset_index()

        records = []

        for _, row in history.iterrows():
            records.append({
                "date": row["Date"].strftime("%Y-%m-%d"),
                "open": round(float(row["Open"]), 2),
                "high": round(float(row["High"]), 2),
                "low": round(float(row["Low"]), 2),
                "close": round(float(row["Close"]), 2),
                "volume": int(row["Volume"])
            })

        return {
            "symbol": symbol.upper(),
            "period": period,
            "total_records": len(records),
            "data": records
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to fetch stock data: {str(error)}"
        )
