# Mother Tongue Bridge

<div align="center">
  <img src="https://img.shields.io/badge/Status-Hackathon%20Ready-brightgreen" alt="Status" />
  <img src="https://img.shields.io/badge/Stack-FastAPI%20%2B%20React-blue" alt="Stack" />
  <img src="https://img.shields.io/badge/AI-Gemini%20%2B%20TTS-purple" alt="AI" />
</div>

<p align="center">
  <strong>Bridging language barriers for students with AI-powered translation, explanation, doubt-solving, and speech.</strong>
</p>

Mother Tongue Bridge is a full-stack language-learning assistant designed to make educational content easier to understand. Users can translate text, simplify explanations, ask doubts in simple language, and hear the content spoken aloud in a more accessible voice.

## ✨ Why this project stands out

- Makes learning content easier to understand for students
- Combines translation, simplification, and audio in one experience
- Helps users ask questions and get instant explanations
- Built as a polished full-stack hackathon project with modern UI

## 🚀 Core Features

- User authentication and profile management
- Text translation and content simplification
- AI-powered doubt solving in simple language
- Text-to-speech audio generation
- History and dashboard experience
- Responsive UI for desktop and mobile

## 🛠 Tech Stack

### Frontend
- React
- Vite
- Tailwind CSS
- React Router
- Axios

### Backend
- FastAPI
- Pydantic
- MongoDB with Motor
- JWT authentication
- Gemini API integration
- Google Text-to-Speech integration

## 📁 Project Structure

```text
backend/
  app/
    api/
    core/
    db/
    models/
    schemas/
    services/
    utils/
frontend/
  src/
    components/
    pages/
    routes/
    services/
```

## ▶️ Getting Started

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd mother.tongue
```

### 2. Backend setup

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create a `.env` file using the example file:

```bash
Copy-Item .env.example .env
```

Update the environment variables for your MongoDB and AI services.

Run the backend:

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### 3. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

The app will be available at:
- Frontend: http://localhost:5173/
- Backend: http://127.0.0.1:8000/
- API docs: http://127.0.0.1:8000/docs

## 🔐 Environment Variables

### Backend
- `MTB_MONGODB_URI`
- `MTB_MONGODB_DB_NAME`
- `MTB_JWT_SECRET_KEY`
- `MTB_GEMINI_API_KEY`
- `MTB_GOOGLE_TTS_API_KEY`

### Frontend
- `VITE_API_URL`

## 🌐 Deployment

Deployment steps for Vercel, Render, and MongoDB Atlas are documented in [DEPLOYMENT.md](DEPLOYMENT.md).

## 🎯 Demo Flow

A simple hackathon demo flow:
1. Register or log in
2. Translate a sentence or paragraph
3. Simplify educational content
4. Ask a doubt and receive an explanation
5. Generate speech from the explanation

## 📜 License

This project is intended for educational and hackathon purposes.
