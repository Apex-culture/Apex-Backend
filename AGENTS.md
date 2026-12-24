# AGENTS.md — Apex Backend (Làng nghề Việt Nam)

## 1. Project Overview & Core Mission

- **Project:** Apex – Làng nghề Việt Nam (*Kết nối quá khứ, lan tỏa giá trị truyền thống*).
- **Core Values:** **Lưu giữ (Preserve) – Lan tỏa (Spread) – Kết nối (Connect)**.
- **Positioning:** 100% phi thương mại. Hệ thống tôn vinh nghệ nhân và văn hóa làng nghề Việt Nam, tuyệt đối không xây dựng tính năng mua bán, giỏ hàng hay thanh toán.
- **Architecture:** Modular Monolith (không tự ý tách thành Microservices), RESTful API (`/api/v1`), chạy cổng `3000` (mặc định qua `PORT` trong `.env`), Swagger Docs tại `/api/docs`, Health Check tại `/health`.

---

## 2. Tech Stack & Directory Structure

- **Stack:** Node.js, TypeScript, **NestJS**, **PostgreSQL** (Docker local), **Prisma ORM** (ORM duy nhất), `class-validator`, `class-transformer`, `@nestjs/config`, `@nestjs/swagger`, JWT (`@nestjs/jwt` + `passport-jwt`), `bcryptjs`, Jest + Supertest.
- **Database Policy:** Chỉ sử dụng PostgreSQL chạy trong Docker Container (`docker-compose.yml`). **Không** sử dụng Neon hoặc bất kỳ Cloud DB nào khác.
- **Directory Layout:**
  - `prisma/`: `schema.prisma`, `migrations/`, `seed.ts`
  - `src/config/`: `configuration.ts`
  - `src/database/`: `prisma.module.ts`, `prisma.service.ts`
  - `src/common/`: `decorators/`, `filters/`, `guards/`, `interceptors/`, `interfaces/`, `pipes/`
  - `src/modules/`:
    - `auth`, `users`, `craft-types`, `craft-villages`, `village-experiences`, `posts`, `comments`, `interactions`, `reports`, `ai-trip-planner`, `itineraries`, `admin`
  - `src/app.module.ts`, `src/app.controller.ts`, `src/app.service.ts`, `src/app.repository.ts`, `src/main.ts`
  - `test/`: `app.e2e-spec.ts`, `jest-e2e.json`

---

## 3. Mandatory Layered Architecture

Mọi module trong `src/modules/<module-name>/` **bắt buộc** tuân thủ luồng xử lý:

**`Controller → DTO → Service → Repository → Prisma ORM → PostgreSQL`**

- **Controller (`controllers/`):** Tiếp nhận HTTP Request, gọi Service, trả HTTP Response. Không chứa Business Logic, không truy cập Database trực tiếp, không inject `PrismaService` hay `Repository`.
- **DTO (`dto/`):** Dùng `class-validator`, `class-transformer`, `@nestjs/swagger`. Phân biệt DTO cho Create/Update/Query. Không dùng Prisma Model làm Request DTO.
- **Service (`services/`):** Chứa Business Logic, gọi `Repository`. **Không** được inject `PrismaService` trực tiếp.
- **Repository (`repositories/`):** Inject `PrismaService`, đóng gói toàn bộ truy vấn Prisma/CRUD. Không chứa logic của Controller.
- **Global Shared:** Tái sử dụng `PrismaModule`, `JwtAuthGuard`, `RolesGuard`, `AllExceptionsFilter`, `LoggingInterceptor`, `TransformResponseInterceptor`, `@Public()`, `@Roles()`, `@CurrentUser()`.

---

## 4. Database & Prisma Conventions

- Sử dụng **UUID** làm Primary Key (`@id @default(uuid()) @db.Uuid`).
- Dùng `Enum` cho trạng thái/vai trò/vùng miền; `Decimal` cho chi phí/tọa độ; `Json` cho dữ liệu linh hoạt (`scheduleData`).
- Có `createdAt`, `updatedAt`, Foreign Key, Index cho cột lọc/tìm kiếm, Unique Constraint chống trùng tương tác (`post_likes`, `post_bookmarks`, `saved_villages`), và **Soft Delete** (`deletedAt`) cho dữ liệu cộng đồng.
- Thay đổi schema phải tạo migration bằng `npm run db:migrate -- --name <ten_migration>` (không chỉ dùng `db push`) và commit thư mục `prisma/migrations/`.

---

## 5. Verification Gate

Trước khi kết thúc bất kỳ nhiệm vụ code nào, bắt buộc chạy và pass:
1. `npm run db:generate` (nếu có thay đổi `prisma/schema.prisma`)
2. `npm run lint`
3. `npm run typecheck`
4. `npm run build`
5. `npm test`
6. `npm run test:e2e` (khi Docker PostgreSQL đang chạy)

---

## 6. Git Branch & Commit Conventions

- **Branch naming:** `<type>/<scope>-<mo-ta-ngan-kebab-case>` (chỉ dùng `a-z`, `0-9`, `-`; tối đa ~50 ký tự; cấm push trực tiếp vào `main`).
  - `<type>`: `feat/`, `fix/`, `refactor/`, `ui/`, `style/`, `docs/`, `test/`, `chore/`, `hotfix/`.
- **Commit message (Conventional Commits v1.0.0):** `<type>(<scope>): <mô tả ngắn gọn bằng động từ nguyên mẫu, không dấu chấm cuối>`
  - `<type>`: `feat`, `fix`, `refactor`, `style`, `docs`, `test`, `chore`, `perf`.
  - `<scope>` cho `Apex-Backend`: `api`, `auth`, `villages`, `artisans`, `learning`, `explorer`, `contributor`, `admin`, `prisma`, `tts`, `upload`.
- **Không commit:** `.env`, API key, `node_modules/`, `dist/`.

