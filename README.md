# Chia tiền chuyến đi

Web nội bộ để tính và chia đều chi phí cho cả nhóm sau một chuyến đi chơi.
Nhập thành viên → nhập từng khoản chi và chọn ai cùng chịu → app tự tính ai nợ ai bao nhiêu,
kèm gợi ý chuyển khoản với **số lượt chuyển ít nhất**.

React 19 · Vite 7 · Tailwind v4 · Express 5 · Lucide (icon) · Motion (animation)

---

## 1. Chạy ở máy nhà

```bash
npm install      # chỉ cần 1 lần
npm run dev      # web http://localhost:5173  ·  API http://localhost:3001
```

Dữ liệu ghi thẳng vào **`server/db.json`** — mở file đó ra xem/sửa/backup được.
Điện thoại cùng Wi‑Fi vào bằng địa chỉ `Network` mà Vite in ra khi khởi động.

Chạy như một app thật (một cổng duy nhất, phục vụ luôn bản build):

```bash
npm run build && npm start     # http://localhost:3001
```

## 2. Cách dùng

1. **Thành viên** — thêm tên từng người trong đoàn.
2. **Chi tiêu** — nhập tên mục chi, tổng tiền, chọn **ai ứng tiền**, rồi tick những người
   cùng chịu. Tiền chia đều cho đúng những người được tick.
3. **Tổng kết** — mỗi người chịu bao nhiêu / đã ứng bao nhiêu / còn nợ hay được nhận lại,
   kèm bảng **ai chuyển cho ai**.

Vài thứ nhỏ cho tiện:

- Ô số tiền hiểu nhiều kiểu gõ: `1200000`, `1.200.000`, `1200k`, `1,2tr`.
- Chọn mức làm tròn khoản chuyển: chính xác / 1.000đ / 10.000đ.
- **Copy tổng kết** → đoạn text gọn để dán vào Zalo/Messenger. **In / PDF** để lưu bản giấy.
- Quản lý nhiều chuyến song song — bấm tên chuyến ở góc phải trên để đổi hoặc tạo chuyến mới.
- Máy nào sửa thì máy khác thấy sau tối đa 5 giây (app tự đồng bộ nền).

---

## 3. Đưa lên GitHub

Repo đã `git init` sẵn và có commit đầu tiên. Chỉ cần tạo repo trên GitHub rồi đẩy lên:

**Cách nhanh (có sẵn GitHub CLI):**

```bash
gh repo create trip-calculator --private --source=. --remote=origin --push
```

**Cách thủ công:** tạo repo rỗng trên github.com (đừng tick "Add README"), rồi:

```bash
git remote add origin https://github.com/<tên-github>/trip-calculator.git
git branch -M main
git push -u origin main
```

> `server/db.json` và `.env` đã nằm trong `.gitignore` — dữ liệu thật và key không bị đẩy lên.

---

## 4. Deploy lên Vercel

> **Điều quan trọng nhất:** trên Vercel code chạy dạng *serverless*, **ổ đĩa chỉ đọc**.
> `server/db.json` sẽ **không** lưu được. Bắt buộc phải gắn Supabase (hoặc Upstash) —
> app tự nhận ra và chuyển sang dùng nó, không phải sửa dòng code nào.

### 4.1. Tạo database Supabase (2 phút)

1. Vào [supabase.com](https://supabase.com) → **New project** (free tier là đủ).
2. Mở **SQL Editor** → dán và chạy đoạn này:

   ```sql
   create table if not exists public.trips (
     id          uuid primary key,
     name        text        not null default '',
     data        jsonb       not null default '{}'::jsonb,
     created_at  timestamptz not null default now(),
     updated_at  timestamptz not null default now()
   );

   -- Chỉ server (service_role) được đọc/ghi, trình duyệt không đụng thẳng vào bảng
   alter table public.trips enable row level security;
   ```

3. Vào **Project Settings → API**, copy 2 thứ:
   - `Project URL` → dùng cho `SUPABASE_URL`
   - `service_role` key (mục *Project API keys*) → dùng cho `SUPABASE_SERVICE_ROLE_KEY`

   ⚠️ Lấy key **`service_role`**, không phải `anon`. Key này chỉ nằm ở server, không lộ ra trình duyệt.

### 4.2. Nối Vercel với GitHub

1. Vào [vercel.com/new](https://vercel.com/new) → **Import Git Repository** → chọn repo vừa đẩy lên.
2. Framework để nguyên **Vite** (Vercel tự nhận), không cần sửa Build Command hay Output Directory.
3. Mở **Environment Variables**, thêm 2 biến (tick cả Production / Preview / Development):

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | `https://xxxx.supabase.co` |
   | `SUPABASE_SERVICE_ROLE_KEY` | key `service_role` |

4. Bấm **Deploy**. Xong là có link `https://<tên-app>.vercel.app`.

Từ đó về sau, mỗi lần `git push` là Vercel tự build lại.

### 4.3. Kiểm tra sau khi deploy

Mở `https://<tên-app>.vercel.app/api/health` — phải thấy:

```json
{ "ok": true, "storage": "supabase" }
```

- `"storage": "supabase"` → chuẩn, dữ liệu vào Postgres.
- Báo lỗi *"Chưa cấu hình cơ sở dữ liệu"* → biến môi trường chưa đúng, hoặc thêm xong **chưa
  redeploy** (Vercel chỉ nạp biến mới khi build lại: Deployments → ... → Redeploy).

### 4.4. Muốn dùng Upstash Redis thay Supabase

Trong project trên Vercel: **Storage → Marketplace → Upstash Redis → Create**. Vercel tự thêm
`KV_REST_API_URL` + `KV_REST_API_TOKEN`, app tự nhận. Không cần sửa gì.

Thứ tự ưu tiên: Supabase → Upstash → file `db.json` (chỉ khi chạy ở máy nhà).

---

## 5. Cấu trúc

```
api/[...path].js         điểm vào cho Vercel — đẩy mọi /api/* vào Express
server/
  app.js                 toàn bộ REST API
  index.js               chạy ở máy nhà (cổng 3001, phục vụ luôn dist/)
  store/
    index.js             chọn nơi lưu theo biến môi trường
    supabase.js          Postgres qua PostgREST   (ưu tiên khi deploy)
    redis.js             Upstash Redis qua REST
    file.js              db.json, ghi nguyên tử   (mặc định ở máy nhà)
src/
  App.jsx                bố cục, điều phối màn hình
  lib/calc.js            chia tiền, tính công nợ, gợi ý chuyển khoản
  lib/money.js           đọc & định dạng tiền VND
  lib/api.js             gọi REST API
  hooks/useTrip.js       nạp dữ liệu, đồng bộ nền, mọi thao tác thêm/sửa/xoá
  components/            TripSwitcher · PeoplePanel · ExpenseForm · ExpenseList · Summary · ui · Confirm
```

## 6. Giới hạn đã biết

- **Không có đăng nhập.** Ai vào được link là sửa được — đúng tinh thần "web nội bộ".
  Nếu đưa lên Vercel công khai, nên bật Vercel Authentication (Settings → Deployment Protection).
- Hai người sửa **cùng một chuyến** trong vòng vài giây thì bản lưu sau đè bản trước.
  Sửa khác chuyến, hoặc cách nhau vài giây, thì không sao.
- Mỗi khoản chi chia **đều**. Chưa hỗ trợ chia theo tỉ lệ hay số phần.
