export interface ExportWeakItem {
  id: string;
  label: string;
}

export interface PracticeSummaryPayload {
  lessonTitle: string;
  dateText: string;
  doneCount: number;
  weakItems: ExportWeakItem[];
  reviewUrl: string;
}

export function getLessonTitle(): string {
  if (typeof document === 'undefined') return '韓語雙人複習';
  const h1 = document.querySelector('article h1');
  const raw = h1?.textContent?.trim() || document.title.split('|')[0]?.trim() || '韓語雙人複習';
  return raw.replace(/\s+/g, ' ');
}

export function getFormattedDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}/${m}/${d}`;
}

export function buildReviewUrl(weakIds: string[]): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  // 移除角色查詢參數，避免對方打開時被強制切到特定分頁
  url.searchParams.delete('practice-role');
  if (weakIds.length > 0) {
    url.searchParams.set('weak', weakIds.join(','));
  } else {
    url.searchParams.delete('weak');
  }
  return url.toString();
}

export function parseWeakIdsFromUrl(): string[] {
  if (typeof window === 'undefined') return [];
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('weak');
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^pm-t\d+-q\d+$/.test(s));
}

export function clearWeakParamFromUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has('weak')) return;
  url.searchParams.delete('weak');
  window.history.replaceState({}, '', url.toString());
}

export function buildSummaryText(payload: PracticeSummaryPayload): string {
  const lines: string[] = [
    `🇰🇷 ${payload.lessonTitle} — 複習結算`,
    `📅 ${payload.dateText}`,
    `✅ 已考過：${payload.doneCount} 題 ｜ 🔥 待加強：${payload.weakItems.length} 題`,
  ];

  if (payload.weakItems.length === 0) {
    lines.push('', '🎉 本輪沒有卡住的題目，表現很穩！');
  } else {
    lines.push('', '【待加強清單】');
    payload.weakItems.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.label}`);
    });
    if (payload.reviewUrl) {
      lines.push('', `🔗 點開重練＆聽發音：${payload.reviewUrl}`);
    }
  }

  return lines.join('\n');
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  let currentLine = '';

  for (const char of text) {
    const testLine = currentLine + char;
    if (ctx.measureText(testLine).width > maxWidth && currentLine.length > 0) {
      lines.push(currentLine);
      currentLine = char;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export async function renderSummaryCardBlob(
  payload: PracticeSummaryPayload
): Promise<Blob> {
  const width = 720;
  const outerPad = 28;
  const cardX = outerPad;
  const cardW = width - outerPad * 2;
  const innerPad = 28;
  const contentW = cardW - innerPad * 2;
  const fontFamily =
    "'Pretendard', 'Noto Sans KR', 'Noto Sans TC', 'Microsoft JhengHei', 'Apple SD Gothic Neo', system-ui, sans-serif";

  // 預先建立量測用 canvas 計算動態高度
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('Canvas 2D context is not available');
  }

  mCtx.font = `700 26px ${fontFamily}`;
  const titleLines = wrapText(mCtx, payload.lessonTitle, contentW);
  const titleBlockH = titleLines.length * 34;

  mCtx.font = `500 18px ${fontFamily}`;
  const itemLayouts = payload.weakItems.map((item, idx) => {
    const text = `${idx + 1}. ${item.label}`;
    const lines = wrapText(mCtx, text, contentW - 32);
    const boxH = 20 + lines.length * 26;
    return { lines, boxH };
  });

  const weakSectionH =
    itemLayouts.length === 0
      ? 74
      : 36 + itemLayouts.reduce((sum, item) => sum + item.boxH + 10, 0) - 10;

  // 計算卡片總高度
  const headerTopH = 38; // tag + date
  const statsH = 78;
  const progressH = 26;
  const footerH = 44;
  const cardH =
    14 + // top accent + padding
    24 +
    headerTopH +
    12 +
    titleBlockH +
    20 +
    statsH +
    14 +
    progressH +
    24 +
    weakSectionH +
    24 +
    footerH +
    16;

  const totalHeight = cardH + outerPad * 2;
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = totalHeight * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available');
  }
  ctx.scale(scale, scale);

  // 外層背景
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, width, totalHeight);

  // 主卡片
  drawRoundedRect(ctx, cardX, outerPad, cardW, cardH, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 頂部漸層色條（裁切在卡片圓角內）
  ctx.save();
  drawRoundedRect(ctx, cardX, outerPad, cardW, cardH, 20);
  ctx.clip();
  const grad = ctx.createLinearGradient(cardX, outerPad, cardX + cardW, outerPad);
  grad.addColorStop(0, '#2e8555');
  grad.addColorStop(1, '#25c2a0');
  ctx.fillStyle = grad;
  ctx.fillRect(cardX, outerPad, cardW, 8);
  ctx.restore();

  const x = cardX + innerPad;
  let y = outerPad + 32;

  // Tag 膠囊 + 日期
  drawRoundedRect(ctx, x, y, 148, 28, 14);
  ctx.fillStyle = '#ecfdf5';
  ctx.fill();
  ctx.font = `700 13px ${fontFamily}`;
  ctx.fillStyle = '#2e8555';
  ctx.fillText('雙人複習結算結果', x + 15, y + 19);

  ctx.font = `500 14px ${fontFamily}`;
  ctx.fillStyle = '#64748b';
  const dateW = ctx.measureText(payload.dateText).width;
  ctx.fillText(payload.dateText, x + contentW - dateW, y + 19);

  y += headerTopH + 6;

  // 課堂標題
  ctx.font = `700 26px ${fontFamily}`;
  ctx.fillStyle = '#0f172a';
  titleLines.forEach((line) => {
    ctx.fillText(line, x, y + 24);
    y += 34;
  });

  y += 14;

  // 統計雙欄方塊
  const statGap = 14;
  const statW = (contentW - statGap) / 2;

  // 已考過
  drawRoundedRect(ctx, x, y, statW, statsH, 14);
  ctx.fillStyle = '#f0fdf4';
  ctx.fill();
  ctx.strokeStyle = '#bbf7d0';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = `600 14px ${fontFamily}`;
  ctx.fillStyle = '#166534';
  ctx.fillText('已考過', x + 18, y + 26);
  ctx.font = `800 28px ${fontFamily}`;
  ctx.fillStyle = '#15803d';
  ctx.fillText(`${payload.doneCount} 題`, x + 18, y + 60);

  // 待加強
  const weakBoxX = x + statW + statGap;
  const hasWeak = payload.weakItems.length > 0;
  drawRoundedRect(ctx, weakBoxX, y, statW, statsH, 14);
  ctx.fillStyle = hasWeak ? '#fff7ed' : '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = hasWeak ? '#fed7aa' : '#e2e8f0';
  ctx.stroke();

  ctx.font = `600 14px ${fontFamily}`;
  ctx.fillStyle = hasWeak ? '#9a3412' : '#475569';
  ctx.fillText('待加強', weakBoxX + 18, y + 26);
  ctx.font = `800 28px ${fontFamily}`;
  ctx.fillStyle = hasWeak ? '#ea580c' : '#64748b';
  ctx.fillText(`${payload.weakItems.length} 題`, weakBoxX + 18, y + 60);

  y += statsH + 16;

  // 進度條
  const totalMarked = payload.doneCount + payload.weakItems.length;
  const doneRatio = totalMarked > 0 ? payload.doneCount / totalMarked : 1;
  drawRoundedRect(ctx, x, y, contentW, 10, 5);
  ctx.fillStyle = hasWeak ? '#fed7aa' : '#e2e8f0';
  ctx.fill();

  if (doneRatio > 0) {
    drawRoundedRect(ctx, x, y, Math.max(10, contentW * doneRatio), 10, 5);
    ctx.fillStyle = '#2e8555';
    ctx.fill();
  }

  y += progressH + 16;

  // 待加強明細區塊
  if (itemLayouts.length === 0) {
    drawRoundedRect(ctx, x, y, contentW, 64, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.font = `600 17px ${fontFamily}`;
    ctx.fillStyle = '#334155';
    ctx.fillText('🎉 本輪沒有卡住的題目，表現很穩！', x + 20, y + 38);
    y += 74;
  } else {
    ctx.font = `700 16px ${fontFamily}`;
    ctx.fillStyle = '#c2410c';
    ctx.fillText(`待加強題目清單 (${itemLayouts.length})`, x, y + 18);
    y += 32;

    itemLayouts.forEach((item) => {
      drawRoundedRect(ctx, x, y, contentW, item.boxH, 12);
      ctx.fillStyle = '#fff7ed';
      ctx.fill();
      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `500 18px ${fontFamily}`;
      ctx.fillStyle = '#1e293b';
      item.lines.forEach((line, lineIdx) => {
        ctx.fillText(line, x + 16, y + 28 + lineIdx * 26);
      });
      y += item.boxH + 10;
    });
  }

  // 頁尾分隔線與提示
  const footerY = outerPad + cardH - footerH - 8;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, footerY);
  ctx.lineTo(x + contentW, footerY);
  ctx.stroke();

  ctx.font = `500 13px ${fontFamily}`;
  ctx.fillStyle = '#64748b';
  ctx.fillText('旅遊韓語會話馬上開口說 · Practice 考官結算', x, footerY + 26);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to export PNG blob'));
      },
      'image/png',
      1
    );
  });
}
