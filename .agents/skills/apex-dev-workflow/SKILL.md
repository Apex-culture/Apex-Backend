---
name: apex-dev-workflow
description: Kỹ năng Developer Full-stack (DEV-0 đến DEV-6) cho dự án Làng nghề Việt Nam (Apex). Kích hoạt khi phân tích yêu cầu, lập Implementation Plan, thiết kế kiến trúc 3-repo, Database PostgreSQL/Prisma/Neon, REST API (NestJS 11), Frontend Monorepo (Expo 58 Mobile + Next.js 15 Web Admin + @apex/shared), debug có hệ thống, security audit, kiểm thử hoặc deploy.
---

# Developer Full-Stack Workflow – Apex (20-REQ MVP)

## Tech Stack tham chiếu & Quy tắc xác minh thực tế
Tech Stack dưới đây là cấu hình tham chiếu; **trước khi sửa code phải kiểm tra phiên bản và cấu hình thực tế** từ `Apex-Backend/package.json`, `prisma/schema.prisma`, `Apex-Frontend/package.json`, `apps/mobile/package.json` và `apps/web-admin/package.json`. Không tự ý nâng/hạ cấp framework/dependency hay dùng cú pháp không tương thích; nếu có xung đột, ưu tiên cấu hình thực tế của repository.

```text
Enosta/
├── Apex-document/    # PRD (AV-3, AV-4, 20-REQ), User Stories, UI Mockups, Demos, Spec-Kit
├── Apex-Frontend/    # npm workspaces Monorepo
│   ├── packages/shared   (@apex/shared: Design Tokens Imperial Jade & Gold, Domain Types, Utils)
│   ├── apps/mobile       (@apex/mobile: Expo 58 + React 19 + RN 0.88 + Expo Router + NativeWind v4 + FE-HTTP + TanStack Query + Zod + SecureStore + Vitest)
│   └── apps/web-admin    (@apex/web-admin: Next.js 15 App Router + React 19 + Tailwind CSS v4, Port 3001)
└── Apex-Backend/     # NestJS 11 Modular Monolith (Port 3000, Global Prefix /api/v1)
    ├── prisma/           (schema.prisma PostgreSQL/Neon + migrations + seed scripts)
    └── src/modules/      (admin, ai-trip-planner, auth, comments, craft-types, craft-villages, interactions, itineraries, posts, reports, search, uploads, users, village-experiences)
```

- **Vai trò hệ thống (20-REQ Scope):** `Guest` (chưa đăng nhập), `MEMBER` (có thể có `isVerifiedArtisan` / `artisanTickStatus`), `ADMIN`.
- **Phi thương mại 100% (`craft-heritage-guardrails`):** Tuyệt đối cấm giỏ hàng, nút mua hàng, đặt phòng/đặt tour thanh toán; mọi chi phí tại làng nghề/khách sạn/quán ăn chỉ là thông tin **tham khảo** (`estimatedCost` / `priceRange`).

---

## Quy tắc Git an toàn (Áp dụng xuyên suốt)
- Kiểm tra `git status` và branch hiện tại trước khi chỉnh sửa; chỉ sửa file thuộc phạm vi task.
- Không ghi đè thay đổi chưa commit của người dùng; không tự ý xóa/reset file; không tự ý `commit`, `push`, `merge`, `rebase` hay đổi branch khi chưa được người dùng yêu cầu.
- Khi gặp conflict, phân tích kỹ và xử lý an toàn, không làm mất thay đổi của người dùng (tham chiếu `apex-git-workflow` khi cần tạo nhánh/commit/PR).

---

## DEV-0: Requirement Analysis & Implementation Planning (Bắt buộc trước khi code)

### 1. Quy trình 8 bước bắt buộc
1. **Requirement Analysis:** Đọc kỹ yêu cầu, xác định mục tiêu, phạm vi, phân loại (tính năng mới / sửa lỗi / tối ưu), màn hình/API liên quan và điểm chưa rõ.
2. **Business Validation:** Nếu nghiệp vụ chưa rõ, chưa chốt luồng đi (flow) hoặc còn nhiều hướng xử lý, **chuyển sang `apex-ba-workflow`** để giải thích đơn giản và hỏi người dùng xác nhận. Không tự đoán rồi code khi chưa chốt.
3. **Repository Investigation:** Khảo sát code thực tế trước khi lập kế hoạch: module sở hữu, `Controller`/`Service`/`Repository`/`DTO`, `schema.prisma` & migration, API contract & bên gọi, Frontend (`app/`/`components/`/`hooks/`/`services/`), test hiện có, implementation tương tự (tránh viết trùng) và thay đổi chưa commit.
4. **Impact Analysis:** Đánh giá tác động trực tiếp & dây chuyền lên `Apex-Backend`, DB/Neon, API contract (`@apex/shared`), `apps/mobile`, `apps/web-admin`, quyền/RBAC và `.env`/config.
5. **Implementation Planning:** Lập kế hoạch theo 2 cấp độ dưới đây.
6. **Implementation:** Triển khai đúng thứ tự dependency (Schema/Migration -> Backend DTO/Repo/Service/Controller -> `@apex/shared` -> Mobile/Web Services & UI).
7. **Testing & Regression:** Chạy test mới, edge cases, verification gate và kiểm tra trực tiếp màn hình UI (khi có thay đổi giao diện).
8. **Final Verification & Reporting:** Đối chiếu Acceptance Criteria & Verification Gate trước khi báo cáo.

### 2. Phân loại rủi ro & Hai cấp độ Implementation Plan
- **Phân loại rủi ro** *(đánh giá theo tác động thực tế, không chỉ theo số file; không tự hạ mức rủi ro để bỏ qua kiểm soát)*:
  - **LOW RISK:** Sửa UI nhỏ, lỗi hiển thị, CSS/StyleSheet, validation đơn giản không ảnh hưởng logic nghiệp vụ trọng yếu.
  - **MEDIUM RISK:** Thêm/sửa 1 API, đổi logic trong 1 module, thêm/sửa CRUD, đổi UI có tích hợp API/Query hoặc bản đồ Leaflet.
  - **HIGH RISK:** Thay đổi Auth/JWT/RBAC, DB schema/Neon migration có nguy cơ ảnh hưởng dữ liệu, `publishGuard` / `consent_verified`, AI Trip Planner & thuật toán chi phí/lộ trình, Cloudinary/upload, hoặc đổi API contract có nguy cơ breaking change. *(Task nhỏ liên quan bảo mật hoặc dữ liệu quan trọng vẫn là `HIGH RISK`, bắt buộc có Impact Analysis, Implementation Plan, Test Plan đầy đủ và trình người dùng xác nhận trước khi code.)*
- **Task nhỏ** *(LOW/MEDIUM RISK rõ ràng)* — Kế hoạch ngắn 5 mục: `1. Hiện trạng` → `2. Nguyên nhân` → `3. File/thành phần bị ảnh hưởng` → `4. Cách sửa` → `5. Test cần thực hiện`.
- **Task lớn hoặc HIGH RISK** — Bắt buộc lập kế hoạch theo bảng **18 hạng mục**, chia **Phase** và **Task** (mỗi task ghi rõ: *Mục tiêu, Thành phần, Công việc, Dependency, Kết quả mong đợi, Điều kiện hoàn thành, Test*) và **trình người dùng xác nhận trước khi code**:
  `Objective` | `Scope` | `Business Flow` | `Current State` | `Root Cause` | `Architecture Impact` | `Database Changes` | `Backend Changes` | `API Changes` | `Frontend Changes` | `Permission & Security` | `Guardrails (Non-Commercial)` | `Test Plan` | `Execution Steps` | `Dependencies` | `Risks` | `Deployment & Rollback Plan` *(service cần restart, `db:generate`, migration, health check, rollback/recovery)* | `Acceptance Criteria`.

### 3. Quy tắc thực hiện Plan & Kiểm soát Scope (Change Management)
- Không đoán tên file/class/cột DB; kiểm tra thực tế trước khi sửa hoặc tạo mới; cập nhật plan nếu phát sinh thay đổi lớn.
- **Kiểm soát phạm vi:** Không tự ý refactor module không liên quan, không sửa hàng loạt file ngoài phạm vi cho một lỗi nhỏ. Phân biệt bug phải sửa ngay với bug ghi nhận báo cáo sau; không đánh đổi ổn định của chức năng cũ để lấy chức năng mới.

---

## DEV-1: Solution Architecture, API Contract & Database Migration
1. **API Contract chuẩn (`Apex-Backend`):**
   - Success (`TransformResponseInterceptor`): `{ success: true, statusCode, message, data, timestamp, path }`
   - Error (`AllExceptionsFilter`): `{ success: false, statusCode, error, message, timestamp, path }`
   - Tìm toàn bộ nơi đang gọi trước khi sửa API để tránh breaking change; đồng bộ DTO sang `@apex/shared` và `apps/mobile/src/services/api/`.
2. **Database & Migration an toàn (10 quy tắc):**
   - Bảng chuẩn dùng `@id @default(uuid()) @db.Uuid`, `createdAt`, `updatedAt`, `@@index` cho cột lọc và `@@unique` cho ràng buộc chống trùng lặp.
   - Trước khi chạy migration phải xác minh chính xác DB/môi trường kết nối (Local PostgreSQL vs Neon), trạng thái dữ liệu hiện tại, index/FK/unique và nguy cơ trùng dữ liệu.
   - **Không mặc định chạy migration phá hủy dữ liệu chỉ vì có `DATABASE_URL` trong `.env`.** Không sửa file migration đã push lên `develop` (luôn tạo migration mới với `IF NOT EXISTS` khi cần); tuyệt đối không chạy `prisma migrate reset` trên DB có dữ liệu thật; `seed` phải idempotent (`upsert` / kiểm tra tồn tại); không lộ connection string/secret.
3. **Phân quyền chuẩn:** Chỉ dùng `UserRole.MEMBER` và `UserRole.ADMIN` (nghệ nhân xác thực kiểm tra qua `isVerifiedArtisan` / `artisanTickStatus`, không dùng `UserRole.ARTISAN` vốn đã gỡ khỏi `schema.prisma`).

---

## DEV-2 & DEV-5: Backend Authorization, Implementation & Frontend Integration
- **Backend (`controller/` → `dto/` → `service/` → `repository/`):**
  - **Ẩn nút trên Frontend không phải bảo mật.** Mọi API phải tự kiểm tra `JwtAuthGuard` (`@Public()` / `@OptionalAuth()`), `RolesGuard` (`@Roles(...)`), `isActive` (`403 Forbidden`), quyền sở hữu (`authorId === userId`), chống tự thao tác và `publishGuard` (`consent_verified` -> `422`).
  - Không tin tưởng `role`, `userId`, `isVerifiedArtisan` do Client tự gửi; lấy từ JWT payload / DB.
  - Dùng `prisma.$transaction(...)` (và `FOR UPDATE` khi cần) cho thao tác tranh chấp; bắt lỗi `P2002` -> `ConflictException` (`409`). Không để lại code rỗng hoặc `// TODO`.
- **Frontend (`Apex-Frontend`):**
  - Mọi API đi qua `services/api/*.service.ts` -> `httpClient` (`requestData`/`requestEnvelope`) + TanStack Query (`hooks/queries/`).
  - Xử lý đủ 4 trạng thái UI (`Loading`, `Success`, `Empty`, `Error`) và hỗ trợ cả **Guest** lẫn **Authenticated User**.
  - **Quy tắc UI Mobile thực chiến (tránh lỗi lặp lại trên iOS/Android):**
    - Luôn import `SafeAreaView` từ `'react-native-safe-area-context'` (không dùng từ `'react-native'` vì Android bỏ qua, gây dính tai thỏ/camera).
    - Nút bấm có nền màu trên NativeWind v4/iOS: bọc `<View style={...}>` **bên trong** `<Pressable>` thay vì truyền function-`style` chứa `backgroundColor` trực tiếp lên `Pressable`.
    - Ô nhập liệu trong `ScrollView` / bình luận: dùng `keyboardShouldPersistTaps="always"`, tránh `scrollToEnd()` làm nhảy bàn phím khi composer ở trên, và tách nút Gửi (`flexShrink: 0`) ra ngoài `TextInput` `multiline` có `minWidth: 0`.

---

## DEV-3: Systematic Debugging (4 Bước Bắt Buộc)
1. **Reproduce:** Xác nhận bước tái hiện lỗi (log/screenshot thực tế, request/response hoặc test fail).
2. **Isolate:** Truy vết rõ ranh giới lỗi: Mobile UI / TanStack Query / `httpClient` → NestJS Guard / Pipe / Controller / Service / Repository → Prisma / Neon DB / Cloudinary / Gemini API.
3. **Root Cause & Minimal Fix:** Đọc kỹ stack trace/log, sửa đúng nguyên nhân gốc, không nới lỏng bảo mật.
   - *Các lỗi hay gặp ở Apex:* `EPERM` khi `prisma generate` do server Backend đang chạy khóa DLL; lệch schema Neon do sửa `schema.prisma` quên tạo migration; CORS chặn cổng dev `localhost:*`; `SafeAreaView` từ `'react-native'`; race condition giữa `SET_LOCK` và `SET_STATE` trong Leaflet.
4. **Regression Test:** Bổ sung test case (Jest/Vitest) và kiểm tra lại trực tiếp trên màn hình bị lỗi.

---

# DEBUG-RECOVERY: Evidence-Based Debugging & Failed Fix Recovery

### Rule 1: Không sửa lỗi theo phỏng đoán
- Phải tái hiện lỗi trước khi sửa.
- Phải xác định component, function hoặc luồng xử lý gây ra lỗi.
- Phải có bằng chứng trước khi đưa ra kết luận.
- Không chỉnh sửa nhiều thành phần cùng lúc nếu chưa xác định được mối liên hệ.
- Không sử dụng giải pháp chung chung chỉ vì thường được áp dụng cho loại lỗi tương tự.

### Rule 2: Quy trình xử lý khi sửa nhiều lần vẫn thất bại
Khi một lỗi đã được sửa nhưng vẫn tái diễn hoặc không có thay đổi thực tế:
1. Dừng việc tiếp tục chỉnh sửa theo hướng cũ.
2. Rà soát tất cả thay đổi trước đó (`git diff`, lịch sử).
3. Xác định những giả thuyết đã thất bại.
4. Kiểm tra xem có sửa đúng implementation đang được sử dụng không (và đúng môi trường/bundle/DB đang chạy không).
5. Thu thập thêm bằng chứng bằng công cụ phù hợp (DB query read-only, log, network, screenshot).
6. Xây dựng lại giả thuyết nguyên nhân.
7. Đề xuất phương án sửa mới dựa trên bằng chứng.
8. Kiểm tra tác động trước khi triển khai.

Không được lặp lại nguyên một giải pháp đã thất bại nếu chưa có lý do mới chứng minh giải pháp đó cần được thử lại.

### Rule 3: Mỗi lần sửa phải có giả thuyết và tiêu chí xác minh
Trước khi chỉnh sửa, ghi rõ:

| Hạng mục | Nội dung |
| :--- | :--- |
| `Symptom` | Hiện tượng lỗi |
| `Hypothesis` | Giả thuyết nguyên nhân |
| `Evidence` | Bằng chứng |
| `Root Cause` | Nguyên nhân đã xác minh |
| `Proposed Fix` | Phương án sửa |
| `Expected Result` | Kết quả mong đợi |
| `Verification` | Cách xác minh |

Sau khi sửa, đối chiếu kết quả thực tế với giả thuyết. Nếu kết quả không đúng như dự kiến, quay lại bước điều tra thay vì tiếp tục vá thêm code.

### Rule 4: Không nhầm lẫn giữa code thay đổi và lỗi được khắc phục
- Code đã sửa không đồng nghĩa lỗi đã hết.
- Build thành công không đồng nghĩa chức năng hoạt động đúng.
- Test pass không đồng nghĩa giao diện trên thiết bị thực tế không còn lỗi.
- Phải kiểm tra đúng môi trường, đúng phiên bản ứng dụng và đúng luồng người dùng.

### Rule 5: Kiểm soát phạm vi chỉnh sửa
- Chỉ sửa những thành phần có liên quan đến nguyên nhân đã xác định.
- Không refactor không cần thiết.
- Không thay đổi nhiều thư viện hoặc cấu hình chỉ để thử nghiệm.
- Không tạo workaround che giấu triệu chứng trong khi nguyên nhân vẫn tồn tại.
- Nếu thay đổi thử nghiệm không hiệu quả, phải đánh giá việc hoàn nguyên thay đổi đó.
- Không ghi đè thay đổi có sẵn của người dùng.

### Rule 6: Escalation sau nhiều lần thất bại
- Sau lần sửa đầu tiên không đạt Acceptance Criteria, bắt buộc đánh giá lại giả thuyết.
- Nếu tiếp tục thất bại, phải thực hiện một vòng điều tra lại hoàn chỉnh, không tiếp tục chuỗi chỉnh sửa nhỏ thiếu căn cứ.
- Khi thiếu thiết bị, log, môi trường hoặc dữ liệu để xác minh, phải ghi rõ `BLOCKED`.
- Không báo hoàn thành khi chưa có bằng chứng.

### Rule 7: Kiểm tra regression
Sau khi sửa phải xác minh:
- Lỗi ban đầu đã hết.
- Không phát sinh lỗi mới.
- Không phá vỡ chức năng đang hoạt động.
- Các thao tác liên quan vẫn hoạt động bình thường.

---

## DEV-4: Code Review & Security Audit
Kiểm tra mọi thay đổi trên 5 nhóm:
1. **Logic & Concurrency:** Null/rỗng, trạng thái hợp lệ, chống tự báo cáo/tự duyệt, chống trùng lặp (`409`), `$transaction` & rollback sạch.
2. **Authentication & Authorization:** JWT Access/Refresh Token rotation, hết hạn token, thiếu quyền (`403`), IDOR.
3. **Secrets, Privacy & Logging (Nghị định 13/2023/NĐ-CP):** Public API (`posts`, `comments`, `craft-villages`) tuyệt đối không trả `email`, `phoneNumber`, `passwordHash`, `businessLicenseUrl`; không lộ secret qua `EXPO_PUBLIC_*`; không log token, mật khẩu, `DATABASE_URL`, `CLOUDINARY_URL`, `GEMINI_API_KEY`.
4. **Heritage Guardrails (`craft-heritage-guardrails`):** 100% phi thương mại, kiểm tra `consent_verified` & `attribution_name`.
5. **Hiệu năng & Clean Code:** Tránh N+1 query (`include`/`select` hợp lý), phân trang chuẩn, tái sử dụng UI components trong `apps/mobile/src/components/ui/`.

---

## DEV-6: Testing Strategy, Verification Gate & Final Report
- **Testing Strategy:** Phủ đủ Unit, Integration, API, Mobile UI/Bundle và Regression; bắt buộc có negative test & edge cases (null/rỗng, ID không tồn tại, thiếu quyền, trùng lặp `409`, lỗi mạng/API).
- **Lệnh kiểm chứng (Windows PowerShell):**
  - **`Apex-Backend`:**
    ```powershell
    npm --prefix Apex-Backend run typecheck; npm --prefix Apex-Backend run build; npm --prefix Apex-Backend test; npm --prefix Apex-Backend run lint
    ```
  - **`Apex-Frontend`:**
    ```powershell
    npm --prefix Apex-Frontend run typecheck; Set-Location Apex-Frontend/apps/mobile; npx vitest run
    npx --prefix Apex-Frontend/apps/mobile expo export --platform web --output-dir "$env:TEMP\apex-expo-verify"
    ```
- **Quy tắc chống lỗi sót sau merge & kiểm chứng UI:**
  - **KHÔNG** báo hoàn thành nếu `npm run typecheck` còn bất kỳ lỗi nào ở bất kỳ file nào (vì Metro bundler sẽ crash toàn bộ app).
  - **KHÔNG** chỉ chạy `vitest` (chỉ test logic Node.js) rồi kết luận giao diện ổn — khi sửa UI/luồng tương tác, bắt buộc kiểm chứng biên dịch bundle (`expo export`) hoặc mở màn hình thực tế trên trình duyệt/thiết bị để xác nhận.
- **Trạng thái bắt buộc:** `PASS` (đã chạy & đạt) | `FAIL` (đã chạy & lỗi) | `NOT TESTED` (chưa chạy) | `BLOCKED` (thiếu điều kiện). Không báo `PASS` khi chưa chạy sau lần sửa cuối cùng.
- **Restart & Migration có chọn lọc:**
  - Chỉ restart `Apex-Backend` khi sửa code NestJS hoặc `schema.prisma` (tắt Backend trước khi chạy `npm run db:generate` trên Windows để tránh lỗi `EPERM` khóa DLL). Không restart Backend khi chỉ sửa Frontend.

### Cấu trúc báo cáo cuối cùng (A–H) *(áp dụng cho task vừa/lớn hoặc khi người dùng yêu cầu báo cáo đầy đủ)*
- **A. Requirement Summary:** Yêu cầu ban đầu, mục tiêu.
- **B. Implementation Plan vs Actual:** Phase đã/chưa xong, thay đổi phát sinh.
- **C. Files Changed:** Bảng `File | Thao tác | Nội dung thay đổi`.
- **D. Database Changes:** Migration, bảng/cột ảnh hưởng trên Neon/Local, trạng thái chạy, seed.
- **E. API Changes:** Endpoint mới/sửa, thay đổi request/response, ảnh hưởng BE/FE.
- **F. Testing Results:** Bảng `Unit | Integration | Frontend | Build | UI/Browser | Regression` kèm trạng thái `PASS/FAIL/NOT TESTED/BLOCKED`.
- **G. Acceptance Criteria:** Đối chiếu từng tiêu chí với kết quả thực tế.
- **H. Remaining Issues:** Lỗi còn tồn tại, phần chưa test, rủi ro, việc cần người dùng quyết định (ví dụ: restart Backend / reload Metro).
