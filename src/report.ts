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
  const byId = (id: string) => rows.find((r) => r.nodeId === id);
  if (byId('languageConfirm')) {
    matZh.push('HSK 4 证书；上海政法学院英文授课在读证明/成绩单');
    matRu.push('Сертификат HSK 4; справка SHUPL об обучении на английском + транскрипт');
  }
  if (byId('interviewPrep')?.rec.optionKey === 'presentation') {
    matZh.push('研究计划正式陈述（面试用）');
    matRu.push('Официальная презентация исследовательского плана (для интервью)');
  }
  if (byId('scholarshipUni')?.rec.optionKey === 'yes' || byId('scholarshipCoverage')) {
    matZh.push('奖学金申请材料（注意各项截止日期）');
    matRu.push('Документы на стипендии (следить за дедлайнами)');
  }
  matZh.push('护照首页复印件、推荐信、个人陈述、证件照');
  matRu.push('Копия паспорта, рекомендации, мотивационное письмо, фото');
  for (let i = 0; i < matZh.length; i++) push(`  ☐ ${matZh[i]} / ${matRu[i]}`);
  push('');

  push(`── ${t('actions', 'zh')} / ${t('actions', 'ru')} ──`);
  const act: [string, string][] = [];
  act.push(['书面确认今日答复（尤其签证风险与语言要求两项）', 'Письменно подтвердить ответы (особенно по визе и языковым требованиям)']);
  if (byId('brochures')?.rec.optionKey !== 'obtained') {
    act.push(['邮件索取全部项目简章（博士项目、其他英语授课硕士）', 'Запросить по почте брошюры всех программ (PhD и другие магистратуры на английском)']);
  }
  if (unconfirmed.length)
    act.push([`就 ${unconfirmed.length} 项未确认事项发送书面追问`, `Отправить письменный запрос по ${unconfirmed.length} неподтверждённым пунктам`]);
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
