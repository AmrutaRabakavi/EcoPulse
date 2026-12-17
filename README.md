# EcoPulse: A Smart AI-Ecosystem for Verified STEM Sustainability

> **Turning Green Intentions into Verified Reality**

EcoPulse is a full-stack campus sustainability and IoT verification platform built for students, faculty, and campus administrators. It eliminates honor-system greenwashing by pairing **ESP32 Smart Dustbins** and **human admin verification** with carbon analytics, daily eco-challenges, campus initiatives, and an interactive campus aerial map.

---

## Live Deployment

- **Frontend (Vercel):** https://ecopulse-puce.vercel.app
- **Backend API (Render):** https://ecopulse-wehg.onrender.com
- **API Health Endpoint:** https://ecopulse-wehg.onrender.com/api/health
- **Repository:** https://github.com/AmrutaRabakavi/EcoPulse

---

## Key Features

### 1. ESP32 IoT Smart Dustbin & Single-Use Text Claim Codes
- Campus dustbins use an **ESP32**, **HC-SR04 ultrasonic sensor**, **active buzzer**, and **0.96" I2C OLED (`SSD1306`)**.
- Dropping waste within `<= 20 cm` triggers an audio beep, sends a `POST /api/smart-bin/detect-waste` request, and displays a 60-second single-use claim code (`ECO-XXXXXX`) on the OLED screen.
- On the **Claim Code** page, students select the dustbin station they used and enter the displayed code to earn `+15` to `+30` EcoPoints atomically (`WasteDeposit.findOneAndUpdate` prevents race conditions and duplicate claims).

### 2. Five-Pillar Carbon Footprint Calculator
- Quantifies weekly and annual emissions (`kg CO2e`) across **Transportation**, **Electricity**, **Water**, **Food**, and **Waste & Recycling** using DEFRA, EPA, and CEA emission factors.
- Highlights the highest-impact category and maintains historical calculations per student.

### 3. Admin-Verified Daily Eco-Challenges
- Provides daily hands-on sustainability actions (such as planting saplings, watering plants, and cleaning litter) with offline fallback templates and Gemini support.
- Uploading an activity photo awards **0 points upfront** (`PENDING_REVIEW`).
- Administrators inspect uploaded photo proofs under **Admin → Challenge Photos** and **Approve** (crediting EcoPoints) or **Reject** with feedback.

### 4. Campus Sustainability Initiatives
- Administrators create and manage campus events with enforced date validation (`startDate >= today`, `endDate >= startDate`).
- Students can **Join** or **Leave** drives, and the organizer admin verifies participant completion to award initiative points.

### 5. Campus Aerial Map & Admin-Only Bin Management
- Monitors live smart-bin fill levels (`%`) across 5 campus zones:
  - **IT Block** (`BIN-IT-01`)
  - **Main Building** (`BIN-MAIN-02`)
  - **Library** (`BIN-LIB-01`)
  - **College Ground** (`BIN-GRD-04`)
  - **Near Temple** (`BIN-TMP-05`)
- **Empty Bin** resets (`POST /api/smart-bin/empty/:buildingId`) are protected on both frontend UI and backend (`requireAdmin` middleware) so only administrators can reset bin fill levels to `0%`.

### 6. Sustainability Chatbot & Gamification
- Floating **EcoBot** sustainability assistant powered by Google Gemini (`gemini-3.5-flash`).
- Student Dashboard, Green Score, Sustainability Badges, and Account Profile (`student` / `faculty` / `admin` role status).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, React Router v6, Axios, Lucide React, Three.js / React Three Fiber, Canvas Confetti |
| **Backend** | Node.js, Express 4, REST JSON API, `cors`, `dotenv` |
| **Database** | MongoDB Atlas + Mongoose 8 (`mongodb-memory-server` fallback for local dev) |
| **Security** | JWT (`jsonwebtoken`), `bcryptjs`, `protect` & `requireAdmin` middleware |
| **AI Integration** | Google Gemini API (`gemini-3.5-flash`) via native `fetch` |
| **IoT Hardware** | ESP32, HC-SR04 Ultrasonic Sensor, Active Buzzer, 0.96" I2C OLED (`Adafruit_SSD1306` / `Adafruit_GFX`) |
| **Deployment** | Vercel (SPA + `/api/*` rewrite), Render (Express API), MongoDB Atlas |

---

## Repository Structure

```text
EcoPulse/
├── client/                 # React 18 + Vite + Tailwind CSS frontend
│   ├── public/             # Campus aerial map images & static assets
│   ├── src/
│   │   ├── api/            # Axios API clients (auth, carbon, challenges, chat, dashboard, initiatives, smartBin)
│   │   ├── components/     # Navbar (with responsive mobile menu), protected routes, chatbot, shared UI
│   │   ├── context/        # AuthContext (JWT session state)
│   │   └── pages/          # Landing, Dashboard, Calculator, Challenges, Initiatives, Claim Code, Campus Map, Admin, Profile
│   └── vercel.json         # Production /api/* proxy rewrite & SPA fallback
├── server/                 # Node.js + Express + Mongoose backend
│   ├── src/
│   │   ├── config/         # MongoDB Atlas + local in-memory fallback connection
│   │   ├── controllers/    # Route business logic & atomic Smart Bin locking
│   │   ├── middleware/     # JWT auth, requireAdmin guard, global error handler
│   │   ├── models/         # User, CarbonLog, Challenge, Initiative, WasteDeposit, BinStatus, Activity
│   │   ├── routes/         # Express route definitions
│   │   ├── services/       # Carbon calculator, challenge generator, Gemini chat & vision services
│   │   └── utils/          # Token generator, seeders, green score calculator
│   └── tests/              # Integration & API tests
├── iot/                    # IoT module notes
└── contracts/              # Contract & verification metadata
```

---

## ESP32 Hardware Pin Configuration

| Component | ESP32 Pin | Notes |
|---|---|---|
| HC-SR04 `TRIG` | `GPIO 26` | Ultrasonic trigger output |
| HC-SR04 `ECHO` | `GPIO 25` | Ultrasonic echo input |
| Active Buzzer | `GPIO 23` | Audio feedback on waste detection (`<= 20 cm`) |
| 0.96" OLED `SDA` | `GPIO 21` | I2C data (`0x3C`) |
| 0.96" OLED `SCL` | `GPIO 22` | I2C clock |

---

## Local Development Setup

### Prerequisites
- Node.js 18+ (tested on Node.js 22)
- npm
- MongoDB Atlas URI or local MongoDB instance (local dev also falls back to `mongodb-memory-server`)

### 1. Clone the Repository
```bash
git clone https://github.com/AmrutaRabakavi/EcoPulse.git
cd EcoPulse
```

### 2. Configure and Start the Backend
```bash
cd server
npm install
```

Create `server/.env` based on `server/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/ecopulse
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
# Optional for Gemini features:
# GEMINI_API_KEY=your_gemini_api_key_here
# GEMINI_MODEL=gemini-3.5-flash
```

Start the server:
```bash
npm start
```
The API listens on `http://localhost:5000`. Using `mongodb://127.0.0.1:27017/ecopulse` in development automatically starts an in-memory MongoDB server if no local `mongod` service is running.

### 3. Start the Frontend
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://localhost:5000`.

To build the frontend for production:
```bash
npm run build
```

---

## Backend API Endpoints

| Prefix | Purpose |
|---|---|
| `/api/health` | Service and MongoDB connection health check |
| `/api/auth` | Student/admin registration, login, and profile retrieval |
| `/api/dashboard` | EcoPoints, Green Score, badges, and activity overview |
| `/api/activities` | Verified student eco-activity records |
| `/api/points` | EcoPoints transaction ledger |
| `/api/carbon-footprint` | 5-pillar carbon calculations and history |
| `/api/challenges` | Daily challenge generation, photo upload submission, and admin review queue (`approve` / `reject`) |
| `/api/initiatives` | Campus initiative CRUD, student join/leave, and completion verification |
| `/api/smart-bin` | Campus bin list, `detect-waste`, atomic `claim`, `building-telemetry`, and admin `empty` |
| `/api/chat` | EcoBot sustainability Q&A |

---

## Running Backend Tests

From `server/`:
```bash
node tests/smartBinApi.test.js
node tests/carbonCalculator.test.js
node tests/initiativeApi.test.js
node tests/campusImpactMetrics.test.js
node tests/chatApi.test.js
```
