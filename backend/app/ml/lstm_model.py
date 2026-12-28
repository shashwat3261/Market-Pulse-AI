
import numpy as np
import torch
import torch.nn as nn


# Limit CPU thread usage on small hosting instances.
torch.set_num_threads(1)


class LSTMModel(nn.Module):
    def __init__(self, input_size=1, hidden_size=16, num_layers=1):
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



def train_and_predict(prices, epochs=5):
    prices = np.asarray(prices, dtype=np.float32).reshape(-1, 1)

    if len(prices) < 100:
        raise ValueError("At least 100 historical prices are required")

    split = int(len(prices) * 0.8)

    # NumPy-based MinMax scaling.
    data_min = prices[:split].min()
    data_max = prices[:split].max()
    data_range = data_max - data_min

    if data_range == 0:
        raise ValueError("Stock prices have no variation")

    train_data = (prices[:split] - data_min) / data_range
    full_data = (prices - data_min) / data_range

    X_train = np.array([
        train_data[i - 60:i]
        for i in range(60, split)
    ], dtype=np.float32)

    y_train = train_data[60:split].astype(np.float32)

    model = LSTMModel()
    criterion = nn.MSELoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=0.001)

    model.train()
    batch_size = 32

    for epoch in range(epochs):
        for start in range(0, len(X_train), batch_size):
            end = start + batch_size

            X_batch = torch.from_numpy(X_train[start:end])
            y_batch = torch.from_numpy(y_train[start:end])

            optimizer.zero_grad(set_to_none=True)
            outputs = model(X_batch)
            loss = criterion(outputs, y_batch)
            loss.backward()
            optimizer.step()

    X_test = np.array([
        full_data[i - 60:i]
        for i in range(split, len(full_data))
    ], dtype=np.float32)

    model.eval()

    with torch.no_grad():
        predictions = model(torch.from_numpy(X_test)).numpy()

        last_60_days = torch.from_numpy(
            full_data[-60:].reshape(1, 60, 1).astype(np.float32)
        )

        next_prediction = model(last_60_days).numpy()

    predicted_prices = (predictions.flatten() * data_range) + data_min
    actual_prices = prices[split:].flatten()

    mae = np.mean(np.abs(actual_prices - predicted_prices))
    rmse = np.sqrt(np.mean((actual_prices - predicted_prices) ** 2))

    next_price = (next_prediction[0][0] * data_range) + data_min

    return {
        "predicted_price": round(float(next_price), 2),
        "mae": round(float(mae), 2),
        "rmse": round(float(rmse), 2)
    }
