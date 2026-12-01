// Bilingual consultation report generation (TXT / JSON / printable HTML).

import { CATEGORIES, NODE_MAP } from './questions';
import { t } from './i18n';
import type { AnswerRec, RoomState } from './types';

interface Row {
  nodeId: string;
  cat: string;
  rec: AnswerRec;
}

function answeredRows(state: RoomState): Row[] {
  return state.path
    .filter((id) => state.answers[id]?.optionKey)
    .map((id) => ({ nodeId: id, cat: NODE_MAP[id]?.cat ?? '', rec: state.answers[id] }));
}

function optionOf(row: Row) {
  return NODE_MAP[row.nodeId]?.options.find((o) => o.key === row.rec.optionKey);
}

function classify(rows: Row[]) {
  const confirmed: Row[] = [];
  const unconfirmed: Row[] = [];
  const risks: Row[] = [];
  for (const r of rows) {
    const tone = optionOf(r)?.tone;
    if (tone === 'positive') confirmed.push(r);
    else if (tone === 'negative') risks.push(r);
    else unconfirmed.push(r);
  }
  return { confirmed, unconfirmed, risks };
}

const fmtTime = (ms: number) =>
  new Date(ms).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

function lineFor(row: Row, lang: 'zh' | 'ru'): string {
  const n = NODE_MAP[row.nodeId];
  const o = optionOf(row);
  const q = n ? (lang === 'zh' ? n.zh : n.ru) : row.nodeId;
  const a = o ? (lang === 'zh' ? o.zh : o.ru) : row.rec.optionKey;
  let s = `${q}\n  → ${a}`;
  if (row.rec.quote) s += `\n  ${lang === 'zh' ? '原话' : 'Цитата'}: ${row.rec.quote}`;
  if (row.rec.note) s += `\n  ${lang === 'zh' ? '备注' : 'Заметка'}: ${row.rec.note}`;
  return s;
}

export function buildReportTxt(state: RoomState): string {
  const rows = answeredRows(state);
  const { confirmed, unconfirmed, risks } = classify(rows);
  const date = fmtTime(state.createdAt);
  const L: string[] = [];
  const push = (...x: string[]) => L.push(...x);

  push('═══════════════════════════════════════════');
  push(`  ${t('reportTitle', 'zh')} / ${t('reportTitle', 'ru')}`);
  push('═══════════════════════════════════════════');
  push(`${t('reportDate', 'zh')}: ${date}   ${t('reportRoom', 'zh')}: ${state.roomId}   ${t('host', 'zh')}: ${state.hostName}`);
  push('');

  push(`── ${t('confirmed', 'zh')} / ${t('confirmed', 'ru')} ──`);
  if (!confirmed.length) push(`  (${t('noAnswersYet', 'zh')})`);
  for (const r of confirmed) {
    push(`• ${lineFor(r, 'zh')}`);
    push(`  ${lineFor(r, 'ru')}`);
  }
  push('');

  push(`── ${t('unconfirmed', 'zh')} / ${t('unconfirmed', 'ru')} ──`);
  if (!unconfirmed.length) push(`  (${t('noAnswersYet', 'zh')})`);
  for (const r of unconfirmed) {
    push(`• ${lineFor(r, 'zh')}`);
    push(`  ${lineFor(r, 'ru')}`);
  }
  push('');

  push(`── ${t('risks', 'zh')} / ${t('risks', 'ru')} ──`);
  if (!risks.length) push(`  (${t('noAnswersYet', 'zh')})`);
  for (const r of risks) {
    push(`• ${lineFor(r, 'zh')}`);
    push(`  ${lineFor(r, 'ru')}`);
  }
  push('');

  // Materials & actions: heuristics from answers + standard checklist
  push(`── ${t('materials', 'zh')} / ${t('materials', 'ru')} ──`);
  const matZh: string[] = [];
  const matRu: string[] = [];
  const ids = new Set(rows.map((r) => r.nodeId));
  if (ids.has('backgroundDocs') || ids.has('backgroundMatch')) {
    matZh.push('本科成绩单 + 课程描述（中英文，提前发招生办预审专业匹配）');
    matRu.push('Транскрипт + описание курсов (кит./англ., заранее на предпроверку)');
  }
  if (ids.has('graduationDocs') || ids.has('graduation')) {
    matZh.push('在读证明/预毕业证明（应届生）；毕业证+学位证入学前补交');
    matRu.push('Справка об обучении; диплом донести до зачисления');
  }
  if (ids.has('languageScore') || ids.has('language')) {
    matZh.push('雅思/托福成绩或英文授课证明');
    matRu.push('IELTS/TOEFL или справка об обучении на английском');
  }
  matZh.push('护照首页复印件、推荐信、个人陈述、证件照');
  matRu.push('Копия паспорта, рекомендации, мотивационное письмо, фото');
  for (let i = 0; i < matZh.length; i++) push(`  ☐ ${matZh[i]} / ${matRu[i]}`);
  push('');

  push(`── ${t('actions', 'zh')} / ${t('actions', 'ru')} ──`);
  const act: [string, string][] = [];
  const hasWritten = rows.some((r) => r.nodeId === 'written' && r.rec.optionKey !== 'refused');
  if (!hasWritten) act.push(['向招生办发送邮件书面确认今日全部答复', 'Направить письмо в приёмную комиссию для письменного подтверждения ответов']);
  if (unconfirmed.length)
    act.push([`就 ${unconfirmed.length} 项未确认事项发送书面追问`, `Отправить письменный запрос по ${unconfirmed.length} неподтверждённым пунктам`]);
  act.push(['等待/索取 2027 年正式招生简章并核对项目名称', 'Получить официальные правила 2027 и сверить название программы']);
  act.push(['按材料清单准备申请文件', 'Подготовить документы по списку']);
  for (const [zh, ru] of act) push(`  ☐ ${zh} / ${ru}`);
  push('');
  push('───────────────────────────────────────────');
  push(`${t('answeredBy', 'zh')}: ${state.hostName} + ${t('guest', 'zh')}   ${t('reportRoom', 'zh')}: ${state.roomId}`);
  return L.join('\n');
}

export function buildReportJson(state: RoomState) {
  const rows = answeredRows(state);
  const { confirmed, unconfirmed, risks } = classify(rows);
  const dump = (r: Row) => {
    const n = NODE_MAP[r.nodeId];
    const o = optionOf(r);
    return {
      nodeId: r.nodeId,
      category: r.cat,
      questionZh: n?.zh,
      questionRu: n?.ru,
      answerKey: r.rec.optionKey,
      answerZh: o?.zh,
      answerRu: o?.ru,
      tone: o?.tone,
      teacherQuote: r.rec.quote,
      note: r.rec.note,
      answeredBy: r.rec.answeredBy,
      answeredAt: new Date(r.rec.answeredAt).toISOString(),
      updatedAt: new Date(r.rec.updatedAt).toISOString(),
    };
  };
  return {
    roomId: state.roomId,
    host: state.hostName,
    createdAt: new Date(state.createdAt).toISOString(),
    generatedAt: new Date().toISOString(),
    finished: state.done,
    confirmed: confirmed.map(dump),
    unconfirmed: unconfirmed.map(dump),
    risks: risks.map(dump),
    categories: CATEGORIES,
  };
}

export function buildReportHtml(state: RoomState): string {
  const rows = answeredRows(state);
  const { confirmed, unconfirmed, risks } = classify(rows);
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
  const sec = (titleZh: string, titleRu: string, list: Row[], color: string) => `
    <h2 style="color:${color}">${titleZh} / ${titleRu}</h2>
    ${list.length ? '' : '<p class="muted">—</p>'}
    ${list
      .map((r) => {
        const n = NODE_MAP[r.nodeId];
        const o = optionOf(r);
        return `<div class="item">
        <div class="q">${esc(n?.zh ?? '')}<br><span class="ru">${esc(n?.ru ?? '')}</span></div>
        <div class="a">→ ${esc(o?.zh ?? '')}<br><span class="ru">→ ${esc(o?.ru ?? '')}</span></div>
        ${r.rec.quote ? `<div class="meta">原话/Цитата: ${esc(r.rec.quote)}</div>` : ''}
        ${r.rec.note ? `<div class="meta">备注/Заметка: ${esc(r.rec.note)}</div>` : ''}
        <div class="meta muted">${esc(r.rec.answeredBy)} · ${fmtTime(r.rec.answeredAt)}</div>
      </div>`;
      })
      .join('')}`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${t('reportTitle', 'zh')}</title>
<style>
body{font-family:-apple-system,"PingFang SC","Helvetica Neue",Arial,sans-serif;max-width:800px;margin:24px auto;padding:0 16px;color:#1a1a1a}
h1{font-size:22px}h2{font-size:17px;margin-top:28px;border-bottom:2px solid #eee;padding-bottom:6px}
.item{margin:12px 0;padding:10px 14px;border:1px solid #e5e5e5;border-radius:8px}
.q{font-weight:600}.a{margin-top:4px;color:#0a5}.ru{color:#555;font-size:13px}.meta{font-size:12px;color:#666;margin-top:4px}.muted{color:#999}
.head{font-size:13px;color:#666}
</style></head><body>
<h1>${t('reportTitle', 'zh')} / ${t('reportTitle', 'ru')}</h1>
<p class="head">${t('reportDate', 'zh')}: ${fmtTime(state.createdAt)} · ${t('reportRoom', 'zh')}: ${esc(state.roomId)} · ${t('host', 'zh')}: ${esc(state.hostName)}</p>
${sec(t('confirmed', 'zh'), t('confirmed', 'ru'), confirmed, '#0a7040')}
${sec(t('unconfirmed', 'zh'), t('unconfirmed', 'ru'), unconfirmed, '#a66a00')}
${sec(t('risks', 'zh'), t('risks', 'ru'), risks, '#b3261e')}
</body></html>`;
}

export function downloadFile(name: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
