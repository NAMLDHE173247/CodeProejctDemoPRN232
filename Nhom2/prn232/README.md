# PRN232 eBay Clone

## 1. Tổng quan dự án
- Ứng dụng mô phỏng các tính năng cốt lõi của eBay: quản lý danh mục, đăng bán (fixed price & auction), đơn hàng, chính sách vận chuyển/trả hàng, sự kiện khuyến mãi, báo cáo và đánh giá.
- Kiến trúc tách lớp rõ ràng theo hướng Clean Architecture: `Domain` (mô hình nghiệp vụ), `Application` (CQRS, use case), `Infrastructure` (EF Core, tích hợp Redis/Cloudinary/Quartz), `Api` (ASP.NET Core Web API), và `FE` (React SPA).
- Hỗ trợ theo dõi hiệu năng (thư mục `performance` với JMeter) và bộ test .NET trong `PRN232_EbayClone.Tests`.

## 2. Thành phần & thư viện chính
### Backend (.NET 8)
- ASP.NET Core minimal hosting, Serilog logging, Swagger + JWT/Google OAuth.
- Entity Framework Core 9, Dapper, Quartz background jobs, SignalR + Redis, Cloudinary SDK, PuppeteerSharp, SkiaSharp.
- Cấu trúc thư mục:
  - `PRN232_EbayClone.Domain`: entity, value object, enum nghiệp vụ.
  - `PRN232_EbayClone.Application`: command/query, validation, behaviors.
  - `PRN232_EbayClone.Infrastructure`: DbContext, repository, tích hợp dịch vụ ngoài, seed dữ liệu.
  - `PRN232_EbayClone.Api`: endpoint REST, middleware, DI.
  - `PRN232_EbayClone.Tests`: unit/integration tests.

### Frontend (React 18 + CRA)
- Redux Toolkit, React Router 7, Styled Components, i18next, React Toastify, Recharts, Tailwind (daisyUI), HeroIcons.
- `src/axios/index.jsx` cấu hình Axios + refresh token.
- `json-server` (script `npm run dev`) cung cấp dữ liệu giả tại `db.json` (port 8081).

### Hạ tầng bắt buộc
- PostgreSQL (schema tên "public") sử dụng extension `pg_trgm`.
- Redis cho cache, SignalR backplane, Data Protection, rate limiter.
- Cloudinary (upload file), Gmail SMTP, Google OAuth, Seq logging (tùy chọn, có thể tắt khi dev).

## 3. Yêu cầu môi trường & cài đặt thư viện
### 3.1 Phần mềm bắt buộc
- [.NET SDK 8.0](https://dotnet.microsoft.com/download)
- [Node.js 18+ và npm](https://nodejs.org/)
- PostgreSQL 14+ và Redis 7+ (có thể chạy bằng Docker)
- Git, PowerShell (đã có sẵn trên Windows)

### 3.2 Dựng nhanh bằng Docker (tùy chọn)
```powershell
# Tạo network chung
docker network create prn232-net

# PostgreSQL + dữ liệu giữ trong volume
docker run -d --name prn232-postgres --network prn232-net `
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=prn232_ebayclone `
  -p 5432:5432 -v prn232-db:/var/lib/postgresql/data postgres:16

# Redis
docker run -d --name prn232-redis --network prn232-net -p 6379:6379 redis:7-alpine --save 60 1 --loglevel notice
```

## 4. Cơ sở dữ liệu (bao gồm dữ liệu mẫu)
### 4.1 Áp dụng migration & seed
```powershell
cd BE

# Cài dotnet-ef nếu chưa có
dotnet tool install --global dotnet-ef

# Khởi tạo DB và seed (chạy từ thư mục BE)
dotnet ef database update `
  --project PRN232_EbayClone/PRN232_EbayClone.Infrastructure `
  --startup-project PRN232_EbayClone/PRN232_EbayClone.Api
```
- Migration tự động tạo cấu trúc + seed toàn bộ dữ liệu mẫu (thư mục `Persistence/Seeds`).
- Sau khi chạy sẽ có >300 listing đang hoạt động, danh mục chuẩn, chính sách vận chuyển/trả hàng, đơn hàng mẫu, yêu cầu hủy/trả, báo cáo, dịch vụ vận chuyển.

### 4.2 Dữ liệu mẫu nổi bật
- **Tài khoản người bán** (password mặc định `123abc@A` – bcrypt lưu trong seed):
  - `demo.seller1@example.com` (Alice Johnson)
  - `demo.seller2@example.com` (Brian Carter)
  - `demo.seller3@example.com` (Cecilia Gomez)
- **Danh mục**: Điện thoại, Laptop, Máy ảnh, Giày thể thao nam, Đồ gia dụng nhà bếp... (chi tiết trong `CategorySeedData`).
- **Điều kiện sản phẩm**: New, New with Tags, Open Box, Pre-Owned, Used.
- **Order status workflow**: seed đầy đủ `order_status`, `order_status_transitions`.
- **Shipping services**: UPS Next Day Air, USPS Priority Mail, FedEx International, Local Pickup...
- **Policies**: shipping/return policy chuẩn, preference seller, sale events, coupons, research insights.

### 4.3 Tài khoản & token test
| Loại | Email | Mật khẩu | Ghi chú |
|------|-------|----------|---------|
| Seller | demo.seller1@example.com | 123abc@A | 100 listing mẫu, top-rated |
| Seller | demo.seller2@example.com | 123abc@A | 100 listing mẫu |
| Seller | demo.seller3@example.com | 123abc@A | 100 listing mẫu |
| Google OAuth | client id/secret cấu hình tại appsettings | Chạy thử login Google |
| Cloudinary | `dichk2nhi` | Dùng cho upload ảnh | Nên thay bằng tài khoản riêng |

> ⚠️ Không commit thông tin nhạy cảm thật. Khi triển khai thực tế hãy đặt biến môi trường / user-secrets mới.

## 5. Cấu hình ứng dụng
### 5.1 Backend (`appsettings.Development.json` hoặc user secrets)
Thiết lập tối thiểu:
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=prn232_ebayclone;Username=postgres;Password=postgres",
    "Redis": "localhost:6379"
  },
  "Jwt": {
    "SecretKey": "thay-bang-key-32-ky-tu",
    "ExpiryMinutes": 30
  },
  "Email": {
    "SmtpServer": "smtp.gmail.com",
    "SmtpPort": 587,
    "Username": "your-account@gmail.com",
    "Password": "app-password"
  },
  "Cloudinary": {
    "CloudName": "your-cloud",
    "ApiKey": "xxx",
    "ApiSecret": "yyy"
  },
  "Google": {
    "ClientId": "your-client-id",
    "ClientSecret": "your-client-secret"
  }
}
```
#### 5.1.1 Thiết lập nhanh qua appsettings
1. Mở file `BE/PRN232_EbayClone/PRN232_EbayClone.Api/appsettings.Development.json`.
2. Dán cấu hình mẫu ở trên và thay thế placeholder bằng thông tin thực (Postgres, Redis, JWT secret, SMTP, Cloudinary, Google OAuth...).
3. Khi cần cấu hình production, tạo thêm `appsettings.Production.json` và set `ASPNETCORE_ENVIRONMENT=Production` trước khi deploy.
4. Kiểm tra `Program.cs` để biết các section đang được bind (`ConnectionStrings`, `Jwt`, `Email`, `Cloudinary`, `Google`, `Serilog`, `Quartz`).
5. Lưu file rồi chạy `dotnet run --project PRN232_EbayClone.Api`; nếu cấu hình đúng, log Serilog sẽ xác nhận kết nối (không in secret).

Khuyến nghị dùng user secrets:
```powershell
cd BE/PRN232_EbayClone/PRN232_EbayClone.Api

dotnet user-secrets init

dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=prn232_ebayclone;Username=postgres;Password=postgres"
```

### 5.2 Frontend
- API base URL nằm tại `FE/src/axios/index.jsx`:
  - Dev API Kestrel (HTTPS): `https://localhost:7046/api/`
  - Dev Docker: `http://localhost:8080/api/`
- Khi chạy production nên chuyển sang sử dụng env, ví dụ thêm `.env`:
  ```env
  REACT_APP_API_BASE_URL=https://localhost:7046/api
  ```
  và sửa `axios` đọc từ `process.env.REACT_APP_API_BASE_URL`.

### 5.3 Chứng thực HTTPS (tùy chọn)
```powershell
# Tin cậy chứng chỉ dev
dotnet dev-certs https --trust
```

## 6. Chạy dự án
### 6.1 Backend API
```powershell
cd BE/PRN232_EbayClone

dotnet restore

dotnet build

dotnet run --project PRN232_EbayClone.Api
```
- API mặc định chạy tại `https://localhost:7046` (Swagger: `/swagger`).
- Background jobs Quartz tự vận hành sau khi app chạy.

### 6.2 Frontend React
```powershell
cd FE
npm install --legacy-peer-deps

# Chạy đồng thời CRA và json-server mock (port 3000 & 8081)
npm run dev
```
- Nếu đã có backend thực, có thể chạy `npm start` để chỉ khởi động CRA.
- Cần cập nhật `BASE_URL` cho đúng địa chỉ API.

### 6.3 Docker hoá (tùy chọn)
```powershell
# Backend image
cd BE
docker build -t prn232-backend -f PRN232_EbayClone/PRN232_EbayClone.Api/Dockerfile .

docker run -d --name prn232-backend --network prn232-net -p 8080:8080 `
  -e ASPNETCORE_ENVIRONMENT=Production `
  -e ConnectionStrings__DefaultConnection="Host=prn232-postgres;Port=5432;Database=prn232_ebayclone;Username=postgres;Password=postgres" `
  -e ConnectionStrings__Redis="prn232-redis:6379" prn232-backend

# Frontend image
cd FE
docker build -t prn232-frontend -f Dockerfile .

docker run -d --name prn232-frontend -p 3000:80 prn232-frontend
```

### 6.4 Guideline từng bước để chạy toàn bộ dự án (dev)
1. `git clone` repo này và mở bằng VS Code (hoặc IDE yêu thích).
2. Cài đặt đủ prerequisite: .NET 8 SDK, Node 18+, PostgreSQL, Redis, Docker Desktop (nếu dùng container).
3. Khởi tạo hạ tầng:
   - Dùng Docker: chạy lệnh ở mục 3.2 để tạo Postgres/Redis.
   - Hoặc cài native và đảm bảo Postgres (5432) + Redis (6379) đang chạy.
4. Vào `BE/PRN232_EbayClone/PRN232_EbayClone.Api`, bật user-secrets và set connection string + JWT secret + các khóa Cloudinary/Email/Google (xem mục 5.1).
5. Từ thư mục `BE`, chạy `dotnet restore` và `dotnet build` để đảm bảo giải pháp compile.
6. Áp dụng migration và seed dữ liệu demo: `dotnet ef database update --project PRN232_EbayClone/PRN232_EbayClone.Infrastructure --startup-project PRN232_EbayClone/PRN232_EbayClone.Api`.
7. Khởi chạy backend: `dotnet watch run --project PRN232_EbayClone/PRN232_EbayClone.Api` (SSL port 7046). Kiểm tra Swagger tại `https://localhost:7046/swagger`.
8. Mở cửa sổ terminal khác, vào `FE`, chạy `npm install --legacy-peer-deps`, sau đó `npm run dev` (CRA + json-server) hoặc `npm start` nếu chỉ cần CRA.
9. Truy cập `http://localhost:3000`, đăng nhập bằng tài khoản demo (mục 4.3), xác minh các trang listing/order hoạt động và nhận được thông báo realtime.
10. Tùy chọn: chạy `dotnet test` và `npm test` để đảm bảo test pass; kiểm tra log từ Serilog/Seq nếu cần.

## 7. Hướng dẫn kiểm thử & chất lượng
- **.NET tests**: `dotnet test BE/PRN232_EbayClone.sln`
- **React tests**: `npm test`
- **Kiểm thử hiệu năng**: dùng JMeter scripts trong `performance/listings_performance.jmx`, kết quả mẫu tại `performance/results`.
- **Health check**: API map `GET /` trả về trạng thái từ `MapHealthChecks`.

## 8. Ảnh chụp minh hoạ (đề xuất quy trình)
- Trong folder images_tutorial


## 9. Quy tắc phát triển & góp ý
- Tuân thủ coding style C# 12, dùng `dotnet format` trước khi commit.
- Domain-driven: mọi logic nghiệp vụ đặt trong `Domain`/`Application`, controller chỉ điều phối.
- Ưu tiên viết test cho command/query mới; mock kết nối ngoài.
- Tách cấu hình nhạy cảm khỏi source (user-secrets, env vars).

## 10. Tài nguyên tham khảo
- `BE/PRN232_EbayClone/PRN232_EbayClone.Api/Program.cs`: bootstrap pipeline.
- `Infrastructure/Persistence/Seeds`: chi tiết dữ liệu mẫu.
- `FE/src` phân nhóm page, component, context, services.
- `results/backend-get-summary.csv`: mẫu báo cáo benchmark.

Chúc bạn triển khai thành công! Nếu cần thêm tài liệu chi tiết (sequence diagram, ERD), hãy tạo thư mục `docs/` để mở rộng.
## 11. Phụ lục A - Kiến trúc & luồng nghiệp vụ chi tiết
- **Đăng bán**: Seller tạo listing template -> upload Cloudinary -> Application layer validate -> lưu listing + pricing/offer -> Quartz kích hoạt theo lịch -> SignalR notify.
- **Xử lý đơn hàng**: Buyer đặt hàng -> tạo order + status history -> tạo shipping label (PuppeteerSharp) -> Quartz cập nhật trạng thái -> email xác nhận -> seed tranh chấp/feedback để demo.
- **Báo cáo tải về**: Schedule report -> Quartz tạo file CSV trong `storage/` -> Metadata lưu `ReportDownload` -> API trả file.
- **Outbox pattern**: Domain event -> interceptor ghi OutboxMessage -> Quartz `ProcessOutboxMessagesJob` phát sự kiện (email, notification).
- **Realtime notification**: API phát message qua `NotificationHub`, Redis backplane hỗ trợ scale-out, frontend lắng nghe với SignalR.

## 12. Phụ lục B - Checklist dựng môi trường
1. Clone mã nguồn và mở bằng VS Code.
2. Cài .NET 8 SDK, Node 18+, Docker Desktop (tùy chọn).
3. Tạo network/container Postgres + Redis (mục 3.2) hoặc dùng dịch vụ có sẵn.
4. Thiết lập user-secrets cho connection string, JWT secret, email, Cloudinary.
5. `dotnet ef database update` để tạo schema + seed dữ liệu.
6. `dotnet watch run --project PRN232_EbayClone.Api` khởi chạy backend.
7. `npm install` + `npm run dev` (hoặc `npm start`) khởi chạy frontend.
8. Đăng nhập tài khoản demo, kiểm tra listing, order, sale event.
9. Chạy test: `dotnet test`, `npm test`; mở Swagger & health check.
10. Thu thập ảnh minh hoạ, lưu `docs/screenshots` theo bước ở mục 8.

## 13. Phụ lục C - Câu lệnh hữu ích
```powershell
# Tạo migration mới
dotnet ef migrations add TenMigrationMoi `
  --project PRN232_EbayClone/PRN232_EbayClone.Infrastructure `
  --startup-project PRN232_EbayClone/PRN232_EbayClone.Api

# Đổ lại database (dev)
dotnet ef database drop --force `
  --project PRN232_EbayClone/PRN232_EbayClone.Infrastructure `
  --startup-project PRN232_EbayClone/PRN232_EbayClone.Api
dotnet ef database update `
  --project PRN232_EbayClone/PRN232_EbayClone.Infrastructure `
  --startup-project PRN232_EbayClone/PRN232_EbayClone.Api

# Liệt kê migration đã áp dụng
dotnet ef migrations list `
  --project PRN232_EbayClone/PRN232_EbayClone.Infrastructure `
  --startup-project PRN232_EbayClone/PRN232_EbayClone.Api

# Kiểm tra log Serilog trên Seq (nếu bật)
curl http://localhost:5341/api/events

# Đếm dữ liệu listing nhanh bằng psql
psql "Host=localhost;Port=5432;Username=postgres;Password=postgres;Database=prn232_ebayclone" ^
  -c "SELECT COUNT(*) FROM \"listing\";"
```

## 14. Phụ lục D - Xử lý sự cố thường gặp
- **PostgreSQL không kết nối**: kiểm tra connection string, mở cổng 5432, tạo extension `pg_trgm`.
- **Redis timeout**: xác nhận container Redis chạy, chỉnh connection string; dev có thể dùng cache in-memory nếu cần.
- **Cloudinary/SMTP lỗi**: thay secret demo bằng tài khoản riêng hoặc mock service khi dev.
- **Swagger 401**: lấy token từ `/api/identity/login`, bấm Authorize đặt Bearer token.
- **Axios refresh token loop**: kiểm tra base URL, clock hệ thống, endpoint `/identity/refresh-token`.
- **Frontend build fail**: đảm bảo Node >=18, xóa `node_modules` và `npm install` lại.
- **Quartz job không chạy**: xem log Serilog, kiểm tra bảng `qrtz_*`, chắc chắn app không bị recycle.

## 15. Phụ lục E - Ghi chú bảo mật & triển khai production
- Thay toàn bộ secret demo bằng biến môi trường/secret manager, không commit vào git.
- Bật HTTPS, reverse proxy (Nginx/Traefik) và rate limiting phù hợp khi đưa lên internet.
- Ưu tiên sử dụng dịch vụ managed cho PostgreSQL/Redis; backup định kỳ.
- Thiết lập CI/CD: build + test -> build Docker -> deploy (Azure Web App, Kubernetes...).
- Theo dõi log tập trung (Seq, ELK) và giám sát health (Prometheus/Grafana) nếu chạy lâu dài.
- Đánh giá tuân thủ bảo vệ dữ liệu cá nhân trước khi thu thập thông tin người dùng thật.

---

Tài liệu sẽ tiếp tục mở rộng khi hệ thống bổ sung module mới. Nhớ cập nhật README sau mỗi thay đổi lớn để người mới có thể dựng dự án trọn vẹn từ đầu.
