# ITFTMS 2026 — Hệ Thống Quản Lý Hội Thao

Hệ thống quản lý, điều hành và cổng thông tin trực tiếp cho Hội thao Khoa Công nghệ Thông tin (**ITFTMS 2026**), hỗ trợ đa môn thi đấu (Bóng đá, Cầu lông, Bóng chuyền) và tối ưu triển khai trên Shared Hosting / DirectAdmin (Next.js Static Export + PHP + MySQL/MariaDB).

---

## Tính năng chính

- **Cổng thông tin công khai (`PublicHome`, `TournamentPortal`)**: Theo dõi lịch thi đấu, kết quả, bảng xếp hạng, nhánh đấu và thông tin giải đấu theo thời gian thực.
- **Quản lý giải đấu đa môn (`CreateTournamentModal`)**: Hỗ trợ Bóng đá (`FOOTBALL`), Cầu lông (`BADMINTON`), Bóng chuyền (`VOLLEYBALL`) với các thể thức vòng tròn (`SINGLE_LEAGUE`), chia bảng + loại trực tiếp, hoặc loại trực tiếp.
- **Quản lý đội & vận động viên (`TeamsView`)**: Đăng ký, duyệt đội, quản lý danh sách cầu thủ/VĐV.
- **Bốc thăm chia bảng (`DrawStudio`)**: Giao diện bốc thăm trực quan và phân bảng tự động.
- **Xếp lịch thi đấu (`ScheduleView`, `scheduleEngine`)**: Tự động tạo lịch thi đấu theo sân, thời lượng trận và thời gian nghỉ.
- **Điều hành trận đấu trực tiếp (`LiveMatchCenter`)**: Cập nhật tỷ số (bao gồm tỷ số từng set cho Cầu lông / Bóng chuyền), ghi nhận bàn thắng, thẻ phạt và sự kiện trận đấu.
- **Bảng xếp hạng & Nhánh đấu (`StandingsView`, `BracketTree`, `rankingEngine`, `knockoutEngine`)**: Tự động tính điểm, hiệu số, đối đầu và cập nhật sơ đồ vòng loại trực tiếp.
- **Kỷ luật, Khiếu nại, Tài chính & Giải thưởng**:
  - Theo dõi thẻ vàng/thẻ đỏ và án treo giò (`DisciplineView`, `disciplineEngine`).
  - Tiếp nhận và xử lý khiếu nại (`ComplaintsView`).
  - Quản lý lệ phí đăng ký, tiền cọc và tiền phạt (`FinanceView`).
  - Vinh danh và trao giải (`AwardsView`).
- **Phân quyền & Đồng bộ dữ liệu**:
  - 5 vai trò người dùng: `SUPER_ADMIN`, `ORGANIZER`, `TEAM_MANAGER`, `REFEREE`, `STUDENT`.
  - Nhật ký kiểm tra hệ thống (`AuditLogsView`) và đồng bộ dữ liệu với MySQL (`dbSync`, `CloudSyncBadge`).

---

## Công nghệ sử dụng

- **Frontend**: Next.js 14 (`output: 'export'`), React 18, TypeScript 5, Tailwind CSS 3, Lucide React, `canvas-confetti`
- **Backend API**: PHP (REST API cho Shared Hosting)
- **Database**: MySQL 5.7+ / MariaDB 10.x (`utf8mb4`)

---

## Cấu trúc thư mục

```text
web_hoithao/
├── frontend-src/          # Mã nguồn Next.js (TypeScript + Tailwind CSS)
│   ├── public/            # Tài nguyên tĩnh (hình ảnh)
│   └── src/
│       ├── app/           # App Router (layout, page, globals.css)
│       ├── components/    # Các module giao diện chức năng
│       ├── services/      # Engine xử lý nghiệp vụ & đồng bộ API
│       ├── types/         # Định nghĩa kiểu TypeScript
│       └── utils/         # Tiện ích (crypto, theme, sound, storage...)
├── public_html/           # Thư mục triển khai lên Hosting (Static Export + PHP API)
│   ├── api/               # Backend PHP (auth, bootstrap, config, health, tournaments)
│   ├── images/            # Hình ảnh public
│   └── _next/             # Static assets sau khi build Next.js
└── sql/
    └── database.sql       # Script khởi tạo cơ sở dữ liệu MySQL/MariaDB
```

---

## Triển khai tự động qua FTP (DirectAdmin)

Dự án đã tích hợp sẵn luồng build và đẩy code lên DirectAdmin Hosting:

1. **Cấu hình tài khoản FTP trên DirectAdmin:**
   - Chọn thư mục gốc là **Domain** (một cấp trên `public_html`) để đồng bộ vào đường dẫn `/public_html/`.
   - Luôn sử dụng mật khẩu mạnh ngẫu nhiên ≥ 16 ký tự (tuyệt đối không dùng mật khẩu ngắn/dễ đoán).

2. **GitHub Actions Deploy ([deploy-ftp.yml](.github/workflows/deploy-ftp.yml)):**
   - Hỗ trợ chạy thủ công qua `workflow_dispatch` để build `frontend-src/`, kiểm tra cú pháp PHP (`php -l`), đồng bộ sang `public_html/` và upload qua FTP (nếu hosting cho phép kết nối FTP từ GitHub Actions).
   - **File `public_html/api/config.php` được loại trừ (`exclude`) tự động** để không bao giờ ghi đè thông tin kết nối MySQL thật trên hosting.
   - Khi cần dùng, thêm các Secrets trong **Repo → Settings → Secrets and variables → Actions**:
     - `FTP_SERVER`: `ftp.yourdomain.com` *(địa chỉ máy chủ FTP từ nhà cung cấp hosting)*
     - `FTP_USERNAME`: `ftp_user@yourdomain.com` *(tên tài khoản FTP trên DirectAdmin)*
     - `FTP_PASSWORD`: *(mật khẩu FTP mạnh bạn đã đặt trên DirectAdmin)*
     - `FTP_PROTOCOL`: `ftps` *(hoặc đổi thành `ftp` nếu gói hosting không bật FTP over TLS)*

3. **Build & Deploy thủ công từ máy cục bộ (dự phòng):**
   ```bash
   # Chỉ build & đồng bộ frontend-src/out -> public_html (giữ nguyên api/ và .htaccess)
   bash scripts/sync-build.sh

   # Hoặc deploy qua lftp bằng cấu hình cục bộ
   cp .env.deploy.example .env.deploy.local
   # (Điền FTP_PASS thật vào .env.deploy.local, sau đó chạy:)
   bash scripts/deploy-ftp.sh
   ```


