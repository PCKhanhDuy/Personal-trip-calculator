# Chia tiền chuyến đi

Web nội bộ để tính và chia đều chi phí cho cả nhóm sau một chuyến đi chơi.
Nhập thành viên → nhập từng khoản chi và chọn ai cùng chịu → app tự tính ai nợ ai bao nhiêu,
kèm gợi ý chuyển khoản với **số lượt chuyển ít nhất**.

React 19 · Vite 7 · Tailwind v4 · Express 5 · Supabase (Postgres) · Lucide · Motion

Dữ liệu **luôn nằm trên Supabase** — chạy ở máy nhà hay trên Vercel đều đọc ghi cùng một
database, nên điện thoại và laptop thấy chung một bảng theo thời gian thực.

---

## 1. Chuẩn bị database (làm một lần)

1. Vào [supabase.com](https://supabase.com) → **New project**:

   | Ô | Điền |
   |---|---|
   | Project name | `trip-calculator` |
   | Database password | bấm *Generate a password* rồi lưu lại |
   | Region | **Southeast Asia (Singapore)** |
   | Enable Data API | ✅ **bắt buộc bật** (app gọi qua PostgREST) |

2. Đợi project khởi tạo xong → mở **SQL Editor** → **New query** → dán toàn bộ nội dung
   file [`schema.sql`](schema.sql) → **Run**. Chạy xong phải thấy 4 bảng:
   `expense_members`, `expenses`, `people`, `trips`.

3. Vào **Project Settings → API**, copy 2 giá trị:
   - **Project URL** → `SUPABASE_URL`
   - Key **`service_role`** (mục *Project API keys*, bấm *Reveal*) → `SUPABASE_SERVICE_ROLE_KEY`

   ⚠️ Phải là key **`service_role`**, không phải `anon` / `publishable`. Key này chỉ nằm ở
   server, không bao giờ gửi xuống trình duyệt.

## 2. Chạy ở máy nhà

```bash
cp .env.example .env      # Windows: copy .env.example .env
# mở .env, dán SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY vào

npm install               # chỉ cần 1 lần
npm run dev               # web http://localhost:5173 · API http://localhost:3001
```

Kiểm tra nhanh: mở `http://localhost:5173/api/health`, phải thấy
`{"ok":true,"storage":"supabase · xxxx.supabase.co"}`.

Điện thoại cùng Wi‑Fi vào bằng địa chỉ `Network` mà Vite in ra khi khởi động.
Chạy như app thật trên một cổng duy nhất: `npm run build && npm start` → http://localhost:3001

## 3. Cách dùng

1. **Thành viên** — thêm tên từng người trong đoàn.
2. **Chi tiêu** — nhập tên mục chi, tổng tiền, chọn **ai ứng tiền**, rồi tick những người
   cùng chịu. Tiền chia đều cho đúng những người được tick.
3. **Tổng kết** — mỗi người chịu bao nhiêu / đã ứng bao nhiêu / còn nợ hay được nhận lại,
   kèm bảng **ai chuyển cho ai**.

Vài thứ nhỏ cho tiện:

- Ô số tiền hiểu nhiều kiểu gõ: `1200000`, `1.200.000`, `1200k`, `1,2tr`.
- Chọn mức làm tròn khoản chuyển: chính xác / 1.000đ / 10.000đ.
- **Copy tổng kết** → đoạn text gọn để dán vào Zalo/Messenger. **In / PDF** để lưu bản giấy.
- Nhiều chuyến song song — bấm tên chuyến ở góc phải trên để đổi hoặc tạo chuyến mới.
- Máy nào sửa thì máy khác thấy sau tối đa 5 giây (app tự đồng bộ nền).

---

## 4. Đưa lên GitHub

Repo đã `git init` sẵn và có commit. Chỉ cần tạo repo trên GitHub rồi đẩy lên:

```bash
gh repo create trip-calculator --private --source=. --remote=origin --push
```

Không có GitHub CLI thì tạo repo rỗng trên github.com (đừng tick *Add README*), rồi:

```bash
git remote add origin https://github.com/<tên-github>/trip-calculator.git
git branch -M main
git push -u origin main
```

> `.env` nằm trong `.gitignore` — key không bị đẩy lên GitHub.

## 5. Deploy lên Vercel

1. [vercel.com/new](https://vercel.com/new) → **Import Git Repository** → chọn repo vừa đẩy lên.
2. Framework để nguyên **Vite** (Vercel tự nhận), không cần sửa Build Command / Output Directory.
3. Mở **Environment Variables**, thêm đúng 2 biến (tick cả Production / Preview / Development):

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | `https://xxxx.supabase.co` |
   | `SUPABASE_SERVICE_ROLE_KEY` | key `service_role` |

4. **Deploy**. Xong là có link `https://<tên-app>.vercel.app`.

Từ đó mỗi lần `git push` là Vercel tự build lại. Function chạy ở region `sin1` (Singapore)
cho gần database — chỉnh trong [`vercel.json`](vercel.json) nếu Supabase của bạn đặt nơi khác.

**Kiểm tra sau khi deploy:** mở `https://<tên-app>.vercel.app/api/health`, phải thấy
`{"ok":true,"storage":"supabase · …"}`.

- Báo *"Chưa cấu hình Supabase"* → thiếu biến môi trường, hoặc thêm xong **chưa redeploy**
  (Vercel chỉ nạp biến mới khi build lại: Deployments → ⋯ → Redeploy).
- Báo *"Chưa tạo bảng trong Supabase"* → chưa chạy `schema.sql`.

---

## 6. Cấu trúc

```
schema.sql               lược đồ database (dán vào Supabase SQL Editor)
api/[...path].js         điểm vào cho Vercel — đẩy mọi /api/* vào Express
server/
  app.js                 REST API + kiểm tra dữ liệu đầu vào
  store.js               mọi truy vấn Supabase qua PostgREST
  index.js               chạy ở máy nhà (cổng 3001, phục vụ luôn dist/)
src/
  App.jsx                bố cục, điều phối màn hình
  lib/calc.js            chia tiền, tính công nợ, gợi ý chuyển khoản
  lib/money.js           đọc & định dạng tiền VND
  lib/api.js             gọi REST API
  hooks/useTrip.js       nạp dữ liệu, đồng bộ nền, mọi thao tác thêm/sửa/xoá
  components/            TripSwitcher · PeoplePanel · ExpenseForm · ExpenseList · Summary · ui · Confirm
```

Quan hệ dữ liệu:

```
trips ─┬─< people
       └─< expenses ─< expense_members >─ people
```

Khoá ngoại + `on delete cascade` để Postgres tự lo tính nhất quán: xoá một người là họ biến
khỏi mọi khoản chi, xoá một chuyến là dọn sạch mọi thứ thuộc chuyến đó.

## 7. Giới hạn đã biết

- **Không có đăng nhập.** Ai vào được link là sửa được — đúng tinh thần "web nội bộ".
  Deploy công khai thì nên bật Vercel Authentication (Settings → Deployment Protection).
- Mỗi khoản chi chia **đều**. Chưa hỗ trợ chia theo tỉ lệ hay số phần.
- Đồng bộ bằng cách hỏi lại máy chủ mỗi 5 giây, chưa dùng realtime socket.
