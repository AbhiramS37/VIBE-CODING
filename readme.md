# NewsFlow – Smart News Aggregator

NewsFlow is a personalized news aggregation platform that provides a clean, distraction-free reading experience with smart summarization, bookmarking and personalized recommendations.

## Features

- Live news feed using NewsAPI
- Infinite scrolling
- Category filtering: Tech, Finance, Global and Sports
- Distraction-free reading mode
- Persistent bookmarks using MongoDB
- Reading history
- Simulated AI-powered three-bullet summarization

## Additional Features

- **Smart Search:** Find relevant news articles using keyword-based queries.
- **Personalized Recommendations:** Discover articles based on reading history and preferred categories.

## Tech Stack

- Frontend: React, Vite, CSS, Axios, Lucide React
- Backend: Python, FastAPI, Uvicorn
- Database: MongoDB Atlas
- External API: NewsAPI

## Installation and Setup

### Backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment and install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the backend folder:

```env
NEWS_API_KEY=your_api_key
MONGO_URI=your_mongodb_connection_string
```

Start the backend:

```bash
python -m uvicorn main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Application URLs

- Frontend: http://localhost:5173
- Backend: http://127.0.0.1:8000
- API Documentation: http://127.0.0.1:8000/docs

## Implementation Notes

The summarization engine simulates AI summarization using text processing. Reading mode displays available article excerpts with a link to the original article. User-specific bookmarks and history are identified using a persistent browser-generated ID.

## Conclusion

NewsFlow simplifies news consumption by combining categorized news feeds, smart summaries and personalized reading features into a single responsive application.