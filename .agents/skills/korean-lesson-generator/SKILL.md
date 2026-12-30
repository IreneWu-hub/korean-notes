---
name: korean-lesson-generator
description: >-
  將韓語上課原始筆記轉換為標準化的繁體中文互動複習網頁 (HTML) 與 Docusaurus 筆記頁面 (.md)。
  依據當堂課的實際內容靈活分類與排版，風格與視覺質感比照 lesson-008.html，
  包含 Web Speech TTS 發音按鈕、Tailwind CSS 排版、A4 列印優化與初學者友善拆解。
---

# 韓語上課筆記生成 Skill (Korean Lesson Generator)

本 Skill 的核心目標是：**「將零散的課堂筆記，轉化為邏輯清晰、易於複習、排版精美且具備點擊發音的筆記網頁」**。

> 💡 **核心原則：靈活編排，不生搬硬套**  
> 每堂課的主題與教學重心不同（可能著重於特定文法、日常情境會話、主題單字、文化差異或發音音變）。  
> **請務必根據用戶輸入的「實際課堂內容」自由調整主題分類與章節結構**，將 Lesson 008 視為**「視覺風格與元件庫範本」**，靈活挑選最適合當堂內容的元件進行組合！

---

## 🛠️ 執行流程與產出檔案

1. **分析輸入內容**：
   - 提取或推算課堂編號（如 `Lesson 09`，預設為 `static/lessons/` 最大編號 + 1，補足三位數如 `lesson-009`）。
   - 課堂日期（如 `2026.10.08`）與主題名稱。
   - **進度範圍（教材/頁數）**：若使用者筆記有提及課本章節或頁碼（如 `kpop旅遊韓語 Day 1-3 (48-49頁)`），一併提取；若無則保留空白供後續填寫。
   - **對接課前預習（避免重複）**：若該堂進度已存在對應的 `docs/preview/{book}-{ch}.mdx` 預習頁，**不再重複抄錄課本基礎單字表與文法公式**，改於 `docs/lessons/lesson-{NUM}.md` 頂部「課堂進度範圍」直接掛上連結（如 `🔗 對應預習：[1A 單元 7：시간](../preview/snu-1a-ch07.mdx)`），讓課堂 HTML 專注記錄**老師額外補充、口語用法、文化差異、易錯提醒與作業／考試**。
   - 分析內容重點：這堂課的重心是「核心文法」、「生活情境對話」、「單字分類」還是「特殊發音」？

2. **動態規劃最適章節分類（依內容彈性配置 2~5 個大單元）**：
   - **必備頁首**：
     - **標題格式固定為**：`Lesson #N 旅遊韓語會話馬上開口說`（例如：`Lesson #09 旅遊韓語會話馬上開口說`）。
     - **無列印按鈕**：從 `lesson-009` 起，HTML 內部拔除右上角的列印匯出按鈕。
     - **本堂學習重點 / 單元目錄導覽（精簡窄版原則，不佔大空間）**：
       - 標題為 `🎯 本堂學習重點` 或 `🎯 本堂學習重點與單元導覽`（**不加** `(Lesson Highlights)` 括號內容）。
       - **【核心要求：精簡、窄版、不佔太大空間】**：嚴禁使用大塊通欄卡片浪費垂直螢幕空間！統一採用**雙欄緊湊網格 (`grid grid-cols-1 sm:grid-cols-2 gap-2`)**，容器使用 `p-3.5 sm:p-4 mb-6~8`。
       - 每個單元項目單行精簡呈現（左側單元彩色徽章 + 粗體名稱 + 1 句極簡摘要 + 右側 `➔` 直達箭頭），點擊支援平滑跳轉（配置 `href="#section-N"` 與對應區塊的 `id="section-N"` 與 `scroll-mt-8`，搭配 `<html class="scroll-smooth">`）。
     - **側邊浮動章節導覽（寬螢幕開新分頁專用）**：
       - 在 `<body>` 內主容器前加入 `<nav aria-label="章節導覽" class="no-print hidden xl:block fixed top-24 right-4 2xl:right-10 w-44 z-30">`，僅在寬螢幕（`xl:` ≥ 1280px）顯示，避免擠壓手機版或 Docusaurus iframe 視窗。
       - 列出各單元錨點（如 `#section-warmup`、`#section-1`…）與「⬆️ 回到頂部」連結，並於 `</body>` 前搭配 `IntersectionObserver` 腳本，於捲動時自動高亮目前所在單元。
   - **篇幅權重與編排順序（難點置前 × 外來語精簡速查）**：
     - **依教學難度決定篇幅與先後順序**：
       - 固有詞構詞拆解家族（如 바지/치마 家族）、文法變化、身體部位公式、生活食材等較難內容**務必放在最前面，並給予大字體與條理分明的重點篇幅**。
       - 外來語 (Konglish) 較為簡單直覺，**篇幅務必縮小，僅在單元後方提供精簡對照網格即可**，切忌喧賓奪主佔用大篇幅。
   - **字體大小與排版規範**：
     - 韓文單字加粗放大至 `text-lg sm:text-xl font-bold`，中文釋義使用 `text-sm sm:text-base font-semibold`，補充註解維持 `text-sm`（14px）。
     - **嚴禁在內文或表格中使用過小的 `text-xs`**（除徽章 badge 外），確保易讀性與版面舒適度。
   - **彈性主體章節**（依內容自由挑選與組合）：
     - 遇到文法 ➔ 規劃為「文法深度解析」，附公式、有/無收音變化、助詞提醒。
     - 遇到長句或難句 ➔ 適時插入「初學者拆解專區（單字 + 助詞 + 動詞原型變化）」。
     - 遇到對比文法或句型 ➔ 使用「雙欄對比卡片」或「語句拆解網格」。
     - 遇到會話或情境模擬 ➔ 使用「情境對話卡片（`가`/`나` 徽章、音變標註）」。
     - 遇到單字群或口語短句 ➔ 使用「主題分類表格（含縮寫、敬語/半語備註）」。
     - 遇到容易唸錯或音變現象 ➔ 補充「發音特別解析（連音、硬音化、代表音推導）」。
     - 遇到文化背景（如台韓飲食、稱謂差異） ➔ 補充「文化小知識卡片」。

3. **產出雙份檔案**：
   - `static/lessons/lesson-{NUM}.html`（三位數，如 `lesson-009.html`）
   - `docs/lessons/lesson-{NUM}.md`（封裝 `<LessonViewer ... />`，並在上方加入「課堂進度範圍」卡片欄位）

---

## 🎨 視覺風格系統與元件積木庫 (Design System)

所有產生的 HTML 請遵循以下標準規範與樣式元件：

### 1. 頁面基礎結構與 Web Speech TTS
```html
<!DOCTYPE html>
<html lang="zh-TW">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Lesson #{NUM} 旅遊韓語會話馬上開口說 (I.S)의 한국어 수업 [{DATE}]</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Noto+Sans+KR:wght@400;500;700;900&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Inter', 'Noto Sans KR', sans-serif; background-color: #f8fafc; color: #1e293b; }
        @media print {
            @page { size: A4 portrait; margin: 1.2cm; }
            body { background-color: white; }
            .no-print { display: none !important; }
            .page-break-avoid { page-break-inside: avoid; }
            .print-no-shadow { box-shadow: none !important; border: 1px solid #e2e8f0; }
        }
    </style>
    <script>
        function speakKorean(text) {
            if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = 'ko-KR';
                utterance.rate = 0.85;
                window.speechSynthesis.speak(utterance);
            } else {
                alert('您的瀏覽器不支援語音發音功能。');
            }
        }
    </script>
</head>
<body class="antialiased pb-12">
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <!-- 頁首 (無列印按鈕) -->
        <div class="mb-8 border-b-2 border-indigo-600 pb-4">
            <h1 class="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight">
                Lesson #{NUM} <br class="sm:hidden">旅遊韓語會話馬上開口說
            </h1>
            <p class="text-lg text-indigo-700 font-semibold mt-2">
                (I.S)의 한국어 수업 <span class="text-gray-500 font-normal ml-2">{DATE}</span>
            </p>
        </div>
```

### 2. 萬用點擊發音按鈕（重要：所有韓語句子與單字旁皆加上）
```html
<!-- 單字／短片語發音按鈕 -->
<button onclick="speakKorean('{韓文}')" class="no-print inline-flex items-center justify-center p-1 ml-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-100 rounded-full transition-colors" title="點擊發音">
    <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
</button>

<!-- 全句朗讀按鈕（文字標籤版） -->
<button onclick="speakKorean('{韓文全句}')" class="no-print inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-full transition-colors self-start md:self-center mt-2 md:mt-0" title="點擊聆聽全句發音">
    <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
    朗讀
</button>
```

### 3. 可選積木庫（依當堂內容靈活選用）

- **積木 A：本堂學習重點與單元導覽（緊湊窄版）**
  `bg-indigo-50/70 rounded-xl p-3.5 sm:p-4 mb-8 border-l-4 border-indigo-500`，採用雙欄緊湊網格 `grid grid-cols-1 sm:grid-cols-2 gap-2`，每個項目單行精簡呈現（彩色徽章 + 粗體名稱 + 1 句極簡摘要 + `➔` 直達箭頭），直達各單元錨點。**務求精簡、窄版，嚴禁浪費垂直螢幕空間**。
- **積木 B：文法與句型解析卡片**
  `bg-blue-50` 或其他主題色，內部包含規則說明、收音變化卡片、例句列表。說明文字請維持 `text-sm`。
- **積木 C：初學者超詳細拆解專區**
  `bg-indigo-50 border border-indigo-200`，白底小卡片逐一標註「單字意義 + 助詞功能 + 動詞原形與縮寫變化推導」。
- **積木 D：文法規則對比 / 雙欄卡片**
  `grid grid-cols-1 md:grid-cols-2 gap-6`，例如頂部紅色邊框 `border-t-4 border-red-400` vs 綠色邊框 `border-t-4 border-green-400`。
- **積木 E：公式拆解網格**
  如 `grid grid-cols-4 gap-2`，將長句按成分拆分為 4 欄（副詞、動詞、連接詞、語尾）。
- **積木 F：情境對話 (Dialogue)**
  `bg-white rounded-xl shadow-sm border border-gray-200`，圓形說話者頭像 `가` (藍色 `bg-blue-100 text-blue-800`) 與 `나` (綠色 `bg-green-100 text-green-800`)，中間虛線分隔線 `border-dashed`。
- **積木 G：分類單字表格**
  `bg-white rounded-xl overflow-hidden border border-gray-200`，頂部色塊標題（橘色 `bg-orange-50`、綠色 `bg-teal-50` 等），表格具備 hover 效果與單字發音按鈕。
- **積木 H：課外發音或文化補充**
  外框為灰底漸層或虛線 `border-2 border-dashed border-gray-300 bg-gradient-to-r from-gray-50 to-gray-100`，包含問題、音變推導步驟（連音、硬音化等）與成果發音按鈕。

### 4. 側邊浮動章節導覽（寬螢幕開新分頁專用）
放置於 `<body>` 內主容器 `<div class="max-w-4xl ...">` 之前，搭配 `</body>` 前的 `IntersectionObserver` 高亮腳本：
```html
<!-- 側邊章節導覽 (僅寬螢幕 / 開新分頁時顯示) -->
<nav aria-label="章節導覽" class="no-print hidden xl:block fixed top-24 right-4 2xl:right-10 w-44 z-30">
    <div class="bg-white/90 backdrop-blur-sm rounded-xl border border-indigo-100 shadow-sm p-3">
        <div class="text-xs font-bold text-indigo-900 mb-2 pb-1.5 border-b border-indigo-100 flex items-center gap-1.5">
            <span>📑</span>
            <span>章節導覽</span>
        </div>
        <ul id="side-nav-list" class="space-y-1 text-xs">
            <li>
                <a href="#section-1" data-target="section-1" class="side-nav-link block px-2.5 py-1.5 rounded-lg text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 transition-colors">
                    <span class="font-bold block">{emoji} 第一單元</span>
                    <span class="text-[11px] text-slate-400 block truncate">{簡短副標}</span>
                </a>
            </li>
            <!-- 依實際單元數量增減 -->
        </ul>
        <div class="mt-2 pt-2 border-t border-indigo-100">
            <a href="#" class="block px-2.5 py-1 rounded-lg text-xs font-semibold text-indigo-600 hover:bg-indigo-50 transition-colors text-center">
                ⬆️ 回到頂部
            </a>
        </div>
    </div>
</nav>
```

```html
<!-- 放置於 </body> 前：捲動自動高亮目前章節（iframe 內自動隱藏） -->
<script>
    (function () {
        const sideNav = document.querySelector('nav[aria-label="章節導覽"]');
        if (window.self !== window.top) {
            if (sideNav) sideNav.style.display = 'none';
            return;
        }
        const links = document.querySelectorAll('.side-nav-link');
        const sections = Array.from(links)
            .map(link => document.getElementById(link.dataset.target))
            .filter(Boolean);
        if (!sections.length) return;

        function setActive(id) {
            links.forEach(link => {
                const isActive = link.dataset.target === id;
                link.classList.toggle('bg-indigo-50', isActive);
                link.classList.toggle('text-indigo-700', isActive);
                link.classList.toggle('text-slate-600', !isActive);
            });
        }

        const observer = new IntersectionObserver(
            entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) setActive(entry.target.id);
                });
            },
            { rootMargin: '-20% 0px -65% 0px' }
        );
        sections.forEach(section => observer.observe(section));
    })();
</script>
```

---

## 📄 Docusaurus 筆記頁面 (`docs/lessons/lesson-{NUM}.md`)

同步建立對應 Markdown 檔案，頁面頂部以俐落的清單格式記錄進度範圍與作業/複習入口（**不加重複的 `:::tip` 橫幅卡片**，保持畫面乾淨）：
```markdown
---
title: Lesson {NUM} ({DATE})
sidebar_label: Lesson {NUM} ({DATE})
---

- **📚 課堂進度範圍**：
  - {教材進度 1}
  - {教材進度 2}
  - 作業與複習：
    - [ ] **[📝 Lesson {NUM} 課後重點複習作業](../homework/lesson-{NUM}.md)**
    - [ ] **[👥 Lesson {NUM} 雙人複習手冊](../practice/lesson-{NUM}.md)**

import LessonViewer from '@site/src/components/LessonViewer';

<LessonViewer
  src="/korean-notes/lessons/lesson-{NUM}.html"
  title="Lesson {NUM}"
/>
```

> 💡 **自動最新課堂跳轉說明**：  
> `docusaurus.config.ts` 會在構建時自動掃描 `docs/lessons/` 中編號最大的一堂課，並將路徑注入 `latestLessonPath`（供頂部導航列「最新課堂 🚀」、首頁「開始閱讀課堂筆記 📖」及 `/latest` 路由使用）。生成新課堂時無需手動修改導航設定或首頁連結。

