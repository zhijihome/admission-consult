// 13-node bilingual question bank (zh / ru) with branching map.
// Content replaced per user-provided document (Пустой 5.docx):
// questions about ECUPL admission for an English-taught bachelor student at SHUPL.
// Russian translation added to match the app's bilingual requirement.

export type Tone = 'positive' | 'negative' | 'uncertain' | 'neutral';

export interface QOption {
  key: string;
  zh: string;
  ru: string;
  next: string; // node id or 'complete'
  tone: Tone;
}

export interface QNode {
  id: string;
  cat: string;
  zh: string;
  ru: string;
  hintZh: string;
  hintRu: string;
  options: QOption[];
}

export const START_NODE = 'scholarshipUni';
export const END_NODE = 'complete';

export const NODES: QNode[] = [
  // ── 奖学金与经济支持 ──────────────────────────────
  {
    id: 'scholarshipUni',
    cat: 'funding',
    zh: '除了中国政府奖学金（CSC）和上海市政府奖学金之外，华东政法大学是否为国际学生提供学校专属（内部）奖学金？如果有，请提供完整详情、申请要求和截止日期。',
    ru: 'Помимо стипендии правительства КНР (CSC) и стипендии правительства Шанхая, есть ли в университете внутренние стипендии для иностранных студентов? Если да — условия, требования и дедлайны.',
    hintZh: '记录奖学金名称、金额、申请条件、截止日期；请老师写在原话栏。',
    hintRu: 'Запишите название стипендии, сумму, условия и дедлайн в поле цитаты.',
    options: [
      { key: 'yes', zh: '有校级奖学金（详情记入原话）', ru: 'Да, есть (детали в цитате)', next: 'scholarshipMasters', tone: 'positive' },
      { key: 'no', zh: '没有校级奖学金', ru: 'Нет внутренних стипендий', next: 'scholarshipMasters', tone: 'negative' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'scholarshipMasters', tone: 'uncertain' },
    ],
  },
  {
    id: 'scholarshipMasters',
    cat: 'funding',
    zh: '这些奖学金（CSC、上海市政府奖学金或任何内部奖学金）是否同时面向硕士研究生和博士研究生？',
    ru: 'Доступны ли эти стипендии (CSC, стипендия Шанхая, внутренние) студентам магистратуры, а не только докторантуры?',
    hintZh: '逐项确认每类奖学金覆盖硕士还是仅限博士。',
    hintRu: 'По каждой стипендии уточните: для магистратуры тоже или только для PhD.',
    options: [
      { key: 'yes', zh: '硕士生也可以申请', ru: 'Да, магистранты тоже могут', next: 'scholarshipCoverage', tone: 'positive' },
      { key: 'phdOnly', zh: '仅限博士生', ru: 'Только для докторантуры', next: 'scholarshipCoverage', tone: 'negative' },
      { key: 'partial', zh: '部分面向硕士（记入备注）', ru: 'Частично (уточнить в заметке)', next: 'scholarshipCoverage', tone: 'neutral' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'scholarshipCoverage', tone: 'uncertain' },
    ],
  },
  {
    id: 'scholarshipCoverage',
    cat: 'funding',
    zh: '全额上海市政府奖学金具体涵盖哪些内容（学费、住宿费、保险费）？每月生活津贴的确切金额是多少？',
    ru: 'Что именно покрывает полная стипендия правительства Шанхая (обучение, общежитие, страховка)? Какова точная сумма ежемесячной выплаты на проживание?',
    hintZh: '逐项记录：学费全免/部分、宿舍是否包含、保险费、每月津贴金额（人民币）。',
    hintRu: 'Записать по пунктам: обучение полностью/частично, общежитие, страховка, сумма выплаты в месяц (юани).',
    options: [
      { key: 'details', zh: '得到具体范围和金额（记入原话）', ru: 'Получены суммы и покрытие (в цитате)', next: 'interviewFormat', tone: 'positive' },
      { key: 'partial', zh: '只得到部分信息', ru: 'Только часть информации', next: 'interviewFormat', tone: 'neutral' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'interviewFormat', tone: 'uncertain' },
    ],
  },

  // ── 面试与选拔流程 ──────────────────────────────
  {
    id: 'interviewFormat',
    cat: 'interview',
    zh: '入学/奖学金评选是否会有面试？如果有，面试将通过线上、电话还是现场进行？',
    ru: 'Будет ли собеседование при поступлении/отборе на стипендию? Если да — онлайн, по телефону или очно?',
    hintZh: '确认是否有面试、形式（线上/电话/现场）、大概时间。',
    hintRu: 'Уточнить: есть ли собеседование, формат (онлайн/телефон/очно), примерное время.',
    options: [
      { key: 'online', zh: '有面试，线上进行', ru: 'Да, онлайн', next: 'interviewPrep', tone: 'positive' },
      { key: 'inperson', zh: '有面试，现场/电话', ru: 'Да, очно/по телефону', next: 'interviewPrep', tone: 'positive' },
      { key: 'none', zh: '没有面试', ru: 'Собеседования нет', next: 'supervisor', tone: 'neutral' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'interviewPrep', tone: 'uncertain' },
    ],
  },
  {
    id: 'interviewPrep',
    cat: 'interview',
    zh: '面试通常会问哪些类型的问题？是否有必要准备一份关于研究计划的正式陈述？',
    ru: 'Какие вопросы обычно задают на собеседовании? Нужно ли готовить официальную презентацию исследовательского плана?',
    hintZh: '记录常考问题类型；确认是否需要正式的研究计划陈述。',
    hintRu: 'Записать типы вопросов; нужна ли формальная презентация плана исследования.',
    options: [
      { key: 'typical', zh: '记录了常考问题（记入原话）', ru: 'Типы вопросов записаны (в цитате)', next: 'supervisor', tone: 'positive' },
      { key: 'presentation', zh: '需要准备正式陈述', ru: 'Нужна официальная презентация', next: 'supervisor', tone: 'neutral' },
      { key: 'noPrep', zh: '不需要特别准备', ru: 'Специальной подготовки не нужно', next: 'supervisor', tone: 'positive' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'supervisor', tone: 'uncertain' },
    ],
  },
  {
    id: 'supervisor',
    cat: 'interview',
    zh: '是否应该在申请前联系潜在的博士导师，还是导师在录取后才会分配？',
    ru: 'Нужно ли заранее связаться с потенциальным научным руководителем для PhD, или руководителя назначают после зачисления?',
    hintZh: '如果申请硕士也适用同样问题：导师制度如何运作。',
    hintRu: 'Если поступаете в магистратуру, тот же вопрос: как работает система руководителей.',
    options: [
      { key: 'before', zh: '建议申请前联系导师', ru: 'Советуют связаться заранее', next: 'brochures', tone: 'neutral' },
      { key: 'assigned', zh: '录取后统一分配', ru: 'Назначают после зачисления', next: 'brochures', tone: 'positive' },
      { key: 'na', zh: '硕士项目不涉及导师', ru: 'Для магистратуры неактуально', next: 'brochures', tone: 'neutral' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'brochures', tone: 'uncertain' },
    ],
  },

  // ── 学术要求与课业负担 ──────────────────────────────
  {
    id: 'brochures',
    cat: 'academic',
    zh: '我目前只有2年制硕士项目（国际经济法）的简章。能否提供所有其他项目的详细简章（尤其是博士项目和其他英语授课硕士项目）？',
    ru: 'У меня есть брошюра только по двухгодичной магистратуре (международное экономическое право). Можно получить подробные брошюры по остальным программам (особенно докторантура и другие магистратуры на английском)?',
    hintZh: '记录获取方式：现场给、官网链接、邮件发送；写下项目名称清单。',
    hintRu: 'Записать способ получения: на месте, ссылка, по почте; перечислить названия программ.',
    options: [
      { key: 'obtained', zh: '拿到/答应发送（记录方式）', ru: 'Получены/обещали прислать', next: 'visaDuration', tone: 'positive' },
      { key: 'partial', zh: '只拿到部分项目', ru: 'Только часть программ', next: 'visaDuration', tone: 'neutral' },
      { key: 'refused', zh: '无法提供', ru: 'Не предоставили', next: 'visaDuration', tone: 'negative' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'visaDuration', tone: 'uncertain' },
    ],
  },
  {
    id: 'visaDuration',
    cat: 'academic',
    zh: '1年制硕士项目（国际贸易/公共管理）的时长是否足以申请中国的毕业后工作签证？是否会因为学制太短而存在签证问题的风险？',
    ru: 'Достаточно ли одногодичной магистратуры (международная торговля/госуправление) для получения рабочей визы после учёбы в Китае? Есть ли риск проблем с визой из-за короткого срока?',
    hintZh: '关键风险问题：请老师明确答复，最好要求书面确认或官方依据。',
    hintRu: 'Ключевой вопрос риска: попросите чёткий ответ, лучше письменно или со ссылкой на правила.',
    options: [
      { key: 'ok', zh: '可以申请毕业后工作签证', ru: 'Рабочая виза после учёбы возможна', next: 'phdDuration', tone: 'positive' },
      { key: 'risk', zh: '存在签证问题风险', ru: 'Есть риск проблем с визой', next: 'phdDuration', tone: 'negative' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'phdDuration', tone: 'uncertain' },
    ],
  },
  {
    id: 'phdDuration',
    cat: 'academic',
    zh: '博士项目的标准学制是多长？是否可以提前毕业（例如在标准3-4年之前）？',
    ru: 'Каков стандартный срок докторантуры? Возможно ли досрочное окончание (раньше стандартных 3-4 лет)?',
    hintZh: '记录标准学制年数，以及提前毕业的条件。',
    hintRu: 'Записать стандартный срок и условия досрочного окончания.',
    options: [
      { key: 'early', zh: '可以提前毕业（记录条件）', ru: 'Досрочно возможно (условия в цитате)', next: 'languageConfirm', tone: 'positive' },
      { key: 'standard', zh: '标准学制，不能提前', ru: 'Стандартный срок, досрочно нельзя', next: 'languageConfirm', tone: 'neutral' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'languageConfirm', tone: 'uncertain' },
    ],
  },
  {
    id: 'languageConfirm',
    cat: 'academic',
    zh: '我在上海政法学院就读英语授课本科项目。我的理解是：因为当前学位是英文授课，我只需通过你们的英语面试，不需要提供单独的英语证书（雅思/托福），对吗？（我会按要求提供HSK 4）',
    ru: 'Я учусь на англоязычном бакалавриате в SHUPL. Правильно ли я понимаю: поскольку обучение на английском, достаточно пройти ваше собеседование по английскому, а отдельный сертификат (IELTS/TOEFL) не нужен? (HSK 4 я предоставлю)',
    hintZh: '必须得到明确的是/否；确认HSK 4是否满足要求、英语面试的形式。',
    hintRu: 'Нужен чёткий да/нет; уточнить, достаточно ли HSK 4 и как проходит собеседование по английскому.',
    options: [
      { key: 'yes', zh: '确认：面试即可，无需雅思托福', ru: 'Подтверждено: достаточно собеседования', next: 'internshipCredit', tone: 'positive' },
      { key: 'test', zh: '仍需提交雅思/托福成绩', ru: 'IELTS/TOEFL всё же обязательны', next: 'internshipCredit', tone: 'negative' },
      { key: 'hskIssue', zh: 'HSK 4 不够/有其他语言要求', ru: 'HSK 4 недостаточно / другие требования', next: 'internshipCredit', tone: 'negative' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'internshipCredit', tone: 'uncertain' },
    ],
  },
  {
    id: 'internshipCredit',
    cat: 'academic',
    zh: '1年制硕士项目要求实习/实践。学生如何在仅一年的学习中完成该实习？之前的职业经历（或本科期间完成的实习）能否折算抵充该要求？',
    ru: 'В одногодичной магистратуре обязательна практика/стажировка. Как студенты успевают её за один год? Можно ли зачесть прежний профессиональный опыт (или стажировки времён бакалавриата)?',
    hintZh: '两个问题都要答案：实习怎么安排 + 既往经历能否折算。',
    hintRu: 'Нужны два ответа: как организована практика и засчитывается ли прежний опыт.',
    options: [
      { key: 'yes', zh: '可以折算既往经历', ru: 'Прежний опыт засчитывается', next: 'classIntegration', tone: 'positive' },
      { key: 'arranged', zh: '学校统一安排，一年内可完成', ru: 'Вуз организует, успевают за год', next: 'classIntegration', tone: 'neutral' },
      { key: 'no', zh: '不能折算，必须新做实习', ru: 'Не засчитывается, нужна новая практика', next: 'classIntegration', tone: 'negative' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'classIntegration', tone: 'uncertain' },
    ],
  },

  // ── 学生生活与环境 ──────────────────────────────
  {
    id: 'classIntegration',
    cat: 'studentlife',
    zh: '国际学生是否会与中国学生在同一班级一起学习，还是国际学生被安排在单独的班级？',
    ru: 'Иностранные студенты учатся в одних группах с китайскими студентами или в отдельных группах?',
    hintZh: '问清英文授课项目的编班方式，以及是否有中外学生混合课程。',
    hintRu: 'Уточнить формирование групп в англоязычных программах и есть ли смешанные курсы.',
    options: [
      { key: 'same', zh: '中外学生同班上课', ru: 'Вместе с китайскими студентами', next: 'careerSupport', tone: 'positive' },
      { key: 'separate', zh: '国际学生单独编班', ru: 'Отдельные группы для иностранцев', next: 'careerSupport', tone: 'neutral' },
      { key: 'mixed', zh: '部分课程混合', ru: 'Часть курсов смешанная', next: 'careerSupport', tone: 'neutral' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'careerSupport', tone: 'uncertain' },
    ],
  },

  // ── 职业前景 ──────────────────────────────
  {
    id: 'careerSupport',
    cat: 'career',
    zh: '学校是否为国际学生专门提供职业支持、招聘会或社交机会？',
    ru: 'Предоставляет ли университет иностранным студентам карьерную поддержку, ярмарки вакансий или нетворкинг?',
    hintZh: '记录具体服务：就业指导中心、招聘会频率、校友网络、实习推荐。',
    hintRu: 'Записать конкретику: карьерный центр, частота ярмарок, связи выпускников, рекомендации на практику.',
    options: [
      { key: 'yes', zh: '有专门支持（记入原话）', ru: 'Да, есть (детали в цитате)', next: 'complete', tone: 'positive' },
      { key: 'general', zh: '只有通用就业服务', ru: 'Только общие сервисы', next: 'complete', tone: 'neutral' },
      { key: 'no', zh: '没有', ru: 'Нет', next: 'complete', tone: 'negative' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'complete', tone: 'uncertain' },
    ],
  },
];

export const NODE_MAP: Record<string, QNode> = Object.fromEntries(NODES.map((n) => [n.id, n]));

export const CATEGORIES: Record<string, { zh: string; ru: string }> = {
  funding: { zh: '奖学金与经济支持', ru: 'Стипендии и финансы' },
  interview: { zh: '面试与选拔流程', ru: 'Собеседование и отбор' },
  academic: { zh: '学术要求与课业', ru: 'Учёба и требования' },
  studentlife: { zh: '学生生活与环境', ru: 'Студенческая жизнь' },
  career: { zh: '职业前景', ru: 'Карьера' },
};
