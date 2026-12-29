<<<<<<< HEAD
# 🌊 CoastGuard AI
### AI-Powered Coastal Pollution Monitoring & Environmental Intelligence

CoastGuard AI is an AI-powered coastal environmental intelligence platform designed to monitor beach pollution, identify waste hotspots, prioritize cleanup activities, and measure environmental impact across coastal regions.

The platform combines computer vision, geospatial hotspot mapping, and data-driven prioritization to transform pollution reporting into actionable coastal cleanup operations.

## 🚀 Key Features

### 1. Environmental Dashboard
- Real-time overview of pollution reports and active hotspots.
- Critical pollution zones and cleanup statistics.
- Average pollution severity and cleanup improvement.
- Top-priority beaches and recent reports.

### 2. Interactive Hotspot Map
- Geographical visualization of coastal pollution hotspots across Goa.
- Severity-based filtering (Low, Medium, High, Critical).
- Interactive markers with hotspot information.
- Beach search and pollution intensity visualization.
- Report and cleanup activity for individual locations.

### 3. AI-Powered Waste Detection
- Image-based coastal waste analysis.
- Classification of waste categories such as plastic bottles, plastic bags, food wrappers, fishing nets, and other debris.
- Waste item counting and detection confidence.
- Pollution severity scoring (0–100).
- Annotated image visualization when provided by the AI service.

### 4. Pollution Reporting
- Upload photographs of polluted coastal areas.
- Capture geographical coordinates using GPS.
- Select from predefined Goa beach locations.
- Automatically associate reports with nearby pollution hotspots.
- View AI-generated analysis after submission.

### 5. Intelligent Cleanup Prioritization
- Rank pollution hotspots based on calculated priority scores.
- Consider pollution severity, frequency of active reports, and beach accessibility.
- Identify locations requiring immediate cleanup intervention.

**Cleanup Priority Formula:**

Priority Score = (0.5 × Severity) + (0.3 × Report Frequency) + (0.2 × Accessibility)

All components are normalized to a 0–100 scale.

### 6. Cleanup Management & History
- Update pollution report status.
- Record completed cleanup activities.
- Upload after-cleanup photographs.
- Compare before-and-after pollution severity.
- Track waste item reduction and cleanup improvement.
- Maintain volunteer and cleanup activity records.

### 7. Environmental Analytics
- Waste category distribution.
- Pollution severity distribution.
- Report status statistics.
- Cleanup improvement metrics.
- Beach-wise pollution insights.

## 🛠️ Tech Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| UI Styling | CSS |
| Mapping | Leaflet, React Leaflet, OpenStreetMap |
| Backend | Python, FastAPI |
| Database | Supabase PostgreSQL |
| Storage | Supabase Storage |
| AI / ML | Computer Vision, Image Classification & Object Detection |
| API Communication | REST APIs |

## 🏗️ System Architecture

```text
             USER / VOLUNTEER
                    |
                    v
          REACT FRONTEND (VITE)
                    |
          +---------+----------+
          |         |          |
          v         v          v
       Dashboard  Report    Hotspot Map
          |         |          |
          +---------+----------+
                    |
                    v
             FASTAPI BACKEND
                    |
          +---------+----------+
          |         |          |
          v         v          v
       AI SERVICE  HOTSPOT   CLEANUP
       INTEGRATION ENGINE    MANAGEMENT
          |         |          |
          +---------+----------+
                    |
                    v
             SUPABASE
          +---------+----------+
          |         |          |
          v         v          v
       PostgreSQL  Storage   Beach Zones
          |
          v
     ANALYTICS & INSIGHTS
          |
          v
    ENVIRONMENTAL IMPACT
       MONITORING
```

## 📁 Project Structure

```text
CoastGuard-AI/
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── Dashboard.jsx
│   │   ├── AIInsights.jsx
│   │   ├── Analytics.jsx
│   │   ├── CleanupHistory.jsx
│   │   ├── HotspotPanel.jsx
│   │   ├── ReportForm.jsx
│   │   ├── api.js
│   │   ├── demo.js
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── index.html
│   ├── package.json
│   └── .env.example
│
└── coastguard-backend/
    ├── app/
    │   ├── routers/
    │   │   ├── hotspots.py
    │   │   ├── reports.py
    │   │   └── stats.py
    │   ├── services/
    │   │   ├── ai_service.py
    │   │   ├── hotspots.py
    │   │   └── storage.py
    │   ├── config.py
    │   ├── database.py
    │   ├── schemas.py
    │   └── main.py
    ├── schema.sql
    ├── requirements.txt
    └── .env.example
```


## ⚙️ Installation & Setup

### Prerequisites
- Node.js and npm
- Python 3.10+
- Supabase account
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Shreyash07z/CoastGuard_AI
cd CoastGuard AI
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

**Windows:**
```bash
python -m venv venv
venv\Scripts\activate
```

**Linux / macOS:**
```bash
python -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file in the backend directory using `.env.example`.

Configure the following variables:

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_STORAGE_BUCKET=beach-images

USE_MOCK_AI=true
AI_SERVICE_URL=http://localhost:8001/predict
AI_TIMEOUT_SECONDS=20

ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

APP_ENV=development
```

**Supabase Configuration:**
1. Create a Supabase project.
2. Open the SQL Editor.
3. Execute the SQL script provided in `schema.sql`.
4. Create a Storage bucket named `beach-images`.
5. Configure storage access policies appropriate for your deployment.

Keep the Supabase service role key private. Never expose it in frontend environment variables or commit it to GitHub.

### 4. Run the Backend

From the backend directory:

```bash
python -m uvicorn app.main:app --reload
```

Backend runs at:

```text
http://localhost:8000
```

API documentation:

```text
http://localhost:8000/docs
```

Health check:

```text
http://localhost:8000/health
```

### 5. Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file using `.env.example`:

```env
VITE_API_URL=http://localhost:8000
```

Start the development server:

```bash
npm run dev
```

Frontend runs at:

```text
http://localhost:5173
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Backend health check |
| GET | `/hotspots` | Retrieve pollution hotspots |
| GET | `/hotspots/zones` | Retrieve predefined beach zones |
| GET | `/hotspots/{id}` | Retrieve hotspot details and cleanup history |
| POST | `/reports` | Submit a pollution report |
| GET | `/reports` | Retrieve pollution reports |
| GET | `/reports/{id}` | Retrieve individual report |
| PATCH | `/reports/{id}/status` | Update report status |
| POST | `/reports/{id}/cleanup` | Submit cleanup record |
| GET | `/reports/{id}/cleanups` | Retrieve cleanup history |
| GET | `/stats` | Retrieve dashboard statistics |
| GET | `/stats/waste-breakdown` | Retrieve waste category statistics |

## 🧠 AI Integration

CoastGuard AI integrates with an external AI/ML prediction service through a configurable REST API.

The AI service accepts beach images and returns:
- Detected waste categories.
- Number of detected items.
- Detection confidence.
- Pollution severity score.
- Severity classification.
- Optional annotated image.

The backend supports two analysis modes:

- **Mock Mode:** Deterministic simulated detection results for development and frontend testing.
- **AI Service Mode:** Connects to the external prediction endpoint when `USE_MOCK_AI=false`.

The AI integration expects a prediction endpoint at the configured `AI_SERVICE_URL`.

## 📊 Pollution Severity Classification

| Severity Score | Classification |
|---|---|
| 0–24 | Low |
| 25–49 | Medium |
| 50–74 | High |
| 75–100 | Critical |

## 🌱 Project Impact

CoastGuard AI aims to:
- Improve visibility into coastal pollution.
- Enable faster identification of recurring pollution hotspots.
- Support data-driven cleanup prioritization.
- Encourage community participation in coastal conservation.
- Measure cleanup effectiveness through before-and-after analysis.
- Support more informed environmental monitoring and intervention.

## 🔮 Future Scope

- Pollution trend analysis and forecasting.
- Real-time environmental alerts.
- Weather and tidal data integration.
- Volunteer management and participation tracking.
- Regional-language pollution reporting.
- Advanced geospatial pollution heatmaps.
- Automated environmental impact reports.



## 👥 Contributors

Developed as a collaborative project focused on applying Artificial Intelligence and geospatial technologies to coastal environmental protection.

## 📄 License

This project is developed for educational, research, and hackathon purposes.
=======
# CoastGuard_AI
CoastGuard AI helps protect Goa's beaches from pollution. Citizens report waste with a photo and location, reports are grouped into hotspots on an interactive map, and beaches are ranked by cleanup priority with before-and-after tracking. Built with React, Tailwind CSS, FastAPI and Supabase.
>>>>>>> 15aeb8e13ebf782b2034189f966709fa56b35bc5
