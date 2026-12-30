# Hướng dẫn Cài đặt, Chạy Local, Kiểm thử và Triển khai Cloudflare

Cập nhật: 30/12/2026  
> **Lưu ý quan trọng**: Không tự động triển khai lên production hoặc chạy `database/schema.sql` lên D1 production đang có dữ liệu khi chưa có sự đồng ý của chủ dự án.

---

## 1. Yêu cầu Môi trường
- Node.js `>= 22` (đã xác minh trên Node `v26.14.0`).
- Cloudflare Wrangler CLI (đã cài sẵn trong `devDependencies` / `npx wrangler`).

## 2. Cài đặt & Build

```bash
npm ci
npm run check
```

Lệnh `npm run check` thực hiện:
1. `npm run typecheck`: Kiểm tra TypeScript strict cho toàn bộ `src/game/*.ts`.
2. `npm run build:game-engine`: Đóng gói `src/game/browser.ts` -> `public/assets/game-engine.js`.
3. `npm run build:chess`: Đóng gói `src/chess/client.js` -> `public/chess/client.js`.
4. `node scripts/check-assets.js`: Xác minh toàn bộ 82 tài nguyên tĩnh.

## 3. Chạy Môi trường Local

Chỉ chạy bước khởi tạo D1 một lần duy nhất cho môi trường local mới:

```bash
npx wrangler d1 execute game-db --local --file database/schema.sql
```

Khởi chạy server phát triển cục bộ:

```bash
npx wrangler dev --local --port 8792
```

Truy cập `http://127.0.0.1:8792`.

## 4. Chạy Bộ Kiểm thử

### Unit Tests (không cần server)
```bash
npm test
```

### Integration, E2E & Visual Audit (khi `wrangler dev --local --port 8792` đang chạy)
```bash
node tests/integration/local-api.mjs
LOCAL_HUB=http://127.0.0.1:8792 node tests/integration/duel-api.mjs
node tests/e2e/room-ui.mjs
node tests/e2e/ui.mjs
node tests/visual/visual-audit.mjs
```

## 5. Kiểm tra Đóng gói & Triển khai Cloudflare (Khi được phép)

1. Kiểm tra đóng gói dry-run trước khi deploy:
   ```bash
   npm run check
   npm test
   npx wrangler deploy --dry-run
   ```
2. Đợt nâng cấp này **không yêu cầu migration D1 mới** (schema hiện tại đến `0013_duel_public.sql` đã đầy đủ). Nếu deploy từ bản cũ hơn, chỉ chạy migration tăng dần:
   ```bash
   npx wrangler d1 migrations apply game-db --remote
   ```
3. Triển khai Worker + Static Assets:
   ```bash
   npx wrangler deploy
   ```
4. Xác minh sau phát hành:
   - Kiểm tra `GET https://ame.dinhhieu1st.workers.dev/api/health` trả về `200 {"ok":true}`.
   - Đăng nhập thử, kiểm tra sảnh game, bộ lọc danh mục, Cờ Vua 3D, Sâm Bắc và Tiến Lên Miền Nam.

## 6. Hướng dẫn Rollback

- **Rollback Worker**:
  ```bash
  npx wrangler deployments list
  npx wrangler rollback <VERSION_ID>
  ```
- **Rollback mã nguồn Git**: Tạo commit đảo ngược an toàn (`git revert <commit-sha>`), tuyệt đối không dùng `git reset --hard` trên nhánh đã đẩy lên remote.
- **D1 Database**: Đợt cập nhật này không thay đổi bảng/cột D1 nên không cần rollback schema. Luôn sao lưu D1 trước mọi migration tương lai (`npx wrangler d1 export game-db --remote --output backup.sql`).
