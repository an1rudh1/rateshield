# RateShield

An API gateway that limits how many requests each client can make.

Request -> API key check -> rate limit (Redis) -> backend, or 429

## Features

- Token bucket, sliding window and leaky bucket, using Redis Lua scripts
- Clients, routes and limits stored in PostgreSQL
- Admin dashboard with allowed/blocked counts and p95/p99 latency

## Run

Create a `.env` file containing `ADMIN_KEY=your-key`, then:

    docker compose up --build

Dashboard: http://localhost:8080/dashboard

## Results (local, M3 Mac, without Docker)

- k6, 50 users, 30s: about 8,100 req/s, p95 7.73 ms, p99 10.09 ms
- Concurrency test: exactly 100 of 500 requests allowed

## Limitations

- Invalid API keys are not rate limited
- Only the content-type header is forwarded
- Admin access uses a single shared key
