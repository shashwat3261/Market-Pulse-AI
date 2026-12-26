import numpy as np
import torch
import torch.nn as nn

from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics import mean_absolute_error, mean_squared_error


class LSTMModel(nn.Module):
    def __init__(self, input_size=1, hidden_size=50, num_layers=2):
        super().__init__()

        self.lstm = nn.LSTM(
            input_size,
            hidden_size,
            num_layers,
            batch_first=True
        )

        self.fc = nn.Linear(hidden_size, 1)

    def forward(self, x):
        output, _ = self.lstm(x)
        return self.fc(output[:, -1, :])


def train_and_predict(prices, epochs=20):
    prices = np.array(prices).reshape(-1, 1)

    if len(prices) < 100:
        raise ValueError("At least 100 historical prices are required")

    split = int(len(prices) * 0.8)

    scaler = MinMaxScaler()
    train_data = scaler.fit_transform(prices[:split])

    full_data = scaler.transform(prices)

    X_train = []
    y_train = []

    for i in range(60, split):
        X_train.append(train_data[i - 60:i])
        y_train.append(train_data[i])

    X_train = torch.tensor(np.array(X_train), dtype=torch.float32)
    y_train = torch.tensor(np.array(y_train), dtype=torch.float32)

    model = LSTMModel()
    criterion = nn.MSELoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=0.001)

    model.train()

    for epoch in range(epochs):
        optimizer.zero_grad()

        outputs = model(X_train)
        loss = criterion(outputs, y_train)

        loss.backward()
        optimizer.step()

    X_test = []

    for i in range(split, len(full_data)):
        X_test.append(full_data[i - 60:i])

    X_test = torch.tensor(np.array(X_test), dtype=torch.float32)

    model.eval()

    with torch.no_grad():
        predictions = model(X_test).numpy()

    predicted_prices = scaler.inverse_transform(predictions).flatten()

    actual_prices = prices[split:].flatten()

    mae = mean_absolute_error(actual_prices, predicted_prices)
    rmse = np.sqrt(mean_squared_error(actual_prices, predicted_prices))

    last_60_days = torch.tensor(
        full_data[-60:].reshape(1, 60, 1),
        dtype=torch.float32
    )

    with torch.no_grad():
        next_prediction = model(last_60_days).numpy()

    next_price = scaler.inverse_transform(next_prediction)[0][0]

    return {
        "predicted_price": round(float(next_price), 2),
        "mae": round(float(mae), 2),
        "rmse": round(float(rmse), 2)
    }