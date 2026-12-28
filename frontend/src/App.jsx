
import { useEffect, useState } from "react";
import API from "./services/api";

import {
  LayoutDashboard,
  TrendingUp,
  BriefcaseBusiness,
  Newspaper,
  BrainCircuit,
  Settings,
  Search,
  Bell,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Activity,
  UserRound
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from "recharts";

import "./App.css";

function App() {
  const [active, setActive] = useState("Overview");
  const [symbol, setSymbol] = useState(
    () => localStorage.getItem("defaultStock") || "AAPL"
  );
  const [stockData, setStockData] = useState([]);
  const [period, setPeriod] = useState(
    () => localStorage.getItem("defaultPeriod") || "1mo"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [backendStatus, setBackendStatus] = useState("Connecting...");

  const [stocks, setStocks] = useState([]);
  const [showAddStock, setShowAddStock] = useState(false);
  const [newStockSymbol, setNewStockSymbol] = useState("");

  const [predictionSymbol, setPredictionSymbol] = useState("AAPL");
  const [prediction, setPrediction] = useState(null);
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [predictionError, setPredictionError] = useState("");
  const [predictionHistory, setPredictionHistory] = useState([]);
  const [predictionChartData, setPredictionChartData] = useState([]);
  const [explorerSymbol, setExplorerSymbol] = useState("AAPL");

  const [explorerSearch, setExplorerSearch] = useState("AAPL");
  const [explorerPeriod, setExplorerPeriod] = useState("3mo");
  const [explorerData, setExplorerData] = useState([]);
  const [explorerLoading, setExplorerLoading] = useState(false);
  const [explorerError, setExplorerError] = useState("");
  const [marketNews, setMarketNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [defaultStock, setDefaultStock] = useState(
    () => localStorage.getItem("defaultStock") || "AAPL"
  );

  const [defaultPeriod, setDefaultPeriod] = useState(
    () => localStorage.getItem("defaultPeriod") || "1mo"
  );

  const [notificationsEnabled, setNotificationsEnabled] = useState(
    () => localStorage.getItem("notificationsEnabled") !== "false"
  );
  // Check backend connection
  useEffect(() => {
    API.get("/")
      .then((response) => {
        setBackendStatus(response.data.message);
      })
      .catch(() => {
        setBackendStatus("Backend connection failed");
      });
  }, []);

  // Fetch selected stock data
  useEffect(() => {
    const fetchStockData = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await API.post(
          `/api/predictions/generate/${predictionSymbol}`,
          {},
          {
            timeout: 180000
          }
        );

        setStockData(response.data.data);
      } catch (err) {
        setError("Unable to fetch stock data.");
        setStockData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStockData();
  }, [symbol, period]);



  // Fetch saved watchlist from PostgreSQL
  useEffect(() => {
    const fetchWatchlist = async () => {
      try {
        const response = await API.get("/api/watchlist/");

        console.log("Saved Watchlist:", response.data);

        const savedStocks = response.data;

        const results = await Promise.all(
          savedStocks.map(async (stock) => {
            try {
              const stockResponse = await API.get(
                `/api/stocks/${stock.symbol}?period=1mo`
              );

              const data = stockResponse.data.data;

              if (!data.length) return null;

              const latest = data[data.length - 1];
              const previous = data[data.length - 2] || latest;

              const change =
                previous.close === 0
                  ? 0
                  : ((latest.close - previous.close) / previous.close) * 100;

              const names = {
                AAPL: "Apple Inc.",
                NVDA: "NVIDIA Corporation",
                TSLA: "Tesla Inc.",
                MSFT: "Microsoft Corp.",
                GOOGL: "Google"
              };

              return {
                symbol: stock.symbol,
                name: names[stock.symbol] || stock.symbol,
                price: `$${latest.close.toFixed(2)}`,
                change: `${change >= 0 ? "+" : ""}${change.toFixed(2)}%`,
                up: change >= 0
              };
            } catch (error) {
              console.error(`Unable to fetch ${stock.symbol}:`, error);
              return null;
            }
          })
        );

        setStocks(results.filter(Boolean));
      } catch (error) {
        console.error("Unable to fetch saved watchlist:", error);
      }
    };

    fetchWatchlist();
  }, []);

  const fetchMarketNews = async () => {
    setNewsLoading(true);
    setNewsError("");

    try {
      const response = await API.get("/api/news/");
      setMarketNews(response.data.data);
    } catch (error) {
      console.error("Unable to fetch market news:", error);
      setNewsError(
        error.response?.data?.detail ||
        "Unable to load market news. Please try again."
      );
    } finally {
      setNewsLoading(false);
    }
  };

  useEffect(() => {
    if (active === "Market News") {
      fetchMarketNews();
    }
  }, [active]);


  // Refresh watchlist every 15 minutes
  useEffect(() => {
    const refreshWatchlist = async () => {
      try {
        const updatedStocks = await Promise.all(
          stocks.map(async (stock) => {
            const response = await API.get(
              `/api/stocks/${stock.symbol}?period=1mo`
            );

            const data = response.data.data;

            if (!data.length) return stock;

            const latest = data[data.length - 1];
            const previous = data[data.length - 2] || latest;

            const change =
              previous.close === 0
                ? 0
                : ((latest.close - previous.close) / previous.close) * 100;

            return {
              ...stock,
              price: `$${latest.close.toFixed(2)}`,
              change: `${change >= 0 ? "+" : ""}${change.toFixed(2)}%`,
              up: change >= 0
            };
          })
        );

        setStocks(updatedStocks);
      } catch (error) {
        console.error("Unable to refresh watchlist:", error);
      }
    };

    const interval = setInterval(refreshWatchlist, 15 * 60 * 1000);

    return () => clearInterval(interval);
  }, [stocks.map((stock) => stock.symbol).join(",")]);

  // Add stock to watchlist
  const handleAddStock = async () => {
    const stockSymbol = newStockSymbol.trim().toUpperCase();

    if (!stockSymbol) return;

    if (stocks.some((stock) => stock.symbol === stockSymbol)) {
      alert("Stock already exists in your watchlist.");
      return;
    }

    try {
      const response = await API.get(
        `/api/stocks/${stockSymbol}?period=1mo`
      );

      const data = response.data.data;

      if (!data.length) {
        alert("No stock data found.");
        return;
      }

      await API.post(`/api/watchlist/${stockSymbol}`);
      const latest = data[data.length - 1];
      const previous = data[data.length - 2] || latest;

      const change =
        previous.close === 0
          ? 0
          : ((latest.close - previous.close) / previous.close) * 100;

      setStocks((current) => [
        ...current,
        {
          symbol: stockSymbol,
          name: stockSymbol,
          price: `$${latest.close.toFixed(2)}`,
          change: `${change >= 0 ? "+" : ""}${change.toFixed(2)}%`,
          up: change >= 0
        }
      ]);

      setNewStockSymbol("");
      setShowAddStock(false);
    } catch (error) {
      alert("Unable to find this stock. Check the ticker symbol.");
    }
  };

  // Fetch Stock Explorer data
  const fetchExplorerData = async () => {
    setExplorerLoading(true);
    setExplorerError("");

    try {
      const response = await API.get(
        `/api/stocks/${explorerSymbol}?period=${explorerPeriod}`
      );

      setExplorerData(response.data.data);
    } catch (error) {
      setExplorerData([]);
      setExplorerError(
        error.response?.data?.detail ||
        "Unable to fetch stock data."
      );
    } finally {
      setExplorerLoading(false);
    }
  };

  // Fetch prediction history
  const fetchPredictionHistory = async () => {
    try {
      const response = await API.get(
        `/api/predictions/${predictionSymbol}`
      );

      setPredictionHistory(response.data);
    } catch (error) {
      console.error("Unable to fetch prediction history:", error);
    }
  };

  // Generate AI stock prediction
  const generatePrediction = async () => {
    setPredictionLoading(true);
    setPredictionError("");
    setPrediction(null);

    try {
      const response = await API.post(
        `/api/predictions/generate/${predictionSymbol}`
      );

      setPrediction(response.data);

      const historyResponse = await API.get(
        `/api/stocks/${predictionSymbol}?period=3mo`
      );

      const historicalData = historyResponse.data.data;

      const chartData = historicalData.map((item) => ({
        date: item.date,
        actualPrice: item.close,
        predictedPrice: null
      }));

      if (chartData.length > 0) {
        chartData[chartData.length - 1].predictedPrice =
          chartData[chartData.length - 1].actualPrice;
      }

      chartData.push({
        date: response.data.predicted_for,
        actualPrice: null,
        predictedPrice: Number(response.data.predicted_price)
      });
      setPredictionChartData(chartData);

      await fetchPredictionHistory();
    } catch (error) {
      setPredictionError(
        error.response?.data?.detail ||
        "Unable to generate prediction."
      );
    } finally {
      setPredictionLoading(false);
    }
  };

  // Load stock data when Stock Explorer is opened
  useEffect(() => {
    if (active === "Stock Explorer") {
      fetchExplorerData();
    }
  }, [active, explorerSymbol, explorerPeriod]);

  // Load prediction history when AI Predictions page is opened
  useEffect(() => {
    if (active === "AI Predictions") {
      fetchPredictionHistory();
    }
  }, [active, predictionSymbol]);

  // Sidebar navigation
  const navigation = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Stock Explorer", icon: TrendingUp },
    { name: "Watchlist", icon: BriefcaseBusiness },
    { name: "AI Predictions", icon: BrainCircuit },
    { name: "Market News", icon: Newspaper }
  ];

  return (
    <div className="app-shell">

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Activity size={23} />
          </div>

          <div>
            <h2>
              MarketPulse <span>AI</span>
            </h2>
            <p>INTELLIGENCE PLATFORM</p>
          </div>
        </div>

        <p className="nav-label">WORKSPACE</p>

        <nav>
          {navigation.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${active === name ? "active" : ""}`}
              onClick={() => setActive(name)}
            >
              <Icon size={19} />
              {name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button
            className={`nav-item ${active === "Settings" ? "active" : ""}`}
            onClick={() => setActive("Settings")}
          >
            <Settings size={19} />
            Settings
          </button>

          <div className="profile">
            <div className="avatar">SM</div>

            <div>
              <strong>Market Analyst</strong>
              <small>Free Workspace</small>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">

        {/* Topbar */}
        <header className="topbar">
          <div className="breadcrumb">
            Workspace / <strong>{active}</strong>
          </div>

          <div className="top-actions">

            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search stocks..."
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.target.value.trim()) {
                    const value = e.target.value.trim().toUpperCase();
                    setExplorerSearch(value);
                    setExplorerSymbol(value);
                    setActive("Stock Explorer");
                  }
                }}
              />
              <span>Enter</span>
            </div>

            <button
              className="icon-button"
              disabled={!notificationsEnabled}
              onClick={() => setShowNotifications(!showNotifications)}
              title={notificationsEnabled ? "Notifications" : "Notifications disabled"}
            >
              <Bell size={19} />
            </button>
            {showNotifications && (
              <div className="notification-dropdown">
                <div className="notification-header">
                  <strong>Notifications</strong>
                  <span>Recent updates</span>
                </div>

                <div className="notification-empty">
                  <Bell size={24} />
                  <p>No new notifications</p>
                  <small>
                    Stock alerts and market updates will appear here.
                  </small>
                </div>
              </div>
            )}

            <button
              className="avatar"
              onClick={() => setShowAccount(!showAccount)}
            >
              SM
            </button>

            {showAccount && (
              <div className="account-dropdown">
                <div className="account-header">
                  <div className="avatar">SM</div>
                  <div>
                    <strong>My Account</strong>
                    <small>MarketPulse AI User</small>
                  </div>
                </div>

                <div className="account-divider"></div>

                <button onClick={() => {
                  setActive("Settings");
                  setShowAccount(false);
                }}>
                  <Settings size={16} />
                  Settings
                </button>

                <button onClick={() => setShowAccount(false)}>
                  <UserRound size={16} />
                  My Profile
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Dashboard */}
        <section className="dashboard">

          {/* Welcome Section */}
          <div className="welcome-row">
            <div>
              <p className="eyebrow">MARKET INTELLIGENCE</p>

              <h1>
                {active === "Overview" ? "Market Overview" : active}
              </h1>

              <p>Backend: {backendStatus}</p>

              <p className="subtitle">
                Your intelligent view of the financial markets.
              </p>
            </div>

            <button className="date-button">
              Today <ChevronDown size={16} />
            </button>
          </div>

          {/* Overview Page */}
          {active === "Overview" && (
            <>
              <div className="market-status">
                <span className="live-dot"></span>
                MARKET OVERVIEW
                <span className="status-note">
                  Chart and watchlist data powered by Yahoo Finance
                </span>
              </div>

              {/* Market Statistics */}
              <div className="stats-grid">
                {[
                  ["S&P 500", "5,842.47", "+1.24%", true],
                  ["NASDAQ", "18,342.91", "+1.86%", true],
                  ["DOW JONES", "42,215.80", "-0.32%", false],
                  ["VIX INDEX", "18.42", "-2.15%", true]
                ].map(([label, value, change, up]) => (
                  <div className="stat-card" key={label}>
                    <p>{label}</p>
                    <h2>{value}</h2>

                    <span className={up ? "positive" : "negative"}>
                      {up ? (
                        <ArrowUpRight size={15} />
                      ) : (
                        <ArrowDownRight size={15} />
                      )}
                      {change}
                    </span>
                  </div>
                ))}
              </div>

              {/* Chart and Watchlist */}
              <div className="content-grid">

                {/* Stock Chart */}
                <div className="panel chart-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Market Performance</h3>
                      <p>Historical closing prices for {symbol}</p>
                    </div>

                    <div className="chart-controls">
                      <select
                        value={symbol}
                        onChange={(e) => setSymbol(e.target.value)}
                        className="period-button"
                      >
                        <option value="AAPL">Apple (AAPL)</option>
                        <option value="MSFT">Microsoft (MSFT)</option>
                        <option value="NVDA">NVIDIA (NVDA)</option>
                        <option value="TSLA">Tesla (TSLA)</option>
                        <option value="GOOGL">Google (GOOGL)</option>
                      </select>

                      <div className="time-range">
                        {[
                          { label: "1M", value: "1mo" },
                          { label: "3M", value: "3mo" },
                          { label: "6M", value: "6mo" },
                          { label: "1Y", value: "1y" }
                        ].map((item) => (
                          <button
                            key={item.value}
                            className={
                              period === item.value
                                ? "range-button active"
                                : "range-button"
                            }
                            onClick={() => setPeriod(item.value)}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {loading && <p>Loading stock data...</p>}
                  {error && <p>{error}</p>}

                  <div className="chart-summary">
                    {stockData.length > 0 && (
                      <h2>
                        $
                        {stockData[
                          stockData.length - 1
                        ].close.toFixed(2)}
                      </h2>
                    )}

                    {stockData.length > 0 && (
                      <span className="positive">
                        Latest closing price
                      </span>
                    )}
                  </div>

                  <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={stockData}
                        margin={{
                          top: 10,
                          right: 10,
                          left: 5,
                          bottom: 5
                        }}
                      >
                        <defs>
                          <linearGradient
                            id="chartFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#42d6a4"
                              stopOpacity={0.22}
                            />
                            <stop
                              offset="95%"
                              stopColor="#42d6a4"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>

                        <CartesianGrid
                          stroke="#263943"
                          strokeDasharray="4 4"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="date"
                          tickFormatter={(value) =>
                            new Date(value).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric"
                              }
                            )
                          }
                          tick={{
                            fill: "#84939f",
                            fontSize: 11
                          }}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={25}
                          interval="preserveStartEnd"
                        />

                        <YAxis
                          domain={["auto", "auto"]}
                          tickFormatter={(value) =>
                            `$${Number(value).toFixed(0)}`
                          }
                          tick={{
                            fill: "#84939f",
                            fontSize: 11
                          }}
                          axisLine={false}
                          tickLine={false}
                          width={55}
                        />

                        <Tooltip
                          formatter={(value) => [
                            `$${Number(value).toFixed(2)}`,
                            "Closing Price"
                          ]}
                          labelFormatter={(label) =>
                            new Date(label).toLocaleDateString(
                              "en-US",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric"
                              }
                            )
                          }
                          contentStyle={{
                            backgroundColor: "#14232e",
                            border: "1px solid #354b57",
                            borderRadius: "10px",
                            color: "#edf5f7",
                            padding: "10px 14px"
                          }}
                          itemStyle={{ color: "#42d6a4" }}
                          labelStyle={{ color: "#a4b0ba" }}
                        />

                        <Area
                          type="monotone"
                          dataKey="close"
                          stroke="#42d6a4"
                          strokeWidth={2.5}
                          fill="url(#chartFill)"
                          dot={false}
                          activeDot={{
                            r: 5,
                            fill: "#42d6a4",
                            stroke: "#0b1118",
                            strokeWidth: 2
                          }}
                          isAnimationActive={true}
                          animationDuration={700}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Watchlist */}
                <div className="panel watchlist-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Top Stocks</h3>
                      <p>Popular market assets</p>
                    </div>

                    <button
                      className="add-button"
                      onClick={() => setShowAddStock(true)}
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  <div className="stock-list">
                    {stocks.map((stock) => (
                      <div
                        className="stock-row"
                        key={stock.symbol}
                      >
                        <div className="stock-logo">
                          {stock.symbol.slice(0, 1)}
                        </div>

                        <div className="stock-name">
                          <strong>{stock.symbol}</strong>
                          <small>{stock.name}</small>
                        </div>

                        <div className="stock-price">
                          <strong>{stock.price}</strong>
                          <small
                            className={
                              stock.up ? "positive" : "negative"
                            }
                          >
                            {stock.change}
                          </small>
                        </div>

                        <button
                          className="remove-stock-button"
                          onClick={async () => {
                            try {
                              await API.delete(`/api/watchlist/${stock.symbol}`);

                              setStocks((current) =>
                                current.filter(
                                  (item) => item.symbol !== stock.symbol
                                )
                              );
                            } catch (error) {
                              alert(
                                error.response?.data?.detail ||
                                "Unable to remove stock."
                              );
                            }
                          }}
                          title="Remove stock"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add Stock Form */}
                {showAddStock && (
                  <div className="add-stock-form">
                    <input
                      type="text"
                      placeholder="Enter stock symbol (e.g. GOOGL)"
                      value={newStockSymbol}
                      onChange={(e) =>
                        setNewStockSymbol(
                          e.target.value.toUpperCase()
                        )
                      }
                    />

                    <button onClick={handleAddStock}>
                      Add Stock
                    </button>
                  </div>
                )}
              </div>

              {/* Feature Cards */}
              <div className="bottom-grid">
                <div
                  className="panel feature-card"
                  onClick={() => setActive("AI Predictions")}
                  role="button"
                >
                  <div className="feature-icon">
                    <BrainCircuit size={23} />
                  </div>

                  <div>
                    <h3>AI Price Predictions</h3>
                    <p>
                      Explore machine-learning-based stock forecasting.
                    </p>
                  </div>

                  <ArrowUpRight size={19} />
                </div>

                <div className="panel feature-card">
                  <div className="feature-icon purple">
                    <Newspaper size={23} />
                  </div>

                  <div>
                    <h3>Market Sentiment</h3>
                    <p>
                      Understand the impact of financial news.
                    </p>
                  </div>

                  <ArrowUpRight size={19} />
                </div>
              </div>

              <footer>
                MarketPulse AI · Financial intelligence dashboard
              </footer>
            </>
          )}

          {/* Stock Explorer Page */}
          {active === "Stock Explorer" && (
            <div className="prediction-page">

              <div className="panel prediction-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Explore Stocks</h3>
                    <p>Search and analyze historical stock market data.</p>
                  </div>
                  <TrendingUp size={25} />
                </div>

                <div className="prediction-controls">
                  <input
                    type="text"
                    placeholder="Enter ticker symbol (e.g. AAPL)"
                    value={explorerSearch}
                    onChange={(e) =>
                      setExplorerSearch(e.target.value.toUpperCase())
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && explorerSearch.trim()) {
                        setExplorerSymbol(explorerSearch.trim().toUpperCase());
                      }
                    }}
                  />

                  <button
                    onClick={() => {
                      if (explorerSearch.trim()) {
                        setExplorerSymbol(explorerSearch.trim().toUpperCase());
                      }
                    }}
                  >
                    <Search size={16} /> Search Stock
                  </button>
                </div>

                <div className="prediction-controls">
                  <select
                    value={explorerPeriod}
                    onChange={(e) => setExplorerPeriod(e.target.value)}
                  >
                    <option value="1mo">1 Month</option>
                    <option value="3mo">3 Months</option>
                    <option value="6mo">6 Months</option>
                    <option value="1y">1 Year</option>
                    <option value="2y">2 Years</option>
                    <option value="5y">5 Years</option>
                  </select>
                </div>

                {explorerLoading && <p>Loading stock data...</p>}

                {explorerError && (
                  <p className="prediction-error">{explorerError}</p>
                )}

                {!explorerLoading && !explorerError && explorerData.length > 0 && (
                  <>
                    <div className="prediction-results">
                      <div className="prediction-result-card">
                        <p>Latest Closing Price</p>
                        <h2>
                          ${Number(explorerData[explorerData.length - 1].close).toFixed(2)}
                        </h2>
                      </div>

                      <div className="prediction-result-card">
                        <p>Previous Closing Price</p>
                        <h2>
                          ${Number(
                            explorerData[explorerData.length - 2]?.close ??
                            explorerData[explorerData.length - 1].close
                          ).toFixed(2)}
                        </h2>
                      </div>

                      <div className="prediction-result-card">
                        <p>Trading Records</p>
                        <h2>{explorerData.length}</h2>
                      </div>
                      <div className="prediction-result-card">
                        <p>Period Price Change</p>
                        <h2
                          className={
                            explorerData[explorerData.length - 1].close >= explorerData[0].close
                              ? "positive"
                              : "negative"
                          }
                        >
                          {explorerData[explorerData.length - 1].close -
                            explorerData[0].close >= 0 ? "+" : ""}
                          ${(
                            explorerData[explorerData.length - 1].close -
                            explorerData[0].close
                          ).toFixed(2)}
                        </h2>
                        <p>
                          {(
                            ((explorerData[explorerData.length - 1].close -
                              explorerData[0].close) /
                              explorerData[0].close) *
                            100
                          ).toFixed(2)}
                          % change
                        </p>
                      </div>
                    </div>

                    <div className="prediction-chart-panel">
                      <h3>{explorerSymbol} Historical Price Chart</h3>

                      <div style={{ width: "100%", height: 350 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={explorerData}>
                            <defs>
                              <linearGradient
                                id="explorerFill"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="0%"
                                  stopColor="#42d6a4"
                                  stopOpacity={0.25}
                                />
                                <stop
                                  offset="95%"
                                  stopColor="#42d6a4"
                                  stopOpacity={0}
                                />
                              </linearGradient>
                            </defs>

                            <CartesianGrid
                              stroke="#263943"
                              strokeDasharray="4 4"
                              vertical={false}
                            />

                            <XAxis
                              dataKey="date"
                              tick={{ fill: "#84939f", fontSize: 11 }}
                              axisLine={false}
                              tickLine={false}
                            />

                            <YAxis
                              domain={["auto", "auto"]}
                              tickFormatter={(value) => `$${Number(value).toFixed(0)}`}
                              tick={{ fill: "#84939f", fontSize: 11 }}
                              axisLine={false}
                              tickLine={false}
                            />

                            <Tooltip
                              formatter={(value) => [
                                `$${Number(value).toFixed(2)}`,
                                "Closing Price"
                              ]}
                              contentStyle={{
                                backgroundColor: "#14232e",
                                border: "1px solid #354b57",
                                borderRadius: "10px",
                                color: "#edf5f7"
                              }}
                            />

                            <Area
                              type="monotone"
                              dataKey="close"
                              stroke="#42d6a4"
                              strokeWidth={2.5}
                              fill="url(#explorerFill)"
                              dot={false}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* AI Predictions Page */}
          {active === "AI Predictions" && (
            <div className="prediction-page">

              {/* Generate Prediction Panel */}
              <div className="panel prediction-panel">
                <div className="panel-heading">
                  <div>
                    <h3>AI Stock Price Prediction</h3>
                    <p>
                      Powered by PyTorch LSTM neural network
                    </p>
                  </div>

                  <BrainCircuit size={25} />
                </div>

                <div className="prediction-controls">
                  <select
                    value={predictionSymbol}
                    onChange={(e) => {
                      setPredictionSymbol(e.target.value);
                      setPrediction(null);
                      setPredictionHistory([]);
                      setPredictionError("");
                    }}
                  >
                    <option value="AAPL">Apple (AAPL)</option>
                    <option value="MSFT">Microsoft (MSFT)</option>
                    <option value="NVDA">NVIDIA (NVDA)</option>
                    <option value="TSLA">Tesla (TSLA)</option>
                    <option value="GOOGL">Google (GOOGL)</option>
                  </select>

                  <button
                    onClick={generatePrediction}
                    disabled={predictionLoading}
                  >
                    {predictionLoading
                      ? "Training Model..."
                      : "Generate Prediction"}
                  </button>
                </div>

                {predictionLoading && (
                  <p>
                    Training LSTM model using historical stock data.
                    Please wait...
                  </p>
                )}

                {predictionError && (
                  <p className="prediction-error">
                    {predictionError}
                  </p>
                )}

                {prediction && (
                  <div className="prediction-results">
                    <div className="prediction-result-card">
                      <p>Predicted Next Price</p>

                      <h2>
                        $
                        {Number(
                          prediction.predicted_price
                        ).toFixed(2)}
                      </h2>

                      <span>{prediction.symbol}</span>
                    </div>

                    <div className="prediction-metrics">
                      <div>
                        <p>MAE</p>
                        <h3>
                          ${Number(prediction.mae).toFixed(2)}
                        </h3>
                      </div>

                      <div>
                        <p>RMSE</p>
                        <h3>
                          ${Number(prediction.rmse).toFixed(2)}
                        </h3>
                      </div>
                    </div>

                    <p>
                      Prediction date: {prediction.predicted_for}
                    </p>

                    <p>Model: {prediction.model}</p>
                    <div className="prediction-chart-panel">
                      <h3>Historical vs Predicted Price</h3>

                      <div style={{ width: "100%", height: 320 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={predictionChartData}>
                            <CartesianGrid stroke="#263943" strokeDasharray="4 4" />

                            <XAxis
                              dataKey="date"
                              tick={{ fill: "#84939f", fontSize: 11 }}
                              axisLine={false}
                              tickLine={false}
                            />

                            <YAxis
                              domain={["auto", "auto"]}
                              tickFormatter={(value) => `$${Number(value).toFixed(0)}`}
                              tick={{ fill: "#84939f", fontSize: 11 }}
                              axisLine={false}
                              tickLine={false}
                            />

                            <Tooltip
                              formatter={(value) =>
                                value === null ? "—" : `$${Number(value).toFixed(2)}`
                              }
                              contentStyle={{
                                backgroundColor: "#14232e",
                                border: "1px solid #354b57",
                                borderRadius: "10px",
                                color: "#edf5f7"
                              }}
                            />

                            <Legend />

                            <Line
                              type="monotone"
                              dataKey="actualPrice"
                              name="Historical Price"
                              stroke="#42d6a4"
                              strokeWidth={2}
                              dot={false}
                            />

                            <Line
                              type="linear"
                              dataKey="predictedPrice"
                              name="Predicted Price"
                              stroke="#a78bfa"
                              strokeWidth={3}
                              strokeDasharray="6 4"
                              connectNulls={false}
                              dot={{ r: 6 }}
                              isAnimationActive={false}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                )}

                <p className="prediction-disclaimer">
                  Predictions are experimental model estimates and
                  should not be treated as financial advice.
                </p>
              </div>

              {/* Prediction History Panel */}
              <div className="panel prediction-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Prediction History</h3>
                    <p>Previously generated predictions</p>
                  </div>

                  <button onClick={fetchPredictionHistory}>
                    Refresh
                  </button>
                </div>

                {predictionHistory.length === 0 ? (
                  <p>No prediction history available.</p>
                ) : (
                  <div className="prediction-history">
                    {predictionHistory.map((item) => (
                      <div
                        key={item.id}
                        className="prediction-history-row"
                      >
                        <strong>{item.symbol}</strong>

                        <span>
                          $
                          {Number(
                            item.predicted_price
                          ).toFixed(2)}
                        </span>

                        <span>{item.predicted_for}</span>

                        <small>{item.model_name}</small>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}


          {/* Watchlist Page */}
          {active === "Watchlist" && (
            <div className="panel watchlist-page">
              <div className="panel-heading">
                <div>
                  <h3>My Watchlist</h3>
                  <p>Track your saved stocks and their latest prices.</p>
                </div>

                <button
                  className="add-button"
                  onClick={() => setShowAddStock(true)}
                >
                  <Plus size={16} />
                </button>
              </div>

              <div className="stock-list">
                {stocks.length === 0 ? (
                  <p>No stocks in your watchlist.</p>
                ) : (
                  stocks.map((stock) => (
                    <div className="stock-row" key={stock.symbol}>
                      <div className="stock-logo">
                        {stock.symbol.slice(0, 1)}
                      </div>

                      <div className="stock-name">
                        <strong>{stock.symbol}</strong>
                        <small>{stock.name}</small>
                      </div>

                      <div className="stock-price">
                        <strong>{stock.price}</strong>
                        <small className={stock.up ? "positive" : "negative"}>
                          {stock.change}
                        </small>
                      </div>

                      <button
                        className="remove-stock-button"
                        onClick={async () => {
                          try {
                            await API.delete(`/api/watchlist/${stock.symbol}`);
                            setStocks((current) =>
                              current.filter(
                                (item) => item.symbol !== stock.symbol
                              )
                            );
                          } catch (error) {
                            alert("Unable to remove stock.");
                          }
                        }}
                        title="Remove stock"
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>

              {showAddStock && (
                <div className="add-stock-form">
                  <input
                    type="text"
                    placeholder="Enter stock symbol (e.g. GOOGL)"
                    value={newStockSymbol}
                    onChange={(e) =>
                      setNewStockSymbol(e.target.value.toUpperCase())
                    }
                  />

                  <button onClick={handleAddStock}>
                    Add Stock
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Market News Page */}
          {active === "Market News" && (
            <div className="news-page">
              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Market News</h3>
                    <p>Latest financial headlines with sentiment analysis</p>
                  </div>
                  <button
                    className="refresh-news-btn"
                    onClick={fetchMarketNews}
                    disabled={newsLoading}
                  >
                    {newsLoading ? "Refreshing..." : "↻ Refresh News"}
                  </button>
                </div>

                {newsLoading ? (
                  <p>Loading market news...</p>
                ) : newsError ? (
                  <p className="news-error">{newsError}</p>
                ) : marketNews.length === 0 ? (
                  <p>No market news available.</p>
                ) : (
                  <div className="news-list">
                    {marketNews.map((article, index) => (
                      <div className="news-card" key={article.link || index}>
                        <div className="news-card-heading">
                          <strong>{article.symbol}</strong>
                          <span className={`sentiment ${article.sentiment.toLowerCase()}`}>
                            {article.sentiment}
                          </span>
                        </div>

                        <h3>{article.title}</h3>

                        <p>{article.description}</p>

                        <div className="news-card-footer">
                          <span>
                            {article.published
                              ? new Date(article.published).toLocaleString()
                              : "Date unavailable"}
                          </span>

                          <a
                            href={article.link}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Read Article →
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          {/* Settings Page */}
          {active === "Settings" && (
            <div className="panel settings-page">
              <div className="panel-heading">
                <div>
                  <h3>Application Settings</h3>
                  <p>Customize your MarketPulse AI experience.</p>
                </div>
                <Settings size={25} />
              </div>

              <div className="settings-section">
                <h3>Default Stock</h3>
                <p>Select the stock displayed when using the dashboard.</p>
                <select
                  value={defaultStock}
                  onChange={(e) => {
                    const value = e.target.value;
                    setDefaultStock(value);
                    setSymbol(value);
                    localStorage.setItem("defaultStock", value);
                  }}
                >
                  <option value="AAPL">Apple (AAPL)</option>
                  <option value="MSFT">Microsoft (MSFT)</option>
                  <option value="NVDA">NVIDIA (NVDA)</option>
                  <option value="TSLA">Tesla (TSLA)</option>
                  <option value="GOOGL">Google (GOOGL)</option>
                </select>
              </div>

              <div className="settings-section">
                <h3>Default Time Range</h3>
                <p>Choose the default historical chart period.</p>
                <select
                  value={defaultPeriod}
                  onChange={(e) => {
                    const value = e.target.value;
                    setDefaultPeriod(value);
                    setPeriod(value);
                    localStorage.setItem("defaultPeriod", value);
                  }}
                >
                  <option value="1mo">1 Month</option>
                  <option value="3mo">3 Months</option>
                  <option value="6mo">6 Months</option>
                  <option value="1y">1 Year</option>
                </select>
              </div>

              <div className="settings-section">
                <h3>Notifications</h3>
                <p>Enable or disable application notifications.</p>
                <label className="settings-toggle">
                  <input
                    type="checkbox"
                    checked={notificationsEnabled}
                    onChange={(e) => {
                      const value = e.target.checked;
                      setNotificationsEnabled(value);
                      localStorage.setItem("notificationsEnabled", String(value));
                    }}
                  />
                  Enable notifications
                </label>
              </div>
            </div>
          )}

        </section>
      </main>
    </div>
  );
}

export default App;
