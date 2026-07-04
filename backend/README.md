# Mother Tongue Bridge Backend

FastAPI backend for the Mother Tongue Bridge project.

## Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Update `.env` with your MongoDB Atlas connection string before using database-backed endpoints.
All app-specific environment variables are prefixed with `MTB_` to avoid collisions with system variables.

## API

- `GET /` - API welcome response
- `GET /health` - app health check
- `GET /api/v1/health/db` - MongoDB connection health
- `POST /api/v1/auth/register` - register and receive a JWT
- `POST /api/v1/auth/login` - login with JSON credentials and receive a JWT
- `POST /api/v1/auth/token` - OAuth2-compatible token endpoint for Swagger
- `GET /api/v1/auth/me` - protected current-user route
- `POST /api/v1/translations` - create a translation record
- `GET /api/v1/translations` - list recent translation records
- `POST /api/v1/users` - create a user profile
- `GET /api/v1/users/{user_id}` - protected user profile route
