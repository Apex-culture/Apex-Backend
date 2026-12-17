# Apex Backend — Làng nghề Việt Nam Digital Cultural Archive API

> *Làng nghề Việt Nam – Kết nối quá khứ, lan tỏa giá trị truyền thống*
> **Giá trị cốt lõi:** Lưu giữ – Lan tỏa – Kết nối (100% phi thương mại, tuân thủ đạo đức số hóa di sản & quyền ghi công nghệ nhân).

## 1. Kiến trúc hệ thống (Solution Architecture)

```mermaid
flowchart LR
    Mobile["Apex Mobile App<br/>(Expo / React Native)"] -->|REST JSON + JWT| API["Apex Backend API<br/>(Express + TypeScript + Zod)"]
    Admin["Apex Web Admin CMS<br/>(Next.js App Router)"] -->|REST JSON + Admin JWT| API
    API -->|Prisma ORM| DB[("PostgreSQL<br/>(Docker / Supabase / Neon)")]
    API -.->|Media URLs| Media["Cloudinary / YouTube<br/>(WebP & Subtitled Video)"]
```

## 2. Tech Stack

- **Runtime & Language:** Node.js + TypeScript (`strict: true`)
- **HTTP Framework:** Express + Helmet + CORS + Morgan
- **Database & ORM:** PostgreSQL + Prisma ORM (`prisma/schema.prisma`)
- **Validation & Security:** Zod + JWT (`jsonwebtoken`) + `bcryptjs` + RBAC (`explorer`, `contributor`, `admin`)
- **Testing:** Vitest + Supertest

## 3. Ràng buộc đạo đức số hóa bắt buộc (`craft-heritage-guardrails`)

- **Phi thương mại:** Tuyệt đối không chứa giỏ hàng, thanh toán, bảng giá hay mã giảm giá.
- **Chặn xuất bản thiếu đồng thuận (`publishGuard`):**
  - API Admin trả về `422 ETHICAL_GUARDRAIL_BLOCKED` nếu cố xuất bản hồ sơ nghệ nhân (`status = 'PUBLISHED'`) hoặc duyệt bài đóng góp (`APPROVED` / `PUBLISHED`) khi `consent_verified !== true`, thiếu `attribution_name` hoặc thiếu `village_id`.
  - API công khai (`/api/v1/artisans`, `/api/v1/villages`) **chỉ** trả về bản ghi `status = 'PUBLISHED'` và `consent_verified = true`.
- **Trải nghiệm mở cho người trẻ:** Toàn bộ endpoint khám phá bản đồ, thư viện, từ điển, thẻ học và làm quiz đều **không bắt buộc đăng nhập**.

## 4. RESTful API Contract (`/api/v1`)

| Method | Path | Auth / Role | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Kiểm tra trạng thái dịch vụ |
| `POST` | `/api/v1/auth/register` | Public | Đăng ký tài khoản (`explorer` / `contributor`) |
| `POST` | `/api/v1/auth/login` | Public | Đăng nhập, trả về JWT + `UserProfile` |
| `GET` | `/api/v1/auth/me` | Authenticated | Lấy thông tin người dùng & huy hiệu |
| `GET` | `/api/v1/villages` | Public | Danh sách làng nghề `PUBLISHED` (lọc `region`, `category`, `featured`, `search` không dấu) |
| `GET` | `/api/v1/villages/:slug` | Public | Chi tiết làng nghề kèm `craft_steps`, `artisans`, `glossary_terms` |
| `GET` | `/api/v1/villages/:slug/narration` | Public | Luồng âm thanh thuyết minh AI tiếng Việt (`audio/mpeg`, có cache theo `slug`) |
| `GET` | `/api/v1/artisans` | Public | Danh sách nghệ nhân (`PUBLISHED` & `consent_verified = true`) |
| `GET` | `/api/v1/artisans/:id` | Public | Chi tiết hồ sơ nghệ nhân đã xuất bản |
| `GET` | `/api/v1/glossary` | Public | Từ điển thuật ngữ nghề (lọc `village_id`, `category`, `search`) |
| `GET` | `/api/v1/library` | Public | Thư viện số di sản (lọc `village_id`, `type`, `topic`, `search`) |
| `GET` | `/api/v1/learning/packs` | Public | Danh sách bộ thẻ học tập tương tác |
| `GET` | `/api/v1/learning/packs/:villageSlug` | Public | Bộ thẻ học tập theo làng nghề |
| `GET` | `/api/v1/learning/badges` | Public | Danh sách Huy hiệu Di sản |
| `GET` | `/api/v1/quizzes` | Public | Danh sách câu hỏi trắc nghiệm (`?village_id=...`) |
| `POST` | `/api/v1/quizzes/:villageId/submit` | Optional Auth | Chấm điểm Quiz (`>= 80%` mở khóa Huy hiệu & cộng điểm nếu đã đăng nhập) |
| `GET` | `/api/v1/support/faqs` | Public | Danh sách câu hỏi thường gặp (FAQ) |
| `GET` | `/api/v1/explorer/saved` | Authenticated | Danh sách làng nghề & tư liệu đã lưu |
| `POST` | `/api/v1/explorer/saved/villages/:villageId` | Authenticated | Lưu / bỏ lưu làng nghề yêu thích |
| `POST` | `/api/v1/explorer/saved/media/:mediaId` | Authenticated | Lưu / bỏ lưu tư liệu thư viện |
| `GET` | `/api/v1/explorer/history` | Authenticated | Lịch sử khám phá làng nghề |
| `POST` | `/api/v1/explorer/history/villages/:villageId` | Authenticated | Ghi nhận đã ghé thăm làng nghề |
| `GET` | `/api/v1/explorer/achievements` | Authenticated | Tiến độ & danh sách Huy hiệu Di sản |
| `POST` | `/api/v1/explorer/learning-packs/:packId/complete` | Authenticated | Đánh dấu hoàn thành bộ thẻ học (+20 điểm) |
| `POST` | `/api/v1/explorer/feedback` | Authenticated | Gửi phản hồi chỉnh sửa tư liệu / báo lỗi |
| `GET` | `/api/v1/contributor/contributions` | Authenticated | Danh sách tư liệu đã đóng góp |
| `POST` | `/api/v1/contributor/contributions` | Authenticated | Gửi tư liệu đóng góp cộng đồng (mặc định `PENDING`) |
| `POST` | `/api/v1/upload/signature` | `contributor` / `admin` | Cấp chữ ký Cloudinary Signed Upload (ảnh `jpg`/`png`/`webp`, video `mp4`) |
| `POST` | `/api/v1/contributor/upload/signature` | `contributor` / `admin` | Alias cấp chữ ký Cloudinary Signed Upload trong gateway Contributor |
| `POST` | `/api/v1/admin/upload/signature` | `admin` | Alias cấp chữ ký Cloudinary Signed Upload trong gateway Admin |
| `GET` | `/api/v1/admin/feedback` | `admin` | Hộp thư phản hồi từ cộng đồng |
| `GET` | `/api/v1/admin/dashboard` | `admin` | Thống kê tổng quan CMS |
| `GET/POST/PATCH/DELETE` | `/api/v1/admin/villages` | `admin` | Quản trị làng nghề |
| `GET/POST/PATCH` | `/api/v1/admin/artisans` | `admin` | Quản trị hồ sơ nghệ nhân (Assisted CMS) |
| `POST` | `/api/v1/admin/artisans/:id/publish` | `admin` | Xuất bản nghệ nhân (kiểm tra `consent_verified`) |
| `GET` | `/api/v1/admin/contributions` | `admin` | Hàng đợi kiểm duyệt đóng góp |
| `PATCH` | `/api/v1/admin/contributions/:id/consent` | `admin` | Cập nhật xác nhận đồng thuận tư liệu |
| `PATCH` | `/api/v1/admin/contributions/:id/moderate` | `admin` | Duyệt / Yêu cầu chỉnh sửa / Xuất bản đóng góp |
| `POST/DELETE` | `/api/v1/admin/glossary` | `admin` | Quản trị từ điển thuật ngữ |
| `POST/DELETE` | `/api/v1/admin/quizzes` | `admin` | Quản trị ngân hàng câu hỏi Quiz |

## 5. Hướng dẫn chạy nhanh (Local Development)

```bash
# 1. Tạo file môi trường
cp .env.example .env

# 2. Khởi chạy PostgreSQL bằng Docker (tùy chọn)
docker compose up -d

# 3. Cài đặt dependencies & sinh Prisma Client
npm install
npm run prisma:generate

# 4. Đẩy schema và seed dữ liệu mẫu 4 làng nghề thí điểm
npm run prisma:push
npm run prisma:seed

# 5. Chạy server development (cổng 4000)
npm run dev
```

### Kiểm tra Build & Test

```bash
npm run typecheck
npm run build
npm test
```

### Tài khoản mẫu (sau khi chạy `npm run prisma:seed`)

- **Admin CMS:** `admin@apex-heritage.vn` / `Admin@123456`
- **Explorer:** `minh.anh@apex-heritage.vn` / `Explorer@123`
