/**
 * Smart Anti-Cheat & Anti-Hardcode Validator untuk tantangan koding (JS, Python, PHP).
 *
 * Prinsip QA:
 * 1. Zero False Positive: hanya mewajibkan konstruksi (loop, switch, if, function) ketika
 *    `solution_code` referensi memang menggunakannya (atau eksplisit di topik + solusi).
 * 2. Anti-Bypass Komentar & String: pengecekan keyword sintaks selalu mengabaikan
 *    komentar dan isi literal string agar `// for` atau `"for"` tidak bisa mengakali validator.
 * 3. Mengizinkan solusi alternatif yang sah (misal arrow function vs function declaration,
 *    ternary vs if-else, atau while/forEach/map pada soal perulangan umum).
 */

import { stripCommentsByLanguage, parsePracticeData } from '../runners/testInputHelper.js';

const PROCEDURAL_LANGUAGES = new Set(['javascript', 'js', 'python', 'php']);

/**
 * Ganti semua string literal (`"..."`, `'...'`, `` `...` ``) menjadi `""` agar keyword
 * di dalam teks string tidak dianggap sebagai sintaks kode yang sah.
 */
export function stripStringLiterals(codeWithoutComments = '') {
  return String(codeWithoutComments).replace(
    /("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)/g,
    '""'
  );
}

export function sanitizeForSyntaxCheck(source = '', language = 'javascript') {
  const noComments = stripCommentsByLanguage(source, language);
  return stripStringLiterals(noComments);
}

function hasAnyLoop(sanitizedCode, lang) {
  if (/\b(?:for|while|do|foreach)\b/.test(sanitizedCode)) return true;
  if (lang === 'javascript' || lang === 'js') {
    if (/\.(?:forEach|map|reduce|reduceRight|filter|flatMap|every|some)\s*\(/.test(sanitizedCode)) {
      return true;
    }
  }
  if (lang === 'php') {
    if (/\b(?:array_map|array_filter|array_reduce|array_walk)\s*\(/.test(sanitizedCode)) {
      return true;
    }
  }
  return false;
}

function hasForLoop(sanitizedCode, lang) {
  if (/\b(?:for|foreach)\b/.test(sanitizedCode)) return true;
  if ((lang === 'javascript' || lang === 'js') && /\.(?:forEach|map|reduce)\s*\(/.test(sanitizedCode)) {
    return true;
  }
  return false;
}

function hasWhileLoop(sanitizedCode) {
  return /\bwhile\b/.test(sanitizedCode);
}

function hasConditional(sanitizedCode) {
  if (/\b(?:if|elif|elseif|switch|match)\b/.test(sanitizedCode)) return true;
  // Ternary operator `cond ? a : b`
  if (/\?[^:?]*:/.test(sanitizedCode)) return true;
  return false;
}

function hasSwitch(sanitizedCode) {
  return /\b(?:switch|match)\b/.test(sanitizedCode);
}

function hasFunctionDef(sanitizedCode, lang) {
  if (lang === 'python') {
    return /\b(?:def|lambda)\b/.test(sanitizedCode);
  }
  if (lang === 'php') {
    return /\b(?:function|fn)\b/.test(sanitizedCode);
  }
  return /\bfunction\b/.test(sanitizedCode) || /=>/.test(sanitizedCode);
}

function countPrintStatements(codeWithoutComments, lang) {
  const sanitized = stripStringLiterals(codeWithoutComments);
  let pattern;
  if (lang === 'python') {
    pattern = /\bprint\s*\(/g;
  } else if (lang === 'php') {
    pattern = /\b(?:echo|print|print_r|var_dump)\b/g;
  } else {
    pattern = /\bconsole\.(?:log|info|warn|error)\s*\(/g;
  }
  const matches = sanitized.match(pattern);
  return matches ? matches.length : 0;
}

function extractExpectedLines(testCases) {
  if (!Array.isArray(testCases) || testCases.length === 0) return [];
  const firstExpected = String(testCases[0]?.expected_output ?? '').trim();
  if (!firstExpected) return [];
  return firstExpected
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * Deteksi apakah user mencoba menyisipkan langsung seluruh output multi-baris
 * ke dalam 1 string literal (misal `console.log("10\n9\n8\n...")`) tanpa logika loop.
 */
function hasPackedLiteralOutput(codeWithoutComments, expectedLines) {
  if (expectedLines.length < 4) return false;
  const normalizedCode = codeWithoutComments.replace(/\\n/g, '\n').toLowerCase();
  let matchedLines = 0;
  for (const line of expectedLines) {
    if (line.length > 0 && normalizedCode.includes(line.toLowerCase())) {
      matchedLines++;
    }
  }
  return matchedLines >= Math.max(4, Math.ceil(expectedLines.length * 0.8));
}

/**
 * Jalankan pengecekan anti-cheat & anti-hardcode pada kode user.
 *
 * @param {string} codeWithoutComments - Kode user yang komentarnya sudah dibersihkan
 * @param {object|null} lesson - Objek lesson aktif
 * @param {Array} testCases - Daftar test case
 * @param {string} language - Bahasa pemrograman ('javascript', 'python', 'php', ...)
 * @returns {{ passed: boolean, reason?: string }}
 */
export function runAntiCheatChecks(codeWithoutComments, lesson, testCases = [], language = 'javascript') {
  const lang = String(language || 'javascript').toLowerCase();
  if (!PROCEDURAL_LANGUAGES.has(lang)) {
    return { passed: true };
  }

  const practiceData = parsePracticeData(lesson);
  const solutionCode = typeof practiceData?.solution_code === 'string' ? practiceData.solution_code.trim() : '';
  const initialCode = typeof practiceData?.initial_code === 'string' ? practiceData.initial_code.trim() : '';
  const userSanitized = sanitizeForSyntaxCheck(codeWithoutComments, lang);
  const solutionSanitized = solutionCode ? sanitizeForSyntaxCheck(solutionCode, lang) : '';

  const topicText = `${lesson?.title || ''} ${lesson?.slug || ''} ${practiceData?.title || ''} ${practiceData?.instruction || ''}`.toLowerCase();
  const expectedLines = extractExpectedLines(testCases);

  // 1. Cek Konstruksi Perulangan (Loop) — mencegah hardcode console.log / print berulang
  const solutionUsesLoop = solutionSanitized !== '' && hasAnyLoop(solutionSanitized, lang);
  const solutionUsesFor = solutionSanitized !== '' && hasForLoop(solutionSanitized, lang);
  const solutionUsesWhile = solutionSanitized !== '' && hasWhileLoop(solutionSanitized);

  const isForLoopTopic = /\bfor[\s_-]*loop\b|\bperulangan\s+for\b/.test(topicText) && !/\bwhile\b/.test(topicText);
  const isWhileLoopTopic = /\bwhile[\s_-]*loop\b|\bdo[\s_-]*while\b|\bperulangan\s+while\b/.test(topicText) && !/\bfor[\s_-]*loop\b/.test(topicText);
  const isGeneralLoopTopic = /\b(?:loop|looping|perulangan|iterasi)\b/.test(topicText);

  if (isForLoopTopic && solutionUsesFor && !hasForLoop(userSanitized, lang)) {
    return {
      passed: false,
      reason: 'Validasi Gagal: Materi ini melatih perulangan `for`. Gunakan `for` loop, bukan mencetak output secara manual.',
    };
  }

  if (isWhileLoopTopic && solutionUsesWhile && !hasWhileLoop(userSanitized)) {
    return {
      passed: false,
      reason: 'Validasi Gagal: Materi ini melatih perulangan `while`. Gunakan `while` loop, bukan mencetak output secara manual.',
    };
  }

  if (solutionUsesLoop && !hasAnyLoop(userSanitized, lang)) {
    const userPrintCount = countPrintStatements(codeWithoutComments, lang);
    const solutionPrintCount = countPrintStatements(stripCommentsByLanguage(solutionCode, lang), lang);

    // Blokir jika:
    // (a) Topik eksplisit tentang perulangan, ATAU
    // (b) Output >= 4 baris dan user mencetak manual berulang (>= 4 print atau packed string)
    if (
      isGeneralLoopTopic ||
      (expectedLines.length >= 4 && (userPrintCount >= 4 || userPrintCount > solutionPrintCount + 1 || hasPackedLiteralOutput(codeWithoutComments, expectedLines)))
    ) {
      return {
        passed: false,
        reason: 'Validasi Gagal: Terdeteksi jawaban hardcode tanpa perulangan. Gunakan loop (`for` / `while`) agar solusi dinamis.',
      };
    }
  }

  // 2. Cek Konstruksi Switch Case (hanya jika topik & solusi eksplisit pakai switch)
  const isSwitchTopic = /\bswitch\b/.test(topicText);
  if (isSwitchTopic && solutionSanitized && hasSwitch(solutionSanitized) && !hasSwitch(userSanitized)) {
    return {
      passed: false,
      reason: 'Validasi Gagal: Materi ini melatih struktur `switch`. Gunakan `switch` dalam kode Anda.',
    };
  }

  // 3. Cek Konstruksi Percabangan (if / else) jika topik & solusi eksplisit percabangan
  const isConditionalTopic = /\b(?:if[\s_-]*else|percabangan|kondisi\s+if|elif|else\s+if)\b/.test(topicText);
  if (isConditionalTopic && solutionSanitized && hasConditional(solutionSanitized) && !hasConditional(userSanitized)) {
    return {
      passed: false,
      reason: 'Validasi Gagal: Materi ini melatih percabangan (`if` / `else`). Gunakan logika kondisi, bukan mencetak hasil langsung.',
    };
  }

  // 4. Cek Konstruksi Fungsi jika topik & solusi eksplisit mendefinisikan fungsi
  // (abaikan jika initial_code sudah menyediakan kerangka fungsi dan user hanya mengisi body-nya — tetap akan lolos karena fungsi ada)
  const isFunctionTopic = /\b(?:fungsi|function|arrow[\s_-]*function|rekursi|rekursif|def\s+fungsi)\b/.test(topicText) && !/\b(?:for|while)[\s_-]*loop\b/.test(topicText);
  if (
    isFunctionTopic &&
    solutionSanitized &&
    hasFunctionDef(solutionSanitized, lang) &&
    !hasFunctionDef(userSanitized, lang) &&
    !initialCode.includes('___')
  ) {
    return {
      passed: false,
      reason: 'Validasi Gagal: Materi ini melatih pembuatan fungsi. Definisikan dan panggil fungsi dalam kode Anda.',
    };
  }

  return { passed: true };
}
