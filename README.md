# Cricket Match Commentary Generator 🏏

An AI-powered application that generates video highlights with commentary for cricket matches using cutting-edge technologies.

## 🌟 Features

- **Match Analysis**: Processes cricket match data and generates insightful commentary
- **AI Commentary**: Uses Google's Gemini AI to create natural, context-aware commentary
- **Video Generation**: Creates professional-looking videos with:
  - Dynamic stat slides
  - AI avatar presenter
  - Performance charts
  - Team comparisons
- **Real-time Progress**: Shows live progress of video generation
- **Responsive UI**: Works seamlessly on desktop and mobile devices

### Backend Components
- **Node.js Express Server**: REST API handling match data and video generation
- **PostgreSQL Database**: Stores match data, job status, and video metadata
- **Job Worker**: Background processing for video generation
- **Services**:
  - Gemini AI: Commentary generation
  - HeyGen API: AI avatar video creation
  - FFmpeg: Video processing and combination
  - Chart.js: Statistical visualizations

### Frontend Components
- **Next.js**: React framework for the user interface
- **Real-time Updates**: WebSocket for job status monitoring

## 🛠️ Tech Stack

- **Backend**:
  - Node.js & Express
  - PostgreSQL
  - FFmpeg
  - Google Gemini AI
  - HeyGen API
  - Chart.js

- **Frontend**:
  - Next.js 14
  - React
  - Tailwind 


## 📸 Screenshots

### Match Selection
![Match Selection](./images/cric-com-1.png)
![Match Info](./images/cric-com-2.png)
![AI Commentry](./images/cric-com-3.png)

### Final Video Player
[▶️ Watch Demo Video](https://drive.google.com/file/d/1OfI_xJAnswOx0KXlksPpex57tE7armyV/view?usp=sharing)

## 🚀 Getting Started

### Prerequisites
- Node.js v18+
- PostgreSQL 14+
- FFmpeg
- Google Chrome (for Puppeteer)

### Environment Variables

Backend (.env):
```env
DATABASE_URL=postgresql://user:password@localhost:5432/cricket_db
GEMINI_API_KEY=your_gemini_api_key
HEYGEN_API_KEY=your_heygen_api_key
FRONTEND_URL=http://localhost:3000
```

Frontend (.env.local):
```env
NEXT_PUBLIC_API_BASE=http://localhost:5000
```

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/cricket-commentary.git
cd cricket-commentary
```

2. Install backend dependencies:
```bash
cd backend
npm install
```

3. Setup database:
```bash
npm run migrate
```

4. Install frontend dependencies:
```bash
cd ../frontend
npm install
```

5. Start the services:
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

Visit `http://localhost:3000` to access the application.

## 📝 Database Schema

```sql
-- Match summaries
CREATE TABLE match_summaries (
    id UUID PRIMARY KEY,
    raw_match_id UUID REFERENCES raw_matches(id),
    team_a VARCHAR(50),
    team_b VARCHAR(50),
    winner VARCHAR(50),
    match_info JSONB
);

-- Jobs for video generation
CREATE TABLE jobs (
    id UUID PRIMARY KEY,
    match_summary_id UUID REFERENCES match_summaries(id),
    status VARCHAR(20),
    progress FLOAT,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Generated videos
CREATE TABLE videos (
    id UUID PRIMARY KEY,
    job_id UUID REFERENCES jobs(id),
    filename VARCHAR(255),
    public_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```