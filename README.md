# APEX Backend — Làng nghề Việt Nam

Backend Base được xây dựng theo kiến trúc **Modular Monolith** với **NestJS + TypeScript + Prisma ORM + PostgreSQL (Docker)**.

---

## 1. Yêu cầu môi trường

- **Node.js** >= 20 (khuyến nghị Node 22 LTS)
- **npm** >= 10
- **Docker** & **Docker Compose** (để chạy PostgreSQL local)

---

## 2. Hướng dẫn khởi chạy nhanh cho thành viên mới

```bash
git clone <repository-url>
cd Apex-Backend
npm install
cp .env.example .env
npm run db:up
npm run db:deploy
npm run db:seed
npm run start:dev
```

> Trên Windows PowerShell, thay `cp .env.example .env` bằng `Copy-Item .env.example .env`.

---

## 3. Sơ đồ kiến trúc (Architecture Diagram)

```mermaid
flowchart LR
  Client["Client (Mobile / Web)"] --> Middleware["Helmet + CORS + Rate Limit (Throttler)"]
  Middleware --> Guards["JwtAuthGuard + RolesGuard"]
  Guards --> Pipes["Global ValidationPipe"]
  Pipes --> Controller["Controller (HTTP Layer)"]
  Controller --> Service["Service (Business Logic)"]
  Service --> Repository["Repository (Data Access)"]
  Repository --> Prisma["Prisma ORM"]
  Prisma --> DB[("PostgreSQL (Docker)")]
```

---

## 4. Cấu trúc thư mục

```text
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── common/
│   │   ├── decorators/     # @Public, @Roles, @CurrentUser
│   │   ├── filters/        # AllExceptionsFilter
│   │   ├── guards/         # JwtAuthGuard, RolesGuard
│   │   ├── interceptors/   # LoggingInterceptor, TransformResponseInterceptor
│   │   ├── interfaces/     # ApiResponse, ApiErrorResponse, JwtPayload
│   │   └── pipes/          # Global ValidationPipe
│   ├── config/
│   │   └── configuration.ts
│   ├── database/
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── craft-types/
│   │   ├── craft-villages/
│   │   ├── village-experiences/
│   │   ├── posts/
│   │   ├── comments/
│   │   ├── interactions/
│   │   ├── reports/
│   │   ├── ai-trip-planner/
│   │   ├── itineraries/
│   │   └── admin/
│   ├── app.controller.ts   # GET /api/v1/health
│   ├── app.module.ts
│   ├── app.repository.ts
│   ├── app.service.ts
│   └── main.ts
├── test/
│   ├── app.e2e-spec.ts
│   └── jest-e2e.json
├── docker-compose.yml
├── Dockerfile
├── eslint.config.mjs
├── .prettierrc
├── .env.example
└── package.json
```

---

## 5. Cấu hình Environment Variables (`.env`)

Sao chép từ `.env.example` sang `.env`:

```env
NODE_ENV=development
PORT=3000
CORS_ORIGIN=http://localhost:3000,http://localhost:3001,http://localhost:8081,http://localhost:19006

THROTTLE_TTL=60000
THROTTLE_LIMIT=60

POSTGRES_USER=postgres
POSTGRES_PASSWORD=password
POSTGRES_DB=apex_db
POSTGRES_PORT=5432

# Chạy Backend trực tiếp trên máy tính -> dùng localhost
DATABASE_URL="postgresql://postgres:password@localhost:5432/apex_db?schema=public"

# Chạy Backend bên trong Docker Compose -> đổi localhost thành tên service `postgres`:
# DATABASE_URL="postgresql://postgres:password@postgres:5432/apex_db?schema=public"

JWT_SECRET=change_this_secret_to_a_long_random_string
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=change_this_refresh_secret_to_a_long_random_string
JWT_REFRESH_EXPIRES_IN=7d

SEED_ADMIN_EMAIL=admin@apex.local
SEED_ADMIN_PASSWORD=ChangeMe123!
SEED_ADMIN_NAME=Apex Admin
```

---

## 6. Luồng xác thực (Authentication & Guest Access Flow)

- **Guest Access:** Các route gắn `@Public()` cho phép truy cập không cần JWT.
- **Protected Routes:** Mặc định toàn bộ endpoint yêu cầu `Authorization: Bearer <accessToken>` hợp lệ.
- **Refresh Token Rotation:**
  - `POST /api/v1/auth/register` & `POST /api/v1/auth/login`: Cấp cặp `accessToken` + `refreshToken`, lưu bản băm SHA-256 của `refreshToken` vào bảng `refresh_tokens`.
  - `POST /api/v1/auth/refresh`: Xác thực `refreshToken`, thu hồi token cũ và cấp cặp token mới. Nếu phát hiện dùng lại token đã thu hồi, hệ thống thu hồi toàn bộ phiên đăng nhập của user.
  - `POST /api/v1/auth/logout`: Thu hồi `refreshToken` hiện tại.
  - `GET /api/v1/auth/me`: Trả về thông tin user đang đăng nhập.

---

## 7. Docker, Prisma Migration & Seed

- Khởi chạy / dừng PostgreSQL container:
  ```bash
  npm run db:up
  npm run db:down
  ```
- Đồng bộ migration có sẵn: `npm run db:deploy`
- Tạo migration mới khi sửa `prisma/schema.prisma`:
  ```bash
  npm run db:migrate -- --name <ten_migration>
  ```
- Generate Prisma Client: `npm run db:generate`
- Chạy Seed dữ liệu mẫu: `npm run db:seed`
- Mở Prisma Studio: `npm run db:studio`

---

## 8. Chạy Backend, Swagger & Kiểm thử

- Chạy development: `npm run start:dev`
- Kiểm tra Lint, TypeScript, Build & Tests:
  ```bash
  npm run lint
  npm run typecheck
  npm run build
  npm test
  npm run test:e2e
  ```
- **Health Check API:** `GET http://localhost:3000/api/v1/health`
- **Swagger API Docs (chỉ bật ngoài `production`):** `http://localhost:3000/api/docs`

---

## 9. Quy ước Git & Quy tắc viết Module mới

- **Nhánh:** `main` (production-ready), `develop` (tích hợp), `feature/*` (tính năng), `fix/*` (sửa lỗi). Không push trực tiếp vào `main`.
- **Conventional Commits:** `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`.
- **Phân tầng bắt buộc:** `Controller → DTO → Service → Repository → Prisma ORM → PostgreSQL`.
  - Controller không chứa business logic, không inject `PrismaService` hay `Repository`.
  - Service không inject `PrismaService` trực tiếp.
  - Repository đóng gói toàn bộ truy vấn Prisma.
