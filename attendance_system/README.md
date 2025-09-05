# Hướng Dẫn Cài Đặt và Triển Khai Hệ Thống Chấm Công

Đây là hướng dẫn chi tiết để cài đặt và triển khai hệ thống chấm công trên server của bạn.

## 🚀 Cấu Trúc Dự Án

```
attendance_system/
├── src/
│   ├── models/           # Định nghĩa các model cơ sở dữ liệu
│   ├── routes/           # Định nghĩa các API endpoints
│   ├── static/           # Chứa bản build của frontend (React)
│   ├── database/         # Chứa file database SQLite (app.db)
│   ├── main.py           # File chính của Flask backend
│   ├── init_data.py      # Script khởi tạo dữ liệu mẫu
│   └── ...
├── venv/                 # Virtual environment cho Python
├── requirements.txt      # Danh sách các thư viện Python cần thiết
├── .env.example          # File cấu hình môi trường mẫu
└── README.md             # File hướng dẫn này
```

## 📋 Yêu Cầu Hệ Thống

-   **Hệ điều hành:** Linux (Ubuntu, CentOS, ...)
-   **Python:** Phiên bản 3.8 trở lên
-   **Node.js & npm/pnpm:** Để build frontend (chỉ cần nếu bạn muốn chỉnh sửa frontend)
-   **Git:** Để clone repository (nếu có)

## 📦 Cài Đặt Backend

1.  **Giải nén dự án:**
    Giải nén file `attendance_system.zip` vào thư mục mong muốn trên server của bạn.

2.  **Di chuyển vào thư mục dự án:**
    ```bash
    cd /path/to/your/attendance_system
    ```

3.  **Tạo Virtual Environment (khuyến nghị):**
    ```bash
    python3 -m venv venv
    ```

4.  **Kích hoạt Virtual Environment:**
    ```bash
    source venv/bin/activate
    ```

5.  **Cài đặt các thư viện Python cần thiết:**
    ```bash
    pip install -r requirements.txt
    ```

6.  **Cấu hình môi trường:**
    Tạo một file `.env` trong thư mục gốc của dự án (`attendance_system/`) dựa trên file `.env.example`:
    ```bash
    cp .env.example .env
    ```
    Mở file `.env` và cấu hình các biến môi trường. Quan trọng nhất là:
    ```
    SECRET_KEY=your_flask_secret_key_here
    JWT_SECRET_KEY=your_jwt_secret_key_here
    COMPANY_LAT=10.762622  # Vĩ độ của công ty bạn
    COMPANY_LNG=106.660172 # Kinh độ của công ty bạn
    ALLOWED_RADIUS=100     # Bán kính cho phép chấm công (mét)
    ```
    *Lưu ý: Thay đổi `your_flask_secret_key_here` và `your_jwt_secret_key_here` bằng các chuỗi ngẫu nhiên mạnh để đảm bảo bảo mật.*

7.  **Khởi tạo Database và dữ liệu mẫu:**
    ```bash
    python src/init_data.py
    ```
    *Lệnh này sẽ tạo file `app.db` trong `src/database/` và thêm dữ liệu mẫu (nhân viên, HR, ...).*

8.  **Chạy Flask Backend:**
    ```bash
    flask run --host=0.0.0.0 --port=5000
    ```
    *Backend sẽ chạy trên cổng 5000. Bạn có thể thay đổi cổng nếu muốn.*

## 🌐 Triển Khai Frontend (Nếu bạn muốn chỉnh sửa hoặc build lại)

Frontend đã được build sẵn và nằm trong thư mục `src/static/` của backend. Bạn không cần phải build lại nếu chỉ muốn chạy hệ thống.

Nếu bạn muốn chỉnh sửa hoặc build lại frontend:

1.  **Di chuyển vào thư mục frontend:**
    ```bash
    cd /path/to/your/attendance_system/attendance-frontend
    ```

2.  **Cài đặt Node.js dependencies:**
    ```bash
    pnpm install # hoặc npm install / yarn install
    ```

3.  **Cấu hình API Base URL:**
    Mở file `attendance-frontend/src/lib/api.js` và cập nhật `API_BASE_URL` trỏ đến địa chỉ backend của bạn (ví dụ: `http://your-server-ip:5000/api` hoặc `https://your-domain.com/api`).

4.  **Build Frontend cho Production:**
    ```bash
    pnpm run build # hoặc npm run build / yarn build
    ```
    *Bản build sẽ được tạo trong thư mục `dist/`.*

5.  **Copy bản build vào thư mục static của backend:**
    ```bash
    cp -r dist/* ../src/static/
    ```

## 🚀 Chạy Hệ Thống

Sau khi backend đã chạy, bạn có thể truy cập hệ thống qua trình duyệt:

-   **URL:** `http://your-server-ip:5000` (hoặc cổng bạn đã cấu hình)

## 🔑 Tài Khoản Demo

-   **Nhân viên:** `NV001` / `123456`
-   **HR:** `admin` / `admin123`

## 💡 Hướng Dẫn Sử Dụng QR Code Chung

1.  **Đăng nhập tài khoản HR.**
2.  Vào mục **"Quản lý QR Code Công ty"**.
3.  Nhấn nút **"Tạo QR Code"** và sau đó **"Tải về"**.
4.  In mã QR này ra và dán tại các vị trí chấm công trong công ty.
5.  **Nhân viên** sẽ đăng nhập vào hệ thống, sau đó vào mục **"Chấm công QR"** và quét mã QR chung này.

## ❓ Khắc Phục Sự Cố

-   **Lỗi kết nối API:** Đảm bảo backend đang chạy và `API_BASE_URL` trong frontend đã được cấu hình đúng.
-   **Lỗi `PIL` hoặc `_imaging`:** Đảm bảo thư viện `Pillow` đã được cài đặt đúng trong virtual environment của bạn. Thử `pip install --force-reinstall Pillow`.
-   **Lỗi `jq`:** `jq` là một công cụ xử lý JSON trên command line, không bắt buộc để chạy ứng dụng. Nếu bạn gặp lỗi này khi chạy các lệnh `curl` mẫu, bạn có thể bỏ qua hoặc cài đặt `sudo apt-get install jq`.
-   **Không thấy yêu cầu xin nghỉ ở HR:** Đảm bảo yêu cầu được tạo với trạng thái `pending` và API `get_leave_requests` của HR đang lọc đúng.

Nếu bạn gặp bất kỳ vấn đề nào khác, vui lòng liên hệ để được hỗ trợ.

---

