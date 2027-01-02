import fs from 'node:fs';
import path from 'node:path';

const DATA_ROOT = path.resolve(process.cwd(), 'src/data');
const SUBJECT_DIRS = ['cnxhkh', 'pldc'];
const ALLOWED_DIFF = new Set(['Dễ', 'Trung bình', 'Khó', 'Vận dụng cao']);

let hasError = false;
const seenIds = new Map();

for (const dir of SUBJECT_DIRS) {
  const fullDir = path.join(DATA_ROOT, dir);
  if (!fs.existsSync(fullDir)) {
    console.error(`❌ Thiếu thư mục dữ liệu: src/data/${dir}`);
    hasError = true;
    continue;
  }

  const files = fs.readdirSync(fullDir).filter((f) => f.endsWith('.json')).sort();
  let subjectTotal = 0;

  for (const file of files) {
    const filePath = path.join(fullDir, file);
    const rel = `src/data/${dir}/${file}`;
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (err) {
      console.error(`❌ Lỗi cú pháp JSON tại ${rel}: ${err.message}`);
      hasError = true;
      continue;
    }

    if (file === 'meta.json') {
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        console.error(`❌ ${rel}: phải là object JSON hợp lệ.`);
        hasError = true;
      }
      continue;
    }

    if (file === 'ly_thuyet.json' || file === 'bai_giang.json') {
      if (!Array.isArray(parsed)) {
        console.error(`❌ ${rel}: phải là mảng JSON.`);
        hasError = true;
      } else if (file === 'bai_giang.json') {
        console.log(`  📘 ${rel}: ${parsed.length} chương bài giảng`);
      }
      continue;
    }

    if (!Array.isArray(parsed)) {
      console.error(`❌ ${rel}: file đề phải là mảng JSON [...].`);
      hasError = true;
      continue;
    }

    parsed.forEach((q, idx) => {
      const label = `${rel} (câu #${idx + 1})`;
      if (!q || typeof q !== 'object' || Array.isArray(q)) {
        console.error(`❌ ${label}: phải là object JSON.`);
        hasError = true;
        return;
      }
      if (typeof q.id !== 'string' || !q.id.trim()) {
        console.error(`❌ ${label}: thiếu trường "id" (chuỗi không rỗng).`);
        hasError = true;
        return;
      }
      if (seenIds.has(q.id)) {
        console.error(`❌ ${label}: trùng id "${q.id}" (đã có ở ${seenIds.get(q.id)}).`);
        hasError = true;
      } else {
        seenIds.set(q.id, rel);
      }
      if (typeof q.chapter !== 'number' || !Number.isInteger(q.chapter) || q.chapter < 1) {
        console.error(`❌ ${label} [${q.id}]: "chapter" phải là số nguyên >= 1.`);
        hasError = true;
      }
      if (typeof q.question !== 'string' || !q.question.trim()) {
        console.error(`❌ ${label} [${q.id}]: thiếu nội dung "question".`);
        hasError = true;
      }
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.some((o) => typeof o !== 'string' || !o.trim())) {
        console.error(`❌ ${label} [${q.id}]: "options" phải có tối thiểu 2 đáp án chuỗi không rỗng.`);
        hasError = true;
      }
      if (
        typeof q.answerIndex !== 'number' ||
        !Number.isInteger(q.answerIndex) ||
        q.answerIndex < 0 ||
        (Array.isArray(q.options) && q.answerIndex >= q.options.length)
      ) {
        console.error(`❌ ${label} [${q.id}]: "answerIndex" không hợp lệ (${q.answerIndex}).`);
        hasError = true;
      }
      if (q.difficulty !== undefined && !ALLOWED_DIFF.has(q.difficulty)) {
        console.warn(`⚠️  ${label} [${q.id}]: "difficulty" lạ ("${q.difficulty}"), nên dùng Dễ / Trung bình / Khó / Vận dụng cao.`);
      }
      subjectTotal += 1;
    });

    console.log(`  ✓ ${rel}: ${parsed.length} câu`);
  }

  console.log(`→ Tổng ${dir}: ${subjectTotal} câu\n`);
}

if (hasError) {
  console.error('Phát hiện lỗi trong dữ liệu đề thi. Vui lòng sửa theo hướng dẫn trong HUONG_DAN.md.');
  process.exit(1);
}
console.log(`✅ Toàn bộ dữ liệu hợp lệ (${seenIds.size} id duy nhất, không trùng lặp).`);
