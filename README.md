# Server
## Redis Setup and Health Check

This project uses **Redis** for caching and/or session management to improve performance and handle temporary data such as sessions or rate limiting.

### 1. Prerequisites
- Redis installed and running locally on port `6379`.
- Node.js and npm installed.
- MongoDB Atlas connection configured in `.env`.

### 2. Start Redis
Redis runs as a service (Ubuntu/WSL):

```bash
sudo service redis-server start
