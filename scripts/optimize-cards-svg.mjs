import fs from 'node:fs';
import path from 'node:path';

const dir = 'public/assets/cards';
const files = fs.readdirSync(dir).filter(f => /^[cdhs][JQK]\.svg$/.test(f)).sort();

let totalBefore = 0;
let totalAfter = 0;

for (const file of files) {
  const full = path.join(dir, file);
  const raw = fs.readFileSync(full, 'utf8');
  totalBefore += Buffer.byteLength(raw, 'utf8');

  let out = raw
    // Xóa XML declaration & DOCTYPE không cần thiết cho trình duyệt
    .replace(/<\?xml[\s\S]*?\?>\s*/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>\s*/g, '')
    // Xóa cả namespace và toàn bộ thuộc tính serif:* để XML luôn hợp lệ 100%
    .replace(/\s+xmlns:serif="[^"]*"/g, '')
    .replace(/\s+serif:[a-zA-Z0-9_-]+="[^"]*"/g, '')
    .replace(/\s+xml:space="preserve"/g, '')
    // Trong thuộc tính d="..." (viewBox 1500x2100), làm tròn số thập phân về số nguyên
    .replace(/\bd="([^"]+)"/g, (_, d) => {
      const compact = d
        .replace(/-?\d+\.\d+/g, m => String(Math.round(Number(m))))
        .replace(/\s+/g, ' ')
        .trim();
      return `d="${compact}"`;
    })
    // Rút gọn khoảng trắng giữa các thẻ
    .replace(/>\s+</g, '><')
    .trim();

  fs.writeFileSync(full, out, 'utf8');
  const after = Buffer.byteLength(out, 'utf8');
  totalAfter += after;
  console.log(`${file}: ${Buffer.byteLength(raw, 'utf8')} -> ${after} bytes (-${Math.round((1 - after / Buffer.byteLength(raw, 'utf8')) * 100)}%)`);
}

console.log(`TOTAL: ${totalBefore} -> ${totalAfter} bytes (-${Math.round((1 - totalAfter / totalBefore) * 100)}%)`);
