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

## 3. Cấu hình Environment Variables (`.env`)

Sao chép từ `.env.example` sang `.env` và kiểm tra các biến chính:

```env
NODE_ENV=development
PORT=3000
CORS_ORIGIN=http://localhost:3000,http://localhost:3001,http://localhost:8081,http://localhost:19006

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

# Tùy chọn tạo tài khoản Admin mẫu khi chạy seed
SEED_ADMIN_EMAIL=admin@apex.local
SEED_ADMIN_PASSWORD=ChangeMe123!
SEED_ADMIN_NAME=Apex Admin
```

---

## 4. Docker & PostgreSQL

- Khởi chạy PostgreSQL container:
  ```bash
  npm run db:up
  ```
- Dừng PostgreSQL container:
  ```bash
  npm run db:down
  ```
- Dữ liệu PostgreSQL được lưu bền vững qua Docker Volume `apex_pgdata`.

---

## 5. Prisma Migration, Seed & Studio

- Đồng bộ migration có sẵn lên Database:
  ```bash
  npm run db:deploy
  ```
- Tạo migration mới khi chỉnh sửa `prisma/schema.prisma` (môi trường dev):
  ```bash
  npm run db:migrate -- --name <ten_migration>
  ```
- Generate Prisma Client sau khi thay đổi schema:
  ```bash
  npm run db:generate
  ```
- Chạy Seed dữ liệu mẫu:
  ```bash
  npm run db:seed
  ```
- Mở Prisma Studio để xem/kiểm tra dữ liệu trực quan:
  ```bash
  npm run db:studio
  ```

---

## 6. Khởi chạy Backend & Kiểm tra

- Chạy chế độ development (watch mode):
  ```bash
  npm run start:dev
  ```
- Build & kiểm tra TypeScript:
  ```bash
  npm run typecheck
  npm run build
  ```
- Chạy E2E test:
  ```bash
  npm run test:e2e
  ```
- **Health Check API:** `GET http://localhost:3000/health`
- **Swagger API Docs:** `http://localhost:3000/api/docs`

---

## 7. Kiến trúc & Quy tắc viết Module mới

Mọi module nghiệp vụ trong `src/modules/<module-name>/` **bắt buộc** tuân thủ luồng:

```text
Controller -> DTO -> Service -> Repository -> Prisma ORM -> PostgreSQL
```

Cấu trúc chuẩn của một module:

```text
src/modules/<module-name>/
├── controllers/
│   └── <module-name>.controller.ts
├── dto/
│   ├── create-<entity>.dto.ts
│   └── update-<entity>.dto.ts
├── services/
│   └── <module-name>.service.ts
├── repositories/
│   └── <module-name>.repository.ts
└── <module-name>.module.ts
```

### Quy tắc phân tầng bắt buộc:
1. **Controller:** Chỉ nhận HTTP Request, validate qua DTO, gọi Service, trả Response. Không chứa Business Logic, không inject `PrismaService` hoặc `Repository`.
2. **DTO:** Dùng `class-validator` và `class-transformer` + `@nestjs/swagger`. Không dùng Prisma Model làm Request DTO.
3. **Service:** Chứa Business Logic, gọi `Repository`. Không inject `PrismaService` trực tiếp.
4. **Repository:** Inject `PrismaService`, đóng gói toàn bộ truy vấn Prisma. Không chứa Business Logic của Controller.
5. **Global Shared:** Tái sử dụng `PrismaModule`, `AllExceptionsFilter`, `LoggingInterceptor`, `TransformResponseInterceptor`, `JwtAuthGuard`, `RolesGuard`, `@Public()`, `@Roles()`, `@CurrentUser()`.
