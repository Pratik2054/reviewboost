# ReviewBoost

A QR-based customer review platform that helps local businesses collect Google reviews and manage customer feedback — built with React, Node.js, MySQL, and AI.

## What it does

- Shop owners generate a **QR code** — customers scan it to leave a review
- **Positive reviews** (4–5 stars) guide customers to post on Google Maps directly
- **Negative reviews** are captured privately and sent to the owner via WhatsApp
- **AI-powered** comment suggestions help customers write better reviews
- **Multi-language** support (English, Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada)
- **Analytics dashboard** — review trends, ratings, peak hours
- **Public review wall** — shareable page showing all positive reviews
- **Weekly AI insight email** — automated summary of feedback sent every Monday
- **Custom branding** — shop logo and brand colour on the review page

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6, Chart.js, jsPDF |
| Backend | Node.js, Express, Sequelize ORM |
| Database | MySQL 8 |
| AI | Groq API (llama-3.3-70b) |
| Messaging | Meta WhatsApp Cloud API |
| Maps | OpenStreetMap (Nominatim) + Google Places API |
| Infrastructure | Docker Compose |

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   React UI  │────▶│  Express API │────▶│   MySQL DB  │
│  (port 3001)│     │  (port 5000) │     │  (port 3308)│
└─────────────┘     └──────┬───────┘     └─────────────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
          Groq AI    WhatsApp API  Google Places
```

## Getting Started

### Prerequisites
- Docker & Docker Compose

### Setup

```bash
git clone https://github.com/yourusername/reviewboost.git
cd reviewboost
cp .env.example .env
# Fill in your credentials in .env
docker compose up --build
```

### URLs
| Service | URL |
|---|---|
| App | http://localhost:3001 |
| API | http://localhost:5000/api |
| Review page | http://localhost:3001/review/:token |
| Review wall | http://localhost:3001/wall/:token |

### Required environment variables

| Variable | Description |
|---|---|
| `GROQ_API_KEY` | From [console.groq.com](https://console.groq.com) (free) |
| `WHATSAPP_TOKEN` | Meta Cloud API bearer token |
| `WHATSAPP_PHONE_ID` | Meta phone number ID |
| `SMTP_USER` / `SMTP_PASS` | Gmail + App Password for weekly emails |
| `REACT_APP_GOOGLE_MAPS_API_KEY` | Google Places API key |

## Key Features in Detail

### Smart Review Routing
Reviews with 4–5 stars redirect customers to Google Maps write-review page. Reviews with 1–3 stars are captured privately — owners see them in the Negative Inbox, never on Google.

### AI Comment Suggestions
Groq's LLaMA model generates 3 contextual review suggestions based on the star rating, shop description, and language. Customers can also type their own and get it rephrased by AI.

### Owner Dashboard
- Manage multiple shops (Pro plan)
- View all reviews + negative inbox
- AI-generated reply drafts for negative reviews
- Analytics: 30-day trend chart, rating distribution
- Download QR code as PDF poster
- Link Google Maps for automatic redirect

## Deployment

### Frontend → Vercel / Netlify
Set `REACT_APP_API_URL` to your backend URL.

### Backend → Render / Railway
Set all env vars from `.env.example`. Uses `npm start` in production.

### Database → PlanetScale / Railway MySQL
Update `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
