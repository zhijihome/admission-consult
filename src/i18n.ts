import type { Lang } from './types';

const S = {
  appTitle: { zh: '留学招生咨询助手', ru: 'Помощник по поступлению' },
  appSub: { zh: '国际经济贸易法律硕士 · 现场咨询记录', ru: 'LLM по международному экономическому праву · консультация' },
  chooseLang: { zh: '界面语言 / Язык', ru: 'Язык / 界面语言' },
  createRoom: { zh: '创建咨询房间（主持人）', ru: 'Создать комнату (ведущий)' },
  joinRoom: { zh: '加入房间（参与者）', ru: 'Войти в комнату (участник)' },
  soloMode: { zh: '单机使用（不同步）', ru: 'Локальный режим (без синхронизации)' },
  resumeRoom: { zh: '继续上次咨询', ru: 'Продолжить прошлую сессию' },
  yourName: { zh: '你的名字', ru: 'Ваше имя' },
  roomCode: { zh: '房间码', ru: 'Код комнаты' },
  enterCode: { zh: '输入房间码', ru: 'Введите код комнаты' },
  inviteLink: { zh: '邀请链接', ru: 'Ссылка-приглашение' },
  copy: { zh: '复制', ru: 'Копировать' },
  copied: { zh: '已复制', ru: 'Скопировано' },
  shareQr: { zh: '请对方用手机相机扫码加入', ru: 'Отсканируйте QR камерой телефона' },
  start: { zh: '开始', ru: 'Начать' },
  join: { zh: '加入', ru: 'Войти' },
  back: { zh: '上一题', ru: 'Назад' },
  next: { zh: '下一题', ru: 'Вперёд' },
  history: { zh: '历史记录', ru: 'История' },
  report: { zh: '咨询报告', ru: 'Отчёт' },
  exportTxt: { zh: '导出 TXT', ru: 'Экспорт TXT' },
  exportJson: { zh: '导出 JSON', ru: 'Экспорт JSON' },
  exportPdf: { zh: '打印 / 存为 PDF', ru: 'Печать / PDF' },
  teacherQuote: { zh: '老师原话', ru: 'Слова сотрудника дословно' },
  teacherQuotePh: { zh: '尽量逐字记录招生老师的答复…', ru: 'Записывайте ответ сотрудника дословно…' },
  note: { zh: '补充备注', ru: 'Заметка' },
  notePh: { zh: '补充说明、待办事项、材料清单…', ru: 'Пояснения, задачи, списки документов…' },
  answeredBy: { zh: '记录人', ru: 'Кто записал' },
  waitingHost: { zh: '等待主持人回答…', ru: 'Ожидание ответа ведущего…' },
  question: { zh: '问题', ru: 'Вопрос' },
  hint: { zh: '提问提示', ru: 'Подсказка' },
  progress: { zh: '进度', ru: 'Прогресс' },
  statusConnecting: { zh: '连接中…', ru: 'Подключение…' },
  statusOpen: { zh: '已同步', ru: 'Синхронизировано' },
  statusDegraded: { zh: '连接不稳定', ru: 'Соединение нестабильно' },
  statusNoHost: { zh: '等待主持人上线…', ru: 'Ожидание ведущего…' },
  statusSolo: { zh: '单机模式', ru: 'Локальный режим' },
  statusOffline: { zh: '离线', ru: 'Офлайн' },
  host: { zh: '主持人', ru: 'Ведущий' },
  guest: { zh: '参与者', ru: 'Участник' },
  me: { zh: '我', ru: 'Я' },
  finish: { zh: '结束咨询', ru: 'Завершить' },
  reopen: { zh: '继续咨询', ru: 'Продолжить' },
  finished: { zh: '咨询已完成', ru: 'Консультация завершена' },
  deleteRoom: { zh: '删除房间和记录', ru: 'Удалить комнату и записи' },
  deleteConfirm: { zh: '确定删除？所有设备的记录都会清除。', ru: 'Удалить? Записи будут стёрты на всех устройствах.' },
  roomDeleted: { zh: '房间已被主持人删除', ru: 'Комната удалена ведущим' },
  leave: { zh: '退出房间', ru: 'Выйти' },
  members: { zh: '在线成员', ru: 'Участники онлайн' },
  confirmed: { zh: '已确认事项', ru: 'Подтверждено' },
  unconfirmed: { zh: '尚未确认事项', ru: 'Не подтверждено' },
  risks: { zh: '申请风险', ru: 'Риски' },
  materials: { zh: '需要准备的材料', ru: 'Нужные документы' },
  actions: { zh: '下一步行动', ru: 'Следующие шаги' },
  unanswered: { zh: '未作答', ru: 'Без ответа' },
  current: { zh: '当前', ru: 'Текущий' },
  noAnswersYet: { zh: '尚无记录', ru: 'Записей пока нет' },
  nodeOf: { zh: '第 {n} 题', ru: 'Вопрос {n}' },
  scanToJoin: { zh: '扫码加入', ru: 'Сканировать для входа' },
  installTip: {
    zh: 'iPhone：Safari 打开 → 分享 → 添加到主屏幕',
    ru: 'iPhone: Safari → Поделиться → На экран «Домой»',
  },
  changeAnswerWarn: { zh: '修改此答案将清除与新路径冲突的后续回答', ru: 'Смена ответа удалит ответы, несовместимые с новой веткой' },
  languageNote: { zh: '本机语言（不影响对方）', ru: 'Язык этого устройства (не влияет на другого)' },
  reportTitle: { zh: '招生咨询报告', ru: 'Отчёт о консультации' },
  reportDate: { zh: '日期', ru: 'Дата' },
  reportRoom: { zh: '房间', ru: 'Комната' },
  selectedAnswer: { zh: '所选答复', ru: 'Выбранный ответ' },
  online: { zh: '在线', ru: 'Онлайн' },
  offlineBanner: { zh: '当前离线，修改将在恢复后同步', ru: 'Офлайн: изменения синхронизируются позже' },
  enterNameFirst: { zh: '请先输入名字', ru: 'Сначала введите имя' },
  codeHint: { zh: '6 位房间码，主持人屏幕上可见', ru: '6-значный код с экрана ведущего' },
  inviteManually: { zh: '或手动输入邀请码', ru: 'Или введите код вручную' },
  continueSolo: { zh: '也可以先单机开始', ru: 'Или начните локально' },
  waitJoin: { zh: '正在连接房间', ru: 'Подключаемся к комнате' },
  secretNote: { zh: '邀请链接含密钥，请整段分享', ru: 'Ссылка содержит ключ — отправляйте целиком' },
  yes: { zh: '是', ru: 'Да' },
  no: { zh: '否', ru: 'Нет' },
  edit: { zh: '修改', ru: 'Изменить' },
  view: { zh: '查看', ru: 'Смотреть' },
  close: { zh: '关闭', ru: 'Закрыть' },
  newConsult: { zh: '新建咨询', ru: 'Новая консультация' },
  hostControls: { zh: '主持人控制问题跳转和答案选择', ru: 'Ведущий выбирает ответы и управляет переходами' },
  guestCanNote: { zh: '您可以填写老师原话和补充备注', ru: 'Вы можете заполнять цитаты и заметки' },
  doneTitle: { zh: '咨询完成', ru: 'Консультация завершена' },
  doneSub: { zh: '导出报告并与对方确认重要答复', ru: 'Экспортируйте отчёт и сверьте важные ответы' },
} as const;

export type StringKey = keyof typeof S;

export function t(key: StringKey, lang: Lang, vars?: Record<string, string | number>): string {
  let s: string = S[key][lang];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}

export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem('ac-lang');
    if (saved === 'ru' || saved === 'zh') return saved;
  } catch {
    /* noop */
  }
  return navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'zh';
}
