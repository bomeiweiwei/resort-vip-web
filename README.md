# VIP Resort AI Assistant — Frontend

A React SPA for resort VIP guests, providing a personalized AI chat assistant, itinerary planner, AI photo/voice tour guide, and an interactive resort map. The backend (FastAPI + Azure / Gemini AI + RAG) is under development; all data currently comes from mocks.

---

## Tech Stack

| Layer | Libraries |
|---|---|
| Framework | React 19, TypeScript ~6, Vite 8 |
| Routing | React Router DOM 7 |
| HTTP | Axios |
| Maps | @react-google-maps/api |
| Markdown | react-markdown, remark-gfm |
| Icons | Lucide React |
| Linting | ESLint 10, typescript-eslint |

---

## Routes

| Path | Component | Access |
|---|---|---|
| `/login` | `LoginPage` | Public |
| `/vip-login?token=<jwt>` | `VipLoginPage` | Public — magic-link entry point |
| `/logout` | `LogoutPage` | Public — clears session, redirects to `/login` |
| `/assistant` | `AssistantPage` | Protected |
| `/itinerary` | `ItineraryPage` | Protected |
| `/guide` | `GuidePage` | Protected — capture photo / text / voice |
| `/guide/loading` | `GuideLoadingPage` | Protected — analyzing interstitial |
| `/guide/result` | `GuideResultPage` | Protected — guide answer + follow-up chat |
| `/map` | `MapPage` | Protected — placeholder |
| `/google-map` | `GoogleMapPage` | Protected — live interactive map |

`ProtectedRoute` checks `localStorage.customer_access_token`. Unauthenticated requests redirect to `/login`.

### Magic-link login (`/vip-login`)

The backend emails VIP guests a one-time link containing a signed JWT. `VipLoginPage` extracts the token, calls `vipMagicLogin()`, and persists the session identically to password login. Invalid or missing tokens fall back to `/login`.

### AI Guide flow (`/guide` → `/guide/loading` → `/guide/result`)

`GuidePage` captures a photo (camera or upload), typed text, or a voice recording about a resort attraction. The capture is analyzed by `analyzeGuideInput()` while `GuideLoadingPage` shows a localized loading state, then `GuideResultPage` renders the guide's answer (Markdown formatting, optional base64 audio playback) and supports follow-up questions within the same conversation context.

---

## Project Structure

```
src/
├── apis/
│   ├── apiClient.ts          # Axios instance
│   ├── authApi.ts            # /api/auth/login, /api/auth/vip-login
│   ├── assistantApi.ts       # /api/assistant/{send-msg,speech-to-text}
│   ├── itineraryApi.ts       # /api/itinerary/{exclusive-itinerary,feedback}
│   ├── attractionApi.ts      # /api/attractions/recommended
│   └── guideApi.ts           # /api/guide/analyze (multipart: image/text/voice)
│
├── components/
│   ├── Header.tsx             # Title + zh/en language toggle
│   └── Sidebar.tsx            # Nav + guest name/room from customer_profile
│
├── layouts/
│   └── MainLayout.tsx        # Sidebar + Header + <Outlet />, owns currentLang state
│
├── mocks/                    # JSON fixtures for VITE_USE_MOCK=true
│
├── pages/
│   ├── LoginPage.tsx
│   ├── VipLoginPage.tsx
│   ├── LogoutPage.tsx
│   ├── AssistantPage.tsx     # Chat UI with voice recording
│   ├── ItineraryPage.tsx     # Date/preference filtered timeline
│   ├── GuidePage.tsx         # Photo/text/voice capture
│   ├── GuideLoadingPage.tsx  # Analyzing interstitial
│   ├── GuideResultPage.tsx   # Guide answer + follow-up chat
│   ├── MapPage.tsx           # Placeholder
│   └── GoogleMapPage.tsx     # Live map via @react-google-maps/api
│
├── routes/
│   └── ProtectedRoute.tsx
│
├── styles/
│   ├── Itinerary.css
│   ├── assistant.css
│   ├── guide.css
│   └── google-map.css
│
├── types/
│   ├── auth.ts               # LoginRequest, LoginResponse, CustomerProfile, VipMagicLoginResponse
│   ├── assistant.ts          # SpeechToTextResponse, AssistantResponse
│   ├── itinerary.ts          # ItinerarySchedule, ItineraryDateGroup, feedback types
│   ├── attraction.ts         # Attraction
│   └── chat_message.ts
│
├── App.tsx
├── main.tsx
└── index.css
```

---

## Getting Started

```bash
npm install
npm run dev        # http://localhost:5173
```

### Environment variables

Create `.env.development` in the project root:

```env
VITE_USE_MOCK=true                      # Use src/mocks/ instead of live backend
VITE_PROXY_API=http://localhost:8001    # Proxy /api/* to FastAPI when mock is off
```

When `VITE_USE_MOCK=true`, every API module returns its local JSON fixture and never hits the network. Toggle it off to point at a running FastAPI instance. `GoogleMapPage` always calls the Google Maps JavaScript API directly (it's not gated by the mock flag), so it needs a valid API key to render locally.

---

## Commands

```bash
npm run dev       # Start Vite dev server
npm run build     # tsc -b && vite build
npm run lint      # ESLint
npm run preview   # Serve the production build locally
```

---

## Docker

Two-stage build — `node:24-alpine` compiles the Vite bundle, `nginx:1.29-alpine` serves it on port 80. `VITE_USE_MOCK` is forced to `false` inside the image.

```bash
# Build frontend image
docker build --no-cache --build-arg VITE_PROXY_API=http://localhost:8001 -t resort-vip-web .

# Build backend image (run from the FastAPI repo)
docker build --no-cache -t resort-vip-api .

# Run frontend
docker run -d --name resort-vip-web -p 5174:80 resort-vip-web
```

---

## API Layer

All HTTP calls live in `src/apis/`. Components never call Axios directly.

Mock-guard pattern used in every API file:

```typescript
const useMock = import.meta.env.VITE_USE_MOCK === "true";

export async function someCall(...) {
  if (useMock) return mockData as SomeType;
  const { data } = await apiClient.post<SomeType>("/api/...", ...);
  return data;
}
```

---

## Layout & Responsive Design

`MainLayout` composes `Sidebar` + `Header` + `<Outlet />`. Breakpoint: **768 px**.

- **Desktop** — fixed 320 px sidebar on the left
- **Mobile** — no sidebar; bottom navigation bar
- On the guest's first click/touch, the app shell requests fullscreen to hide the mobile browser chrome

---

## Localization

There is no i18n library. `MainLayout` derives `currentLang` (`"zh" | "en"`) from `customer_profile.country_code` on load (`"TW"` → `zh`, otherwise `en`), and the guest can toggle it via the `Globe` button in `Header`. `currentLang` flows down as a prop to `Sidebar`/`Header` and to routed pages via `Outlet context={{ currentLang }}`. Bilingual copy is written as local `translations` objects shaped `{ zh: "...", en: "..." }` and indexed by `currentLang` — follow this pattern for new user-facing text rather than adding a translation library.

---

## Session Storage

After login, two `localStorage` keys are written:

| Key | Value |
|---|---|
| `customer_access_token` | JWT string |
| `customer_profile` | JSON-serialized `CustomerProfile` |

Visiting `/logout` (`LogoutPage`) clears both keys and redirects to `/login`. The same clear-and-redirect happens automatically from `apiClient`'s response interceptor on any `401`.

---

## Coding Conventions

- Functional components only — no class components
- Component filenames: `PascalCase`; handlers and functions: `camelCase`
- Avoid `any`; use shared types in `src/types/`
- Bilingual `{ zh, en }` copy objects for user-facing text — see [Localization](#localization)
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) with a `(frontend)` scope:

```
feat(frontend): ...
fix(frontend): ...
refactor(frontend): ...
```

---

## Roadmap

| Phase | Scope |
|---|---|
| 1 | Login, magic-link login, logout, layout, responsive design, bilingual UI — **done** |
| 2 | FastAPI integration, user profile API, resort recommendation API |
| 3 | AI chat assistant, AI photo/voice guide, Azure / Gemini integration, RAG knowledge base |
| 4 | Speech-to-text / text-to-speech, image recognition, personalized recommendations, live resort map |
