CREATE TABLE IF NOT EXISTS telegram_users (
  chat_id BIGINT PRIMARY KEY,
  travel_minutes INTEGER NOT NULL DEFAULT 35
    CHECK (travel_minutes BETWEEN 5 AND 300),
  safety_margin_minutes INTEGER NOT NULL DEFAULT 15
    CHECK (safety_margin_minutes IN (10, 15, 30)),
  last_search_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS telegram_tracked_flights (
  chat_id BIGINT NOT NULL REFERENCES telegram_users(chat_id) ON DELETE CASCADE,
  flight_iata TEXT NOT NULL CHECK (flight_iata ~ '^[A-Z0-9]{2,8}$'),
  next_check_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reminder_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (chat_id, flight_iata)
);

CREATE INDEX IF NOT EXISTS telegram_tracked_flights_due_idx
  ON telegram_tracked_flights (next_check_at)
  WHERE reminder_sent_at IS NULL;
