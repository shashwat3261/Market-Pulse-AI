import requests
from concurrent.futures import ThreadPoolExecutor, as_completed
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from urllib.parse import quote
from datetime import timezone
from fastapi import APIRouter, HTTPException, Query
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

router = APIRouter(
    prefix="/api/news",
    tags=["Market News"]
)

analyzer = SentimentIntensityAnalyzer()

DEFAULT_SYMBOLS = ["AAPL", "MSFT", "NVDA", "TSLA", "GOOGL"]


def analyze_sentiment(text):
    scores = analyzer.polarity_scores(text)
    compound = scores["compound"]

    if compound >= 0.05:
        label = "Positive"
    elif compound <= -0.05:
        label = "Negative"
    else:
        label = "Neutral"

    return {
        "label": label,
        "score": round(compound, 3)
    }


def fetch_stock_news(symbol):
    url = (
        "https://feeds.finance.yahoo.com/rss/2.0/headline"
        f"?s={quote(symbol)}&region=US&lang=en-US"
    )

    response = requests.get(
        url,
        headers={"User-Agent": "Mozilla/5.0"},
        timeout=15
    )
    response.raise_for_status()

    root = ET.fromstring(response.content)
    articles = []

    for item in root.findall(".//item"):
        title = item.findtext("title", default="")
        description = item.findtext("description", default="")
        link = item.findtext("link", default="")
        published = item.findtext("pubDate", default="")

        if not title:
            continue

        sentiment = analyze_sentiment(title + " " + description)

        try:
            published_date = parsedate_to_datetime(published)
            published_date = published_date.astimezone(timezone.utc).isoformat()
        except (TypeError, ValueError):
            published_date = None

        articles.append({
            "symbol": symbol,
            "title": title,
            "description": description,
            "link": link,
            "published": published_date,
            "sentiment": sentiment["label"],
            "sentiment_score": sentiment["score"]
        })

    return articles


@router.get("/")
def get_market_news(
    symbol: str | None = Query(default=None)
):
    symbols = [symbol.upper().strip()] if symbol else DEFAULT_SYMBOLS

    if any(not item or len(item) > 20 for item in symbols):
        raise HTTPException(
            status_code=400,
            detail="Invalid stock symbol"
        )

    all_articles = []
    seen_links = set()

    with ThreadPoolExecutor(max_workers=min(5, len(symbols))) as executor:
        futures = {
            executor.submit(fetch_stock_news, stock_symbol): stock_symbol
            for stock_symbol in symbols
        }

        for future in as_completed(futures):
            stock_symbol = futures[future]

            try:
                articles = future.result()

                for article in articles:
                    if article["link"] and article["link"] not in seen_links:
                        seen_links.add(article["link"])
                        all_articles.append(article)

            except (requests.RequestException, ET.ParseError) as error:
                print(f"Unable to fetch news for {stock_symbol}: {error}")

    all_articles.sort(
        key=lambda article: article["published"] or "",
        reverse=True
    )

    return {
        "total_articles": len(all_articles),
        "symbols": symbols,
        "data": all_articles
    }

    