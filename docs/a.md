Dưới đây là sơ đồ kiến trúc đã cập nhật (loại bỏ `web-admin`, chỉ gồm **Mobile / Expo Web App** và **Backend API**):

```mermaid
flowchart TB
  subgraph Client["Apex-Frontend (apps/mobile + packages/shared)"]
    Mobile["Mobile & Expo Web App\n(Expo SDK 53 / Expo Router / React Native)"]
    Shared["Shared Package\n(@apex/shared - Types, Theme, Utils)"]
    Store["MobileStoreContext\n(State & Session)"]
    ApiClient["apiClient\n(Bearer JWT Interceptor)"]
    TokenStore["tokenStorage\n(expo-secure-store / localStorage)"]
    MapUI["HeritageMapView\n(Animated Zoom/Pan + 2-Way Carousel)"]
    AudioUI["AudioGuideBar\n(Web Audio API / expo-audio)"]
  end

  subgraph Backend["Apex-Backend (Express + TypeScript :4000)"]
    Middleware["Security & Middlewares\n(Helmet, CORS, Morgan, Zod, JWT Auth/RBAC)"]
    Gateways["API Gateways (/api/v1)\n(auth, public, explorer, contributor)"]
    Services["Feature Services\n(villages, artisans, library, learning, explorer, contributions, upload)"]
    TTS["narration.service\n(Google TTS / msedge-tts + Map Cache)"]
  end

  subgraph External["Database & External Services"]
    DB[("PostgreSQL on Neon\n(Prisma ORM)")]
    CloudTTS["Google TTS / Edge TTS\n(audio/mpeg vi-VN)"]
    Cloudinary["Cloudinary\n(Signed Upload Params)"]
  end

  Mobile --> Shared
  Mobile --> Store
  Store --> ApiClient
  ApiClient --> TokenStore
  Mobile --> MapUI
  Mobile --> AudioUI

  ApiClient -->|"REST JSON / HTTPS"| Middleware
  AudioUI -->|"GET /api/v1/villages/:slug/narration"| Middleware
  Middleware --> Gateways
  Gateways --> Services
  Gateways --> TTS
  Services -->|"Prisma Client"| DB
  Services -->|"HMAC-SHA1 Signature"| Cloudinary
  TTS -->|"Synthesize MP3"| CloudTTS
```