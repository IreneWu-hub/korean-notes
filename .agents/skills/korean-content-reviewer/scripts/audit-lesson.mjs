#!/usr/bin/env node
/**
 * Automated quality & consistency auditor for a Korean Notes lesson set:
 *   - static/lessons/lesson-{NUM}.html
 *   - docs/lessons/lesson-{NUM}.md
 *   - docs/homework/lesson-{NUM}.md
 *   - docs/practice/lesson-{NUM}.md
 *
 * Usage:
 *   node .agents/skills/korean-content-reviewer/scripts/audit-lesson.mjs 018
 *   node .agents/skills/korean-content-reviewer/scripts/audit-lesson.mjs 18
 */

import fs from 'node:fs';
import path from 'node:path';

const rawArg = process.argv[2];
if (!rawArg) {
  console.error('Usage: node audit-lesson.mjs <lesson-number> (e.g. 18 or 018)');
  process.exit(1);
}

const numeric = parseInt(rawArg.replace(/^lesson-?/i, ''), 10);
if (Number.isNaN(numeric) || numeric <= 0) {
  console.error(`Invalid lesson number: ${rawArg}`);
  process.exit(1);
}

const num3 = String(numeric).padStart(3, '0');
const root = process.cwd();

const files = {
  html: path.join(root, 'static', 'lessons', `lesson-${num3}.html`),
  lessonMd: path.join(root, 'docs', 'lessons', `lesson-${num3}.md`),
  homeworkMd: path.join(root, 'docs', 'homework', `lesson-${num3}.md`),
  practiceMd: path.join(root, 'docs', 'practice', `lesson-${num3}.md`),
};

const findings = {
  errors: [],
  warnings: [],
  passes: [],
};

function addError(scope, msg) {
  findings.errors.push(`[${scope}] ${msg}`);
}
function addWarn(scope, msg) {
  findings.warnings.push(`[${scope}] ${msg}`);
}
function addPass(scope, msg) {
  findings.passes.push(`[${scope}] ${msg}`);
}

function readIfExists(filePath, scope) {
  if (!fs.existsSync(filePath)) {
    addWarn(scope, `檔案不存在：${path.relative(root, filePath)}`);
    return null;
  }
  return fs.readFileSync(filePath, 'utf8');
}

function checkAudioText(scope, lineNum, text, nearbyContext = '') {
  if (/[[\]]/.test(text)) {
    addError(scope, `L${lineNum}: 語音內容包含發音標註括號 [] -> "${text}"`);
  }
  if (/\//.test(text)) {
    addWarn(scope, `L${lineNum}: 語音包含斜線 "/"，建議拆分為獨立發音鈕 -> "${text}"`);
  } else if (/,/.test(text)) {
    const withoutInterjection = text.replace(/^(네|아니요|아|음|저기요|잠시만요|혹시),\s*/g, '');
    if (/,/.test(withoutInterjection)) {
      addWarn(scope, `L${lineNum}: 語音包含逗號並列多項，請確認是否應拆分為獨立發音鈕 -> "${text}"`);
    }
  }
  if (/\b(112|119)\b/.test(text)) {
    addWarn(scope, `L${lineNum}: 語音包含數字 112/119，建議改為韓文讀音 일일이 / 일일구 -> "${text}"`);
  }
  const sentences = text.split(/[.?!]\s+/).filter(Boolean);
  const cleanContext = nearbyContext.replace(/<[^>]+>/g, '');
  if (sentences.length > 1 && (/\/|（答：/.test(cleanContext))) {
    addWarn(scope, `L${lineNum}: 單一發音鈕包含多個句子，且鄰近文字含 "/" 或補充說明，請確認朗讀範圍 -> "${text}"`);
  }
}

function checkAdmonitions(scope, content) {
  const lines = content.split(/\r?\n/);
  let bad = 0;
  lines.forEach((line, idx) => {
    const m = line.match(/^\s*:::(info|tip|note|caution|warning|danger)(.*)$/i);
    if (m) {
      const rest = m[2].trim();
      if (rest && !rest.startsWith('[')) {
        bad++;
        addError(scope, `L${idx + 1}: Admonition 標題缺少中括號 [...] -> "${line.trim()}"`);
      }
    }
  });
  if (bad === 0) {
    addPass(scope, 'Admonition 中括號語法正確（無未包覆標題）');
  }
}

// ------------------------------------------------------------
// 1. Audit HTML: static/lessons/lesson-{NUM}.html
// ------------------------------------------------------------
const html = readIfExists(files.html, 'HTML');
if (html !== null) {
  const scope = 'HTML';
  const lines = html.split(/\r?\n/);

  if (!/function\s+speakKorean\s*\(/.test(html) || !/utterance\.lang\s*=\s*['"]ko-KR['"]/.test(html)) {
    addError(scope, '缺少 speakKorean() 函式或未設定 ko-KR 語系');
  } else {
    addPass(scope, 'speakKorean() 函式與 ko-KR 設定正常');
  }

  let audioCount = 0;
  lines.forEach((line, idx) => {
    const re = /speakKorean\(\s*(['"])((?:\\.|(?!\1).)*)\1\s*\)/g;
    let m;
    while ((m = re.exec(line)) !== null) {
      audioCount++;
      const spoken = m[2];
      const ctx = lines.slice(Math.max(0, idx - 5), idx + 1).join(' ');
      checkAudioText(scope, idx + 1, spoken, ctx);

      // Check nearby lines for "（答：" which often indicates scope mismatch
      if (/（答：/.test(ctx) && spoken.split(/[.?!]\s+/).length > 1) {
        addError(scope, `L${idx + 1}: 語音疑似把中文說明「（答：...）」內的韓文也一起朗讀 -> "${spoken}"`);
      }
    }
  });
  addPass(scope, `共掃描 ${audioCount} 個 speakKorean() 發音按鈕`);

  // Check print button rule for lesson >= 9 (strip HTML comments first)
  const htmlNoComments = html.replace(/<!--[\s\S]*?-->/g, '');
  if (numeric >= 9 && (/window\.print\s*\(/.test(htmlNoComments) || /<button[^>]*>[^<]*(列印|匯出\s*PDF)/.test(htmlNoComments))) {
    addError(scope, 'Lesson 009 起應移除列印匯出按鈕');
  } else if (numeric >= 9) {
    addPass(scope, '已確認無列印匯出按鈕');
  }

  // Check highlights title rule
  if (/本堂學習重點[^<\n]*\(Lesson Highlights\)/i.test(html)) {
    addError(scope, '本堂學習重點標題不應加 "(Lesson Highlights)"');
  }

  // Check scroll-smooth & side nav
  if (!/<html[^>]*scroll-smooth/.test(html)) {
    addWarn(scope, '<html> 未設定 class="scroll-smooth"');
  }
  if (!/aria-label="章節導覽"/.test(html) || !/IntersectionObserver/.test(html)) {
    addWarn(scope, '缺少寬螢幕側邊浮動章節導覽 (<nav aria-label="章節導覽">) 或 IntersectionObserver 腳本');
  } else {
    addPass(scope, '側邊浮動章節導覽與 IntersectionObserver 腳本齊全');
  }

  // Check anchor targets (#section-...)
  const hrefAnchors = new Set([...html.matchAll(/href="#(section-[^"]+)"/g)].map(m => m[1]));
  const idTargets = new Set([...html.matchAll(/id="(section-[^"]+)"/g)].map(m => m[1]));
  for (const a of hrefAnchors) {
    if (!idTargets.has(a)) {
      addError(scope, `導覽連結 #${a} 找不到對應的 id="${a}" 區塊`);
    }
  }
  if (hrefAnchors.size > 0 && [...hrefAnchors].every(a => idTargets.has(a))) {
    addPass(scope, `章節錨點完全對應（共 ${hrefAnchors.size} 個單元）`);
  }

  // Check text-xs outside badges/buttons/nav
  let suspiciousXs = 0;
  let inNav = false;
  lines.forEach((line, idx) => {
    if (/<nav\b/i.test(line)) inNav = true;
    if (/<\/nav>/i.test(line)) inNav = false;
    if (!inNav && /\btext-xs\b/.test(line)) {
      const isAllowed =
        /rounded-full|rounded-lg|rounded\s|badge|btn|<button|<a\s|side-nav-link|inline-block|flex-shrink-0|課外補充|發音|朗讀|課後自我測驗/.test(line);
      if (!isAllowed) {
        suspiciousXs++;
        addWarn(scope, `L${idx + 1}: 疑似於內文或表格使用過小字級 text-xs -> "${line.trim().slice(0, 90)}"`);
      }
    }
  });
  if (suspiciousXs === 0) {
    addPass(scope, '內文／表格無疑似濫用 text-xs 字級');
  }

  // Check bi-directional links
  if (!html.includes(`/korean-notes/docs/homework/lesson-${num3}`)) {
    addWarn(scope, `HTML 缺少課後作業跳轉按鈕 (/korean-notes/docs/homework/lesson-${num3})`);
  }
  if (!html.includes(`/korean-notes/docs/practice/lesson-${num3}`)) {
    addWarn(scope, `HTML 缺少雙人複習手冊跳轉按鈕 (/korean-notes/docs/practice/lesson-${num3})`);
  }
}

// ------------------------------------------------------------
// 2. Audit Lesson MD: docs/lessons/lesson-{NUM}.md
// ------------------------------------------------------------
const lessonMd = readIfExists(files.lessonMd, 'LessonMD');
if (lessonMd !== null) {
  const scope = 'LessonMD';
  if (!lessonMd.includes(`/korean-notes/lessons/lesson-${num3}.html`)) {
    addError(scope, `LessonViewer src 未指向 /korean-notes/lessons/lesson-${num3}.html`);
  } else {
    addPass(scope, 'LessonViewer src 路徑正確');
  }
  if (!lessonMd.includes(`../homework/lesson-${num3}.md`)) {
    addWarn(scope, `缺少作業連結 (../homework/lesson-${num3}.md)`);
  }
  if (!lessonMd.includes(`../practice/lesson-${num3}.md`)) {
    addWarn(scope, `缺少雙人複習手冊連結 (../practice/lesson-${num3}.md)`);
  }
  if (/^:::tip/m.test(lessonMd)) {
    addWarn(scope, 'Lesson 筆記頁不建議重複加入 :::tip 橫幅卡片');
  }
}

// ------------------------------------------------------------
// 3. Audit Homework MD: docs/homework/lesson-{NUM}.md
// ------------------------------------------------------------
const homeworkMd = readIfExists(files.homeworkMd, 'HomeworkMD');
if (homeworkMd !== null) {
  const scope = 'HomeworkMD';
  const lines = homeworkMd.split(/\r?\n/);

  if (!/^displayed_sidebar:\s*null\s*$/m.test(homeworkMd)) {
    addError(scope, 'Frontmatter 缺少 displayed_sidebar: null');
  } else {
    addPass(scope, 'Frontmatter 已設定 displayed_sidebar: null');
  }

  checkAdmonitions(scope, homeworkMd);

  // Check <details> for ## / ### headings & check adjacent <details> after ###
  let inDetails = false;
  let detailsHasHeading = false;
  let pendingH3 = null;
  let lastH3Line = 0;

  lines.forEach((line, idx) => {
    if (/<details\b/i.test(line)) {
      inDetails = true;
      if (pendingH3) pendingH3 = null;
    }
    if (/<\/details>/i.test(line)) {
      inDetails = false;
    }
    if (inDetails && /^\s*#{2,3}\s+/.test(line)) {
      detailsHasHeading = true;
      addError(scope, `L${idx + 1}: <details> 內部不可使用 ## 或 ### 標題（會污染右側 TOC）-> "${line.trim()}"`);
    }
    if (!inDetails && /^\s*###\s+/.test(line)) {
      if (pendingH3) {
        addWarn(scope, `L${lastH3Line}: 子題「${pendingH3}」結束前未緊接 <details> 折疊解析`);
      }
      pendingH3 = line.replace(/^\s*###\s+/, '').trim();
      lastH3Line = idx + 1;
    }
    if (!inDetails && /^\s*##\s+/.test(line) && pendingH3) {
      addWarn(scope, `L${lastH3Line}: 子題「${pendingH3}」未緊接 <details> 折疊解析`);
      pendingH3 = null;
    }

    // Check <KoreanAudio text="..." />
    const kaRe = /<KoreanAudio\b[^>]*\btext=(['"])((?:\\.|(?!\1).)*)\1/g;
    let km;
    while ((km = kaRe.exec(line)) !== null) {
      checkAudioText(scope, idx + 1, km[2], line);
    }
  });
  if (!detailsHasHeading) {
    addPass(scope, '<details> 內部無 ## / ### 標題（右側 TOC 無重複風險）');
  }

  if (!homeworkMd.includes(`../lessons/lesson-${num3}.md`) || !homeworkMd.includes(`../practice/lesson-${num3}.md`)) {
    addWarn(scope, '作業頁底部缺少返回課堂筆記或雙人複習手冊連結');
  }
}

// ------------------------------------------------------------
// 4. Audit Practice MD: docs/practice/lesson-{NUM}.md
// ------------------------------------------------------------
const practiceMd = readIfExists(files.practiceMd, 'PracticeMD');
if (practiceMd !== null) {
  const scope = 'PracticeMD';
  const lines = practiceMd.split(/\r?\n/);

  if (!/^displayed_sidebar:\s*null\s*$/m.test(practiceMd)) {
    addError(scope, 'Frontmatter 缺少 displayed_sidebar: null');
  } else {
    addPass(scope, 'Frontmatter 已設定 displayed_sidebar: null');
  }

  checkAdmonitions(scope, practiceMd);

  // Check <KoreanAudio> across file
  lines.forEach((line, idx) => {
    const kaRe = /<KoreanAudio\b[^>]*\btext=(['"])((?:\\.|(?!\1).)*)\1/g;
    let km;
    while ((km = kaRe.exec(line)) !== null) {
      checkAudioText(scope, idx + 1, km[2], line);
    }
  });

  // Check Tabs blocks
  const tabsMatches = [...practiceMd.matchAll(/<Tabs\b([^>]*)>([\s\S]*?)<\/Tabs>/g)];
  if (tabsMatches.length === 0) {
    addError(scope, '找不到任何 <Tabs> 雙人分頁區塊');
  } else {
    tabsMatches.forEach((tm, tIdx) => {
      const attrs = tm[1];
      const body = tm[2];
      const tabNum = tIdx + 1;

      if (!/groupId=["']practice-role["']/.test(attrs) || !/queryString/.test(attrs)) {
        addError(scope, `第 ${tabNum} 組 <Tabs> 缺少 groupId="practice-role" 或 queryString`);
      }

      const items = [...body.matchAll(/<TabItem\b([^>]*)>([\s\S]*?)<\/TabItem>/g)];
      const roleA = items.find(i => /value=["']role_a["']/.test(i[1]));
      const roleB = items.find(i => /value=["']role_b["']/.test(i[1]));

      if (!roleA || !roleB) {
        addError(scope, `第 ${tabNum} 組 <Tabs> 缺少 value="role_a" 或 value="role_b"`);
        return;
      }

      if (!/(角色\s*A|考官|引導者)/.test(roleA[1])) {
        addWarn(scope, `第 ${tabNum} 組 role_a label 建議包含「角色 A / 考官 / 引導者」以相容 PracticeMarker`);
      }
      if (!/角色\s*B/.test(roleB[1])) {
        addWarn(scope, `第 ${tabNum} 組 role_b label 建議包含「角色 B」以相容 PracticeMarker`);
      }

      // Check Hangul spoilers in role_b
      const hangulInB = roleB[2].match(/[\uAC00-\uD7AF]+[^\n]*/g);
      if (hangulInB && hangulInB.length > 0) {
        addError(scope, `第 ${tabNum} 組角色 B 偵測到韓文（疑有劇透）：${hangulInB.slice(0, 3).join(' | ')}`);
      }

      // Heuristic step/question count alignment between roleA and roleB
      const countItems = (str) => {
        const tableNums = [...str.matchAll(/\|\s*\*\*(\d+)\b/g)].map(m => m[1]);
        if (tableNums.length > 0) return new Set(tableNums).size;
        const listNums = [...str.matchAll(/^\s*(\d+)\.\s+/gm)].map(m => m[1]);
        return new Set(listNums).size;
      };
      const countA = countItems(roleA[2]);
      const countB = countItems(roleB[2]);
      if (countA !== countB) {
        addError(scope, `第 ${tabNum} 組 <Tabs> A/B 步驟或題數不一致（A=${countA} 題 vs B=${countB} 題）`);
      } else if (countA > 0) {
        addPass(scope, `第 ${tabNum} 組 <Tabs> A/B 題數 1-to-1 對齊（${countA} 題）且角色 B 無韓文劇透`);
      }
    });
  }

  if (!practiceMd.includes(`../lessons/lesson-${num3}.md`) || !practiceMd.includes(`../homework/lesson-${num3}.md`)) {
    addWarn(scope, '雙人複習手冊底部缺少返回課堂筆記或課後作業連結');
  }
}

// ------------------------------------------------------------
// Summary output
// ------------------------------------------------------------
console.log(`\n=== Lesson ${num3} Content & Audio Audit Report ===\n`);

console.log(`✅ 通過項目 (${findings.passes.length}):`);
findings.passes.forEach(p => console.log(`  - ${p}`));

console.log(`\n⚠️  需人工確認 / 優化提醒 (${findings.warnings.length}):`);
if (findings.warnings.length === 0) {
  console.log('  (無)');
} else {
  findings.warnings.forEach(w => console.log(`  - ${w}`));
}

console.log(`\n🔴 錯誤 / 規範違規 (${findings.errors.length}):`);
if (findings.errors.length === 0) {
  console.log('  (無)');
} else {
  findings.errors.forEach(e => console.log(`  - ${e}`));
}

process.exit(findings.errors.length > 0 ? 2 : 0);
