---
name: korean-preview-generator
description: >-
  針對韓語教材指定章節（如《新首爾大學韓國語+》PDF），萃取主要單字、文法、音變與閱讀短文，
  產出獨立於正式課堂筆記之外的「課前預習 🌱」互動式 HTML 網頁 (static/preview/{BOOK}-{CH}.html)
  與 Docusaurus 封裝頁 (docs/preview/{BOOK}-{CH}.mdx)，並同步更新預習總覽、側邊欄與首頁入口。
---

# 韓語課前預習生成 Skill (Korean Preview Generator)

本 Skill 用於在**上課前**針對指定教材章節（例如《新首爾大學韓國語+ 1A》單元 7、單元 8），將教材內容整理成**「視覺化、難點置前、可互動練習」**的獨立課前預習頁面，放在 `static/preview/` 與 `docs/preview/`，與正式課堂筆記 (`lessons/`) 完全區隔。

---

## 🛠️ 標準執行流程 (Workflow)

1. **讀取教材內容**：
   - 若教材為 PDF 且 `read_file` 回傳 `omitted: unavailable`（常見於大型掃描檔 PDF），使用 Python `pymupdf`（`fitz`）將目標章節與附錄的「文法與表現 (`문법과 표현`)」頁渲染成 PNG 至 scratch 目錄，再以 `read_file` 逐頁視覺讀取，確保不遺漏頁底生詞、發音框與文法書例外規則。
   - 先讀目次與課程大綱 (`교재 구성표`) 確認單元範圍、文法條目與頁碼偏移量。

2. **確認檔案命名與獨立目錄**：
   - HTML 檔案：`static/preview/{book}-{ch}.html`（例如 `snu-1a-ch07.html`、`snu-1a-ch08.html`）
     - **嚴禁**放入 `static/lessons/`，避免干擾 `getLatestLessonPath()` 與 `lessonSearchIndex.ts` 的課堂編號排序。
   - MDX 封裝頁：`docs/preview/{book}-{ch}.mdx`
     - Frontmatter 設定 `title`、`sidebar_label`、`sidebar_position`（建議成對排序：`總覽 1` → `單元7預習 2` → `單元7對練 3` → `單元8預習 4` → `單元8對練 5`）。

3. **設計四大核心區塊（難點置前 × 互動工具）**：
   - **頁首與緊湊導覽**：
     - 頁首徽章標示 `🌱 課前預習專區`、教材名稱與預習時間（如 `⏱️ 預習約 10 分鐘`），HTML 內部**不放列印按鈕**（由 `<LessonViewer />` 外層工具列提供）。
     - 雙欄緊湊「🎯 本單元預習重點與導覽」網格（`grid grid-cols-1 sm:grid-cols-2 gap-2`）＋ `<nav aria-label="章節導覽">` 寬螢幕右側浮動導覽（搭配 `IntersectionObserver` 自動高亮，iframe 內自動隱藏）。
   - **第一～二單元：核心文法與難點（置前）**
     - 依當章實際難點配置 **1 個輕量原生 JS 互動小工具**（例如：單元 7「互動時鐘讀法練習器」、單元 8「`ㅂ` 不規則互動變身器」），協助學生動手點選並即時聽發音。
     - 補充 **「原理／公式化整理」**（如母音縮約三大公式 `ㅏ+았→았`、`ㅗ+았→왔`、`ㅣ+었→였`）與 **「舊課連結辨析」**（如 `부터~까지` vs `에서~까지`、`못` vs `안` 雙欄對比）。
   - **第三單元：核心單字系統記憶（附遮罩自測）**
     - 右上角提供 **`全部顯示` / `🙈 遮中文自測` / `🙉 遮韓文自測`** 切換列，卡片點一下個別翻看答案，仍可點擊喇叭先聽再猜。
     - 單字依**語意動線或反義詞成對**編排（例如早晨到晚上的作息順序、成對反義形容詞、`하다` vs `치다` 雙欄對比），不照抄零散列表。
     - 列印模式 (`@media print`) 須自動解除所有遮罩，恢復完整文字。
   - **第四單元：發音重點 × 課本短文精讀 × 課前檢核**
     - 發音規則以對比卡片呈現（如硬音化 2 `몇 시 [멷씨]`、雙收音 `ㄺ` 遇 `ㄱ` vs 其他子音）。
     - 挑選 1 篇（或一組）課本短文／日記，使用**多色文法標記**串聯全課重點，附「朗讀全文」、`<details>` 可折疊中文翻譯與「🔍 初學者關鍵句拆解」。
     - 文末附課本 `자기 평가` 改寫的 3 組開口暖身問答，搭配 **`🙈 遮住回答練習開口`**（CSS blur 遮罩，點擊單則顯示）與檢核勾選框。

4. **串聯站內導覽與驗證**：
   - 更新 `docs/preview/index.mdx`（總覽目錄表格，含對應雙人對練連結）。
   - 更新 `src/pages/index.tsx` 中的 `PREVIEW_CARDS` 陣列，於首頁「🌱 課前預習專區」露出入口卡片。
   - 若前一章已有預習 HTML，補上底部「下一章 →」跳轉按鈕。
   - 執行語音檢查腳本確認 `speakKorean(...)` **無括號、無中文、無阿拉伯數字誤讀、無斜線並列**（含事件冒泡保護 `speakKorean(text, event)`）。
   - 執行 `npm run build` 確認 0 錯誤與無斷鏈。

---

## 🔊 語音與字體規範

- **韓文單字／例句**：`text-lg sm:text-xl font-bold`（短文內文 `text-base`～`text-lg`）。
- **中文釋義**：`text-sm sm:text-base font-semibold`；補充註釋維持 `text-sm`，內文／表格禁用 `text-xs`（僅徽章 badge 與小標籤例外）。
- **TTS 口語化**：如畫面寫 `8시에 일어나요.`、`1과부터 8과까지 공부해요.`，傳入 `speakKorean(...)` 必須改為純韓語讀音 `여덟 시에 일어나요.`、`일과부터 팔과까지 공부해요.`。
- **點擊不衝突**：置於可翻面 `.vocab-card` 內的發音鈕，務必使用 `onclick="speakKorean('...', event)"` 呼叫 `event.stopPropagation()`。

---

## 📄 Docusaurus 封裝頁範本 (`docs/preview/{book}-{ch}.mdx`)

```mdx
---
title: "單元 {N}：{韓文標題}（{中文標題}）"
sidebar_label: "單元 {N}：{韓文標題} ({中文標題})"
sidebar_position: {POS}
---

- **📘 課前預習範圍**：
  - 教材來源：《{完整書名}》課本 `p.{XX–XX}` · 文法與表現 `p.{XX–XX}`
  - **{N}-1**：`{小節 1 韓文}`（{中文}）
  - **{N}-2**：`{小節 2 韓文}`（{中文}）
  - 導覽：[← 返回課前預習總覽](./index.mdx) · [👥 單元 {N} 雙人對練](./{book}-{ch}-practice.mdx)

import LessonViewer from '@site/src/components/LessonViewer';

<LessonViewer
  src="/korean-notes/preview/{book}-{ch}.html"
  title="單元 {N}：{韓文標題}（{中文標題}）"
/>
```
