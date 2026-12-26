# MarketPulse AI – Stock Market Intelligence Platform

A full-stack stock market dashboard that combines historical stock analysis, LSTM-based price forecasting, watchlist management, and financial news sentiment analysis.

## Features

- **Market Overview:** Interactive stock price charts and market dashboard.
- **Stock Explorer:** Search stocks and analyze historical prices across different time periods.
- **AI Predictions:** Predict stock prices using a PyTorch-based LSTM model.
- **Prediction Evaluation:** Evaluate model performance using MAE and RMSE.
- **Watchlist:** Add, remove, and track favourite stocks with persistent storage.
- **Market News:** Fetch financial news and analyze sentiment using VADER.
- **Dashboard Settings:** Customize default stock, chart period, and notification preferences.
## Screenshots

### Overview Dashboard
![Overview Dashboard](screenshots/dashboard.png)

### AI Predictions
![AI Predictions](screenshots/predictions.png)

### Stock Explorer
![Stock Explorer](screenshots/stock-explorer.png)

### Watchlist
![Watchlist](screenshots/watchlist.png)

### Market News
![Market News](screenshots/market-news.png)

### Settings
![Settings](screenshots/settings.png)


## Tech Stack


**Frontend**
- React.js
- Vite
- Recharts
- Axios
- Lucide React

**Backend**
- Python
- FastAPI
- SQLAlchemy
- PostgreSQL

**Machine Learning**
- PyTorch
- LSTM
- Scikit-learn
- VADER Sentiment Analysis

**Data Source**
- Yahoo Finance

## Project Structure

```text
marketpulse/
├── backend/
│   └── app/
│       ├── models.py
│       ├── routes/
│       └── main.py
│
├── frontend/
│   └── src/
│       ├── services/
│       ├── App.jsx
│       └── App.css
│
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/shashwat3261/Market-Pulse-AI.git
cd marketpulse
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

**Windows:**
```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your PostgreSQL database connection and create the `marketpulse` database.

Start the backend:

```bash
uvicorn app.main:app --reload
```

Backend API: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## Machine Learning

MarketPulse AI uses a Long Short-Term Memory (LSTM) neural network to analyze historical stock prices and generate experimental price forecasts.

Model performance is evaluated using:

- Mean Absolute Error (MAE)
- Root Mean Squared Error (RMSE)

Financial news sentiment is analyzed using VADER.

## Disclaimer

Stock predictions are experimental and intended for educational purposes only. They should not be considered financial advice or used as guaranteed investment recommendations.

## Author

Developed as a full-stack machine learning project.
