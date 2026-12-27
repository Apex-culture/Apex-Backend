# Kiến Trúc & Cấu Trúc Source Code — APEX Backend (Làng nghề Việt Nam)

Tài liệu này mô tả toàn bộ kiến trúc hệ thống, các chức năng nền tảng đã xây dựng, cấu trúc thư mục source code và vai trò/tác dụng của từng thành phần trong dự án **APEX – Làng nghề Việt Nam**.

---

## 1. Tổng quan Kiến trúc Hệ thống

- **Mô hình kiến trúc:** **Modular Monolith** trên nền tảng **NestJS + TypeScript**.
- **Database & ORM:** **PostgreSQL 16** chạy trong **Docker Container**, quản lý thông qua **Prisma ORM** (schema + migrations + seed).
- **Định vị sản phẩm:** 100% phi thương mại — lưu giữ, lan tỏa và kết nối giá trị văn hóa làng nghề Việt Nam.
- **API Standard:** RESTful API dưới prefix `/api/v1`, tài liệu hóa tự động qua **Swagger** (`/api/docs`), kiểm tra trạng thái qua `GET /api/v1/health`.

### 1.1 Sơ đồ luồng xử lý Request (Request Lifecycle)

```mermaid
flowchart LR
  Client["Client (Mobile / Web)"] --> Helmet["Helmet (Security Headers)"]
  Helmet --> CORS["CORS (Env Origins)"]
  CORS --> Throttler["ThrottlerGuard (Rate Limit)"]
  Throttler --> AuthGuard["JwtAuthGuard (@Public / @OptionalAuth / Bearer JWT)"]
  AuthGuard --> RolesGuard["RolesGuard (@Roles RBAC)"]
  RolesGuard --> Logging["LoggingInterceptor"]
  Logging --> Pipe["ValidationPipe (DTO Validation)"]
  Pipe --> Controller["Controller"]
  Controller --> Service["Service"]
  Service --> Repository["Repository"]
  Repository --> Prisma["PrismaService (Prisma ORM)"]
  Prisma --> DB[("PostgreSQL (Docker)")]
  Service --> Transform["TransformResponseInterceptor"]
  Pipe -.->|"Lỗi"| Filter["AllExceptionsFilter"]
  Service -.->|"Lỗi"| Filter
```

### 1.2 Quy tắc phân tầng bắt buộc trong mỗi Module

Mọi module nghiệp vụ trong `src/modules/` đều tuân thủ một chiều dữ liệu duy nhất:

```text
Controller  ──►  DTO  ──►  Service  ──►  Repository  ──►  Prisma ORM  ──►  PostgreSQL
```

| Tầng | Trách nhiệm chính | Giới hạn bắt buộc |
| :--- | :--- | :--- |
| **Controller** | Nhận HTTP Request, gắn Decorator phân quyền/Swagger, gọi Service, trả HTTP Response | Không chứa Business Logic, không inject `PrismaService` hoặc `Repository` |
| **DTO** | Định nghĩa cấu trúc dữ liệu vào/ra, validate bằng `class-validator`, transform bằng `class-transformer`, mô tả Swagger | Không dùng Prisma Model làm Request DTO |
| **Service** | Xử lý Business Logic, kiểm tra điều kiện nghiệp vụ, điều phối các Repository | Không inject `PrismaService` trực tiếp |
| **Repository** | Đóng gói toàn bộ truy vấn CRUD/SQL thông qua `PrismaService` | Không chứa logic xử lý HTTP hay nghiệp vụ Controller |

---

## 2. Cấu trúc Thư mục Source Code & Ý nghĩa từng phần

```text
Apex-Backend/
├── prisma/
│   ├── schema.prisma                         # Định nghĩa toàn bộ Database Schema & quan hệ
│   ├── migrations/                           # Lịch sử các bản migration SQL (quản lý bằng Git)
│   └── seed.ts                               # Khởi tạo dữ liệu mẫu (loại nghề, làng nghề, admin)
│
├── src/
│   ├── config/
│   │   └── configuration.ts                  # Đọc & chuẩn hóa biến môi trường (.env) cho toàn app
│   │
│   ├── database/
│   │   ├── prisma.module.ts                  # Global Module cung cấp PrismaService cho mọi module
│   │   └── prisma.service.ts                 # Quản lý kết nối ($connect / $disconnect) tới PostgreSQL
│   │
│   ├── common/                               # Các thành phần hạ tầng dùng chung toàn hệ thống
│   │   ├── decorators/
│   │   │   ├── public.decorator.ts           # @Public() — đánh dấu API mở cho Guest không cần JWT
│   │   │   ├── optional-auth.decorator.ts    # @OptionalAuth() — Guest hoặc Bearer JWT để cá nhân hóa response
│   │   │   ├── roles.decorator.ts            # @Roles(...) — yêu cầu vai trò cụ thể (ADMIN/ARTISAN/MEMBER)
│   │   │   └── current-user.decorator.ts     # @CurrentUser() — trích xuất thông tin user từ JWT payload
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts             # Kiểm tra JWT Bearer Token, hỗ trợ @Public() và @OptionalAuth()
│   │   │   └── roles.guard.ts                # Đối chiếu user.role với @Roles(...) của endpoint
│   │   ├── filters/
│   │   │   └── all-exceptions.filter.ts      # Bắt mọi lỗi toàn cục, chuẩn hóa JSON Error Response
│   │   ├── interceptors/
│   │   │   ├── logging.interceptor.ts        # Log HTTP Method, URL, Status Code và thời gian xử lý (ms)
│   │   │   └── transform-response.interceptor.ts # Bọc response thành công theo format thống nhất
│   │   ├── interfaces/
│   │   │   └── api-response.interface.ts     # TypeScript interfaces cho ApiResponse, ApiErrorResponse, JwtPayload
│   │   └── pipes/
│   │       └── validation.pipe.ts            # Global ValidationPipe (whitelist, forbidNonWhitelisted, transform)
│   │
│   ├── modules/                              # 12 Domain Modules (Modular Monolith)
│   │   ├── auth/                             # Xác thực JWT Access/Refresh Token, Logout, Me
│   │   ├── users/                            # Quản lý người dùng
│   │   ├── craft-types/                      # Danh mục loại hình nghề thủ công
│   │   ├── craft-villages/                   # Thông tin làng nghề truyền thống
│   │   ├── village-experiences/              # Hoạt động trải nghiệm tại làng nghề
│   │   ├── posts/                            # Bài viết cộng đồng & đề xuất làng nghề mới
│   │   ├── comments/                         # Bình luận & phản hồi bài viết
│   │   ├── interactions/                     # Like, Bookmark bài viết & Lưu làng nghề
│   │   ├── reports/                          # Báo cáo vi phạm bài viết / bình luận
│   │   ├── ai-trip-planner/                  # Phiên chat & tin nhắn gợi ý lịch trình AI
│   │   ├── itineraries/                      # Lịch trình trải nghiệm người dùng lưu lại
│   │   └── admin/                            # Kiểm duyệt nghệ nhân, bài viết, báo cáo
│   │
│   ├── app.module.ts                         # Module gốc kết nối Config, Throttler, Prisma, 12 Modules & Global Guards
│   ├── app.controller.ts                     # Cung cấp endpoint GET /api/v1/health
│   ├── app.service.ts                        # Kiểm tra trạng thái ứng dụng & DB cho Health Check
│   ├── app.repository.ts                     # Thực thi truy vấn `SELECT 1` kiểm tra kết nối PostgreSQL
│   └── main.ts                               # Entry point: Helmet, Prefix, CORS, Pipes, Filters, Interceptors, Swagger
│
├── test/
│   ├── app.e2e-spec.ts                       # Bộ E2E test kiểm tra Health, Guest, Auth, Refresh, Logout, Validation
│   └── jest-e2e.json                         # Cấu hình Jest cho E2E test
│
├── docker-compose.yml                        # Khởi chạy PostgreSQL 16 Docker container + Volume + Healthcheck
├── Dockerfile                                # Build image production đa tầng cho NestJS + Prisma
├── eslint.config.mjs                         # Quy tắc kiểm tra chất lượng code (ESLint + TypeScript + Prettier)
├── .prettierrc                               # Quy chuẩn format code thống nhất
├── .env.example                              # File mẫu biến môi trường
├── AGENTS.md                                 # Quy ước phát triển & Git workflow cho nhóm / AI Agents
└── README.md                                 # Hướng dẫn cài đặt, chạy dự án và kiểm thử
```

---

## 3. Các Chức năng Nền tảng đã có

### 3.1 Hệ thống Xác thực & Phân quyền (`auth`)
Hệ thống áp dụng cơ chế bảo mật **Fail-closed**: mặc định mọi endpoint đều yêu cầu JWT hợp lệ (`JwtAuthGuard` gắn toàn cục). `@Public()` cho phép Guest truy cập; `@OptionalAuth()` cho phép Guest hoặc user có JWT hợp lệ để cá nhân hóa response.

| Endpoint | Quyền | Tác dụng |
| :--- | :--- | :--- |
| `POST /api/v1/auth/register` | Public (Guest) | Đăng ký tài khoản `MEMBER`, hash mật khẩu bằng `bcryptjs`, trả về `accessToken` + `refreshToken` |
| `POST /api/v1/auth/login` | Public (Rate limit 10/phút) | Xác thực email/mật khẩu, cấp cặp token mới |
| `POST /api/v1/auth/refresh` | Public (Rate limit 20/phút) | **Refresh Token Rotation**: kiểm tra chữ ký + hash trong DB, thu hồi token cũ và cấp cặp mới; nếu phát hiện dùng lại token đã thu hồi sẽ thu hồi toàn bộ phiên của user |
| `POST /api/v1/auth/logout` | Protected (Bearer JWT) | Thu hồi refresh token được gửi; nếu bỏ qua token thì thu hồi tất cả phiên của user |
| `GET /api/v1/auth/me` | Protected (Bearer JWT) | Trả về thông tin hồ sơ người dùng đang đăng nhập |

### 3.2 Kiểm tra Sức khỏe & Tài liệu API
- **`GET /api/v1/health`** (`Public`): Trả về trạng thái service và kết nối thực tế tới PostgreSQL (`connected` / `disconnected`).
- **Swagger UI (`/api/docs`)**: Tự động sinh tài liệu OpenAPI hỗ trợ thử nghiệm Bearer Token trực tiếp (tự động tắt khi `NODE_ENV=production`).

### 3.3 Khung nền tảng của 11 Module nghiệp vụ còn lại
Mỗi module đã được tạo đầy đủ `*.module.ts`, `controllers/`, `dto/`, `services/`, `repositories/` và 1 endpoint `GET` nền tảng kết nối thực tế với Prisma để kiểm chứng kiến trúc:
- `GET /api/v1/users` (`@Roles(UserRole.ADMIN)`)
- `GET /api/v1/craft-types` (`@Public()`)
- `GET /api/v1/craft-villages` (`@Public()`)
- `GET /api/v1/village-experiences` (`@Public()`)
- `GET /api/v1/posts` (`@OptionalAuth()`)
- `GET /api/v1/comments/post/:postId` (`@Public()`)
- `GET /api/v1/interactions/saved-villages` (Protected)
- `GET /api/v1/reports/me` (Protected)
- `GET /api/v1/ai-trip-planner/sessions` (Protected)
- `GET /api/v1/itineraries/me` (Protected)
- `GET /api/v1/admin/summary` (`@Roles(UserRole.ADMIN)`)

### 3.4 Bài viết, làng nghề & tương tác cộng đồng

| Endpoint | Quyền | Tác dụng |
| :--- | :--- | :--- |
| `GET /api/v1/posts/feed` | Optional Auth | Feed bài viết đã xuất bản, phân trang theo `page`/`limit`, lọc `village_id`, sắp xếp `latest` hoặc `popular` |
| `GET /api/v1/posts/:postId` | Optional Auth | Chi tiết bài viết đã xuất bản, gồm trạng thái like/bookmark của user nếu có JWT |
| `POST /api/v1/posts/:postId/like` | Protected | Bật/tắt like và cập nhật số lượt thích trong cùng transaction |
| `GET /api/v1/craft-villages/:slugOrId` | Optional Auth | Chi tiết làng nghề active, trải nghiệm và trạng thái bookmark |
| `POST /api/v1/craft-villages/:id/view` | Public | Tăng nguyên tử lượt xem làng nghề active |
| `POST /api/v1/bookmarks/toggle` | Protected | Bật/tắt bookmark bài viết hoặc lưu làng nghề |
| `GET /api/v1/bookmarks` | Protected | Danh sách bookmark phân trang, lọc theo loại và tổng số bài viết/làng nghề đã lưu |

---

## 4. Kiến trúc Cơ sở dữ liệu (PostgreSQL + Prisma)

Database được thiết kế gồm **6 nhóm bảng** (17 models) sử dụng **UUID** làm khóa chính:

| Nhóm | Bảng (`@@map`) | Ý nghĩa & Mục đích |
| :--- | :--- | :--- |
| **1. Người dùng & Xác thực** | `users`, `artisan_profiles`, `refresh_tokens` | Lưu tài khoản (`MEMBER`, `ARTISAN`, `ADMIN`), hồ sơ xác thực nghệ nhân (`PENDING`/`APPROVED`/`REJECTED`) và hash của Refresh Token |
| **2. Làng nghề** | `craft_types`, `craft_villages`, `village_experiences` | Danh mục nghề, thông tin địa điểm/tọa độ/giá/vùng miền (`NORTH`/`CENTRAL`/`SOUTH`) và các hoạt động trải nghiệm |
| **3. Bài viết cộng đồng** | `posts`, `post_media`, `post_evidences` | Bài viết cộng đồng (hỗ trợ đề xuất làng nghề mới khi `villageId` trống), đính kèm ảnh/video và nguồn minh chứng |
| **4. Tương tác cộng đồng** | `comments`, `post_likes`, `post_bookmarks`, `saved_villages` | Bình luận đa cấp (`parentId`), thích/lưu bài viết và lưu làng nghề với Unique Constraint chống trùng |
| **5. Báo cáo & Kiểm duyệt** | `reports` | Tiếp nhận và xử lý báo cáo vi phạm đối với bài viết hoặc bình luận |
| **6. AI Trip Planner** | `chat_sessions`, `chat_messages`, `itineraries` | Lưu lịch sử hội thoại AI của từng user và lịch trình trải nghiệm linh hoạt bằng kiểu `Json` (`scheduleData`) |

---

## 5. Chuẩn hóa Response, Lỗi & Kiểm thử

- **Success Response** (qua `TransformResponseInterceptor`):
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Success",
    "data": {},
    "timestamp": "2026-12-23T08:00:00.000Z",
    "path": "/api/v1/..."
  }
  ```
- **Error Response** (qua `AllExceptionsFilter`, không trả Stack Trace ra client):
  ```json
  {
    "success": false,
    "statusCode": 400,
    "error": "BadRequestException",
    "message": ["..."],
    "timestamp": "2026-12-23T08:00:00.000Z",
    "path": "/api/v1/..."
  }
  ```
- **Kiểm thử tự động:**
  - Unit Test (`npm test`): kiểm thử auth/refresh/logout, social feed và post detail, làng nghề và lượt xem, cùng like/bookmark interactions.
  - E2E Test (`npm run test:e2e`): `test/app.e2e-spec.ts` (test kết nối DB, Guest access, Protected route `401`, Validation `400`, Register, Login, `/auth/me`, Refresh rotation, Logout).
