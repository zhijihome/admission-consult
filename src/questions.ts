// 27-node bilingual question bank (zh / ru) with branching map.
// Every node: id, category, question (zh+ru), asking hint (zh+ru), options with next-node ids.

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
  cat: string; // category key for report grouping
  zh: string;
  ru: string;
  hintZh: string;
  hintRu: string;
  options: QOption[];
}

export const START_NODE = 'identity';
export const END_NODE = 'complete';

export const NODES: QNode[] = [
  {
    id: 'identity',
    cat: 'program',
    zh: '请问这个项目的正式名称是什么？是一年制的 YES CHINA 国际经济贸易法律硕士（LLM）项目吗？',
    ru: 'Каково официальное название программы? Это одногодичная программа YES CHINA LLM по международному экономическому праву?',
    hintZh: '先请老师说出招生简章上的正式项目名称、学制、学位类型，确认是否为一年制英文授课 LLM。',
    hintRu: 'Сначала попросите назвать официальное название программы по правилам приёма, срок обучения и тип степени. Уточните, одногодичная ли это программа на английском.',
    options: [
      { key: 'same', zh: '确认为一年制 YES CHINA LLM', ru: 'Подтверждено: одногодичная YES CHINA LLM', next: 'intake', tone: 'positive' },
      { key: 'different', zh: '是其他名称/其他项目', ru: 'Название другое / другая программа', next: 'identityDocs', tone: 'negative' },
      { key: 'unclear', zh: '未能得到明确答复', ru: 'Чёткого ответа не получено', next: 'identityDocs', tone: 'uncertain' },
    ],
  },
  {
    id: 'identityDocs',
    cat: 'program',
    zh: '能否提供这个项目的正式招生简章、官网链接或纸质介绍？我们想核对项目的正式名称。',
    ru: 'Можно ли получить официальные правила приёма, ссылку на сайт или буклет программы? Мы хотим сверить официальное название.',
    hintZh: '请老师出示纸质简章、学校官网页面或招生系统截图，并记录项目全名、英文名称和项目代码。',
    hintRu: 'Попросите показать буклет, страницу на сайте вуза или скриншот системы приёма. Запишите полное китайское и английское название и код программы.',
    options: [
      { key: 'obtained', zh: '已拿到简章/链接（在原话中记录名称）', ru: 'Получены правила/ссылка (название записано)', next: 'intake', tone: 'positive' },
      { key: 'later', zh: '答应稍后通过邮件/微信发送', ru: 'Обещали прислать по почте/WeChat', next: 'intake', tone: 'neutral' },
      { key: 'refused', zh: '现场无法提供正式材料', ru: 'Документы на месте не предоставили', next: 'intake', tone: 'uncertain' },
      { key: 'unknown', zh: '其他情况（在备注中说明）', ru: 'Другое (описать в заметке)', next: 'intake', tone: 'uncertain' },
    ],
  },
  {
    id: 'intake',
    cat: 'admission',
    zh: '这个项目 2027 年是否招生？是否接受俄罗斯公民申请？',
    ru: 'Принимает ли программа студентов в 2027 году? Могут ли поступать граждане России?',
    hintZh: '明确问 2027 年秋季入学是否有招生计划，以及俄罗斯国籍申请者是否可以报名。',
    hintRu: 'Чётко спросите: есть ли набор на осень 2027 года и могут ли подавать документы граждане России.',
    options: [
      { key: 'yes', zh: '招生，接受俄罗斯学生', ru: 'Да, набор есть, граждан России принимают', next: 'work', tone: 'positive' },
      { key: 'pending', zh: '计划招生但尚未正式公布', ru: 'Набор планируется, но официально не объявлен', next: 'intakeTiming', tone: 'uncertain' },
      { key: 'unknown', zh: '老师也不确定', ru: 'Сотрудник не уверен', next: 'intakeTiming', tone: 'uncertain' },
      { key: 'no', zh: '2027 年不招 / 不收俄罗斯学生', ru: 'В 2027 не набирают / россиян не принимают', next: 'alternative', tone: 'negative' },
    ],
  },
  {
    id: 'intakeTiming',
    cat: 'admission',
    zh: '2027 年的招生简章大概什么时候发布？在简章发布前能否先做资格预审？',
    ru: 'Когда примерно опубликуют правила приёма на 2027 год? Можно ли до публикации пройти предварительную проверку документов?',
    hintZh: '记录老师给出的时间点或月份，以及是否可以先发材料给招生办预审。',
    hintRu: 'Запишите названный срок или месяц и можно ли заранее отправить документы в приёмную комиссию на предварительную проверку.',
    options: [
      { key: 'date', zh: '给出了具体发布时间', ru: 'Назван конкретный срок публикации', next: 'work', tone: 'positive' },
      { key: 'planned', zh: '有大致计划但没确定日期', ru: 'Есть примерный план без точной даты', next: 'work', tone: 'neutral' },
      { key: 'unknown', zh: '时间完全不确定', ru: 'Срок совсем не определён', next: 'work', tone: 'uncertain' },
      { key: 'no', zh: '明确答复 2027 年不招生', ru: 'Сказано, что набора в 2027 не будет', next: 'alternative', tone: 'negative' },
    ],
  },
  {
    id: 'work',
    cat: 'requirements',
    zh: '项目要求三年工作经验，这对所有申请者都是硬性条件吗？自费生也必须具备吗？',
    ru: 'Программа требует три года опыта работы. Это обязательное условие для всех, включая платное обучение?',
    hintZh: '重点确认：三年工作经验是录取硬性条件，还是只对奖学金申请有要求。',
    hintRu: 'Важно уточнить: три года опыта — жёсткое требование для поступления или только для стипендии.',
    options: [
      { key: 'all', zh: '所有人都必须具备三年经验', ru: 'Обязательно для всех поступающих', next: 'workSelf', tone: 'negative' },
      { key: 'scholarship', zh: '只有申请奖学金才需要', ru: 'Требуется только для стипендии', next: 'background', tone: 'positive' },
      { key: 'none', zh: '工作经验不是硬性要求', ru: 'Опыт работы не является жёстким требованием', next: 'background', tone: 'positive' },
      { key: 'unknown', zh: '老师不确定 / 说法模糊', ru: 'Сотрудник не уверен / ответ расплывчатый', next: 'workSelf', tone: 'uncertain' },
    ],
  },
  {
    id: 'workSelf',
    cat: 'requirements',
    zh: '如果没有三年工作经验，能否以自费方式申请这个项目？',
    ru: 'Если нет трёх лет опыта, можно ли поступить на платной основе?',
    hintZh: '直接问：自费（non-scholarship）申请是否仍要求工作经验。',
    hintRu: 'Прямо спросите: требуется ли опыт работы при поступлении на платной основе (без стипендии).',
    options: [
      { key: 'yes', zh: '可以，自费不需要三年经验', ru: 'Да, на платной основе опыт не нужен', next: 'background', tone: 'positive' },
      { key: 'no', zh: '不可以，自费也要求三年经验', ru: 'Нет, опыт обязателен и для платной основы', next: 'alternative', tone: 'negative' },
      { key: 'case', zh: '个案审核，要看具体材料', ru: 'Рассматривается индивидуально', next: 'workEvidence', tone: 'uncertain' },
      { key: 'unknown', zh: '没有得到明确答复', ru: 'Чёткого ответа нет', next: 'workEvidence', tone: 'uncertain' },
    ],
  },
  {
    id: 'workEvidence',
    cat: 'requirements',
    zh: '实习、科研、创业或其他经历能否替代三年正式工作经验？',
    ru: 'Могут ли стажировки, научная работа, собственный бизнес или другой опыт заменить три года формальной работы?',
    hintZh: '问清楚哪些经历可以被认定为工作经验：实习、兼职、科研助理、创业项目等。',
    hintRu: 'Уточните, какой опыт засчитывается: стажировки, частичная занятость, ассистентура по науке, собственный проект.',
    options: [
      { key: 'yes', zh: '可以替代（记录认可的经历类型）', ru: 'Да, засчитывается (записать какой опыт)', next: 'background', tone: 'positive' },
      { key: 'case', zh: '需要个案评估', ru: 'Нужна индивидуальная оценка', next: 'background', tone: 'neutral' },
      { key: 'formal', zh: '必须是正式全职工作经历', ru: 'Нужна только официальная полная занятость', next: 'alternative', tone: 'negative' },
      { key: 'unknown', zh: '未确认', ru: 'Не подтверждено', next: 'written', tone: 'uncertain' },
    ],
  },
  {
    id: 'background',
    cat: 'requirements',
    zh: '本科是电子商务专业，可以申请这个法律硕士项目吗？是否要求法学本科背景？',
    ru: 'Можно ли поступить на эту магистратуру по праву с бакалавриатом по электронной коммерции? Требуется ли юридическое образование?',
    hintZh: '问清本科专业限制：是否接受任何本科、只限法学、还是限定"相关专业"。',
    hintRu: 'Уточните ограничения по специальности бакалавриата: принимают с любой, только юридической или «смежной».',
    options: [
      { key: 'yes', zh: '可以，不限本科专业', ru: 'Да, специальность бакалавриата не ограничена', next: 'graduation', tone: 'positive' },
      { key: 'law', zh: '只接受法学本科背景', ru: 'Принимают только с юридическим бакалавриатом', next: 'alternative', tone: 'negative' },
      { key: 'related', zh: '需要是"相关专业"，需进一步确认', ru: 'Нужна «смежная специальность», надо уточнить', next: 'backgroundMatch', tone: 'uncertain' },
      { key: 'unknown', zh: '老师不确定，建议问招生办', ru: 'Сотрудник не уверен, советует приёмную комиссию', next: 'backgroundMatch', tone: 'uncertain' },
    ],
  },
  {
    id: 'backgroundMatch',
    cat: 'requirements',
    zh: '电子商务专业是否属于这个项目认可的"相关专业"范围？',
    ru: 'Считается ли электронная коммерция «смежной специальностью», подходящей для этой программы?',
    hintZh: '请老师明确电子商务/管理学/经济学类本科是否在认可专业目录内。',
    hintRu: 'Попросите прямо подтвердить, входит ли электронная коммерция / менеджмент / экономика в перечень подходящих специальностей.',
    options: [
      { key: 'yes', zh: '属于认可的相关专业', ru: 'Да, входит в перечень подходящих', next: 'graduation', tone: 'positive' },
      { key: 'no', zh: '不属于相关专业', ru: 'Нет, не считается смежной', next: 'alternative', tone: 'negative' },
      { key: 'review', zh: '需要看课程描述/成绩单个案评估', ru: 'Нужна оценка по транскрипту и описанию курсов', next: 'backgroundDocs', tone: 'uncertain' },
      { key: 'unknown', zh: '未能确认', ru: 'Не удалось подтвердить', next: 'backgroundDocs', tone: 'uncertain' },
    ],
  },
  {
    id: 'backgroundDocs',
    cat: 'requirements',
    zh: '能否提前把成绩单和课程描述发给招生办，请他们预审专业是否符合要求？',
    ru: 'Можно ли заранее отправить транскрипт и описание курсов в приёмную комиссию для проверки соответствия специальности?',
    hintZh: '争取拿到招生办邮箱或微信，询问预审所需材料和时间。',
    hintRu: 'Постарайтесь получить email или WeChat приёмной комиссии и спросите, что нужно для предварительной проверки.',
    options: [
      { key: 'yes', zh: '可以预审（记录提交方式）', ru: 'Да, можно (записать как отправить)', next: 'graduation', tone: 'positive' },
      { key: 'formal', zh: '只能在正式申请系统中审核', ru: 'Проверка только через официальную подачу', next: 'graduation', tone: 'neutral' },
      { key: 'no', zh: '不提供预审', ru: 'Предварительной проверки нет', next: 'graduation', tone: 'neutral' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'written', tone: 'uncertain' },
    ],
  },
  {
    id: 'alternative',
    cat: 'alternative',
    zh: '如果这个一年制项目不合适，两年制的 JURIS MASTER（法律硕士）项目接受国际学生和非法律本科背景吗？',
    ru: 'Если одногодичная программа не подходит, принимает ли двухгодичная JURIS MASTER иностранцев без юридического бакалавриата?',
    hintZh: '询问替代方案：两年制 JURIS MASTER 或 JM（法律硕士）是否对国际生开放、是否限本科背景。',
    hintRu: 'Спросите про альтернативу: открыт ли двухгодичный JURIS MASTER для иностранцев и есть ли ограничение по бакалавриату.',
    options: [
      { key: 'yes', zh: '接受，可以作为替代方案', ru: 'Да, принимает — подходит как замена', next: 'graduation', tone: 'positive' },
      { key: 'no', zh: '不接受国际学生/非法律背景', ru: 'Нет, иностранцев без юр. образования не берут', next: 'alternativeDetail', tone: 'negative' },
      { key: 'unknown', zh: '未确认', ru: 'Не подтверждено', next: 'alternativeDetail', tone: 'uncertain' },
    ],
  },
  {
    id: 'alternativeDetail',
    cat: 'alternative',
    zh: '是否有预科项目、补修课程或其他可以衔接的硕士项目？',
    ru: 'Есть ли подготовительные курсы, программы довузовской подготовки или другая магистратура, к которой можно перейти?',
    hintZh: '问是否有 foundation/预科、汉语进修、或其他学院的相关硕士项目可选。',
    hintRu: 'Спросите о подготовительном году, языковых курсах или других магистратурах в других школах университета.',
    options: [
      { key: 'yes', zh: '有替代路径（记录详情）', ru: 'Есть альтернативный путь (записать)', next: 'graduation', tone: 'positive' },
      { key: 'other', zh: '推荐了其他学院/项目', ru: 'Предложили другую школу/программу', next: 'graduation', tone: 'neutral' },
      { key: 'no', zh: '没有任何替代路径', ru: 'Альтернатив нет', next: 'written', tone: 'negative' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'written', tone: 'uncertain' },
    ],
  },
  {
    id: 'graduation',
    cat: 'documents',
    zh: '2027 年应届毕业、申请时还没有拿到毕业证，可以先申请、入学前补交毕业证和学位证吗？',
    ru: 'Студентка выпускается в 2027 году и на момент подачи ещё не получит диплом. Можно ли подать документы сейчас, а диплом бакалавра донести перед зачислением?',
    hintZh: '问清是否接受"预毕业证明/在读证明"先申请，入学时补交双证。',
    hintRu: 'Уточните, принимают ли справку об обучении/преддипломную справку с последующей подачей диплома при зачислении.',
    options: [
      { key: 'yes', zh: '可以，先申请后补证', ru: 'Да, можно подать и донести диплом позже', next: 'language', tone: 'positive' },
      { key: 'conditional', zh: '可以有条件录取', ru: 'Возможно условное зачисление', next: 'language', tone: 'positive' },
      { key: 'must', zh: '申请时必须已有毕业证', ru: 'Диплом обязателен уже при подаче', next: 'timing', tone: 'negative' },
      { key: 'unknown', zh: '未确认', ru: 'Не подтверждено', next: 'graduationDocs', tone: 'uncertain' },
    ],
  },
  {
    id: 'graduationDocs',
    cat: 'documents',
    zh: '应届毕业生申请需要哪些材料？毕业证最晚什么时候必须补交？',
    ru: 'Какие документы нужны от выпускника текущего года? К какому сроку нужно донести диплом?',
    hintZh: '记录材料清单：在读证明、成绩单、推荐信、护照等；以及补交毕业证的截止日期。',
    hintRu: 'Запишите список документов: справка об обучении, транскрипт, рекомендации, паспорт; и крайний срок подачи диплома.',
    options: [
      { key: 'yes', zh: '拿到材料清单和补交期限', ru: 'Получены список и крайний срок', next: 'language', tone: 'positive' },
      { key: 'other', zh: '口头说明，需之后书面确认', ru: 'Сказали устно, нужно подтверждение письменно', next: 'language', tone: 'neutral' },
      { key: 'must', zh: '必须先有毕业证才能申请', ru: 'Диплом обязателен до подачи', next: 'timing', tone: 'negative' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'written', tone: 'uncertain' },
    ],
  },
  {
    id: 'timing',
    cat: 'documents',
    zh: '如果毕业时间晚于申请截止日期，可以延期入学或改申请下一届吗？',
    ru: 'Если получение диплома позже дедлайна подачи, можно ли перенести зачисление или подать на следующий год?',
    hintZh: '询问 deferral（延期入学）政策，以及 2028 届申请的时间安排。',
    hintRu: 'Спросите про отсрочку зачисления (deferral) и сроки подачи на 2028 год.',
    options: [
      { key: 'yes', zh: '可以延期/保留资格', ru: 'Да, можно перенести/сохранить место', next: 'language', tone: 'positive' },
      { key: 'next', zh: '建议直接申请下一届', ru: 'Советуют подавать на следующий год', next: 'language', tone: 'neutral' },
      { key: 'no', zh: '不能延期，错过就失去资格', ru: 'Нельзя перенести, место потеряется', next: 'written', tone: 'negative' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'written', tone: 'uncertain' },
    ],
  },
  {
    id: 'language',
    cat: 'language',
    zh: '项目是全英文授课，能否免除雅思/托福成绩？（例如本科英文授课证明或面试替代）',
    ru: 'Обучение полностью на английском. Можно ли получить освобождение от IELTS/TOEFL (например, по справке об обучении на английском или по собеседованию)?',
    hintZh: '问清语言成绩豁免条件：英文授课证明、学校面试、Duolingo 等替代是否被认可。',
    hintRu: 'Уточните условия освобождения: справка о языке обучения, собеседование в вузе, Duolingo и другие альтернативы.',
    options: [
      { key: 'yes', zh: '可以免语言成绩（记录条件）', ru: 'Да, освобождают (записать условие)', next: 'scholarship', tone: 'positive' },
      { key: 'interview', zh: '可以用面试/其他方式替代', ru: 'Можно заменить собеседованием/альтернативой', next: 'scholarship', tone: 'positive' },
      { key: 'test', zh: '必须提交雅思/托福成绩', ru: 'IELTS/TOEFL обязательны', next: 'languageScore', tone: 'neutral' },
      { key: 'case', zh: '个案审核', ru: 'Индивидуальный разбор', next: 'languageScore', tone: 'uncertain' },
    ],
  },
  {
    id: 'languageScore',
    cat: 'language',
    zh: '雅思/托福的最低分数要求是多少？能否用面试或其他考试替代？',
    ru: 'Какой минимальный балл IELTS/TOEFL требуется? Можно ли заменить собеседованием или другим экзаменом?',
    hintZh: '记录具体分数（如 IELTS 6.5 / TOEFL 90），以及 Duolingo、PTE 是否被接受。',
    hintRu: 'Запишите конкретные баллы (IELTS 6.5 / TOEFL 90 и т.п.) и принимаются ли Duolingo, PTE.',
    options: [
      { key: 'score', zh: '得到明确分数要求（记入原话）', ru: 'Балл назван (записать в цитату)', next: 'scholarship', tone: 'positive' },
      { key: 'interview', zh: '可用面试/其他方式替代', ru: 'Можно заменить собеседованием/альтернативой', next: 'scholarship', tone: 'positive' },
      { key: 'unknown', zh: '未能确认分数要求', ru: 'Балл не подтверждён', next: 'written', tone: 'uncertain' },
    ],
  },
  {
    id: 'scholarship',
    cat: 'funding',
    zh: '俄罗斯学生能否申请 YES CHINA 奖学金或其他奖学金？',
    ru: 'Может ли гражданка России претендовать на стипендию YES CHINA или другие стипендии?',
    hintZh: '确认奖学金对国籍的限制，以及 YES CHINA 是否覆盖俄罗斯申请者。',
    hintRu: 'Уточните ограничения по гражданству и распространяется ли YES CHINA на граждан России.',
    options: [
      { key: 'yes', zh: '可以申请奖学金', ru: 'Да, может претендовать', next: 'scholarshipWork', tone: 'positive' },
      { key: 'no', zh: '俄罗斯学生不能申请奖学金', ru: 'Нет, стипендия недоступна гражданам России', next: 'fees', tone: 'negative' },
      { key: 'other', zh: 'YES CHINA 不行但有其他奖学金', ru: 'YES CHINA недоступна, но есть другие', next: 'scholarshipOther', tone: 'neutral' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'scholarshipWork', tone: 'uncertain' },
    ],
  },
  {
    id: 'scholarshipWork',
    cat: 'funding',
    zh: '三年工作经验的要求，是只针对 YES CHINA 奖学金申请，还是项目录取本身也需要？',
    ru: 'Требование трёх лет опыта относится только к стипендии YES CHINA или к самому поступлению тоже?',
    hintZh: '再次向老师核实：自费录取是否硬要求三年经验，还是仅奖学金评审需要。',
    hintRu: 'Перепроверьте: опыт обязателен для поступления на платной основе или только для отбора на стипендию.',
    options: [
      { key: 'scholarshipOnly', zh: '仅 YES CHINA 奖学金需要', ru: 'Только для стипендии YES CHINA', next: 'scholarshipOther', tone: 'positive' },
      { key: 'both', zh: '录取和奖学金都需要', ru: 'Нужен и для поступления, и для стипендии', next: 'scholarshipOther', tone: 'negative' },
      { key: 'unclear', zh: '说法不一致/未确认', ru: 'Ответы противоречивы / не подтверждено', next: 'scholarshipOther', tone: 'uncertain' },
    ],
  },
  {
    id: 'scholarshipOther',
    cat: 'funding',
    zh: '除了 YES CHINA，还有哪些奖学金可以申请？（校级奖学金、上海市政府奖学金、中国政府奖学金等）',
    ru: 'Какие ещё стипендии доступны помимо YES CHINA? (стипендии вуза, правительства Шанхая, правительства КНР и т.д.)',
    hintZh: '请老师列出所有国际生可申请的奖学金名称和申请渠道。',
    hintRu: 'Попросите перечислить все стипендии для иностранных студентов и способы подачи.',
    options: [
      { key: 'yes', zh: '有其他奖学金可申请（记录名称）', ru: 'Да, есть другие стипендии (записать названия)', next: 'scholarshipAmount', tone: 'positive' },
      { key: 'no', zh: '没有其他奖学金', ru: 'Других стипендий нет', next: 'fees', tone: 'negative' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'fees', tone: 'uncertain' },
    ],
  },
  {
    id: 'scholarshipAmount',
    cat: 'funding',
    zh: '这些奖学金具体覆盖哪些费用？（学费、住宿费、生活费、保险）金额或比例是多少？',
    ru: 'Что именно покрывают эти стипендии? (обучение, общежитие, проживание, страховка) Какая сумма или доля?',
    hintZh: '逐项记录覆盖范围：全额学费、部分学费、每月生活津贴金额、住宿是否包含。',
    hintRu: 'Запишите по пунктам: полное/частичное обучение, ежемесячная выплата и сумма, входит ли общежитие.',
    options: [
      { key: 'full', zh: '全额覆盖（学费+生活津贴）', ru: 'Полное покрытие (обучение + выплаты)', next: 'fees', tone: 'positive' },
      { key: 'tuition', zh: '只覆盖学费', ru: 'Только обучение', next: 'fees', tone: 'neutral' },
      { key: 'partial', zh: '部分减免（记录比例）', ru: 'Частичная скидка (записать долю)', next: 'fees', tone: 'neutral' },
      { key: 'unclear', zh: '具体金额未能确认', ru: 'Сумма не подтверждена', next: 'fees', tone: 'uncertain' },
    ],
  },
  {
    id: 'fees',
    cat: 'funding',
    zh: '2027 年自费读完整个项目的全部费用是多少？（学费、住宿、保险、生活费估算）',
    ru: 'Какова полная стоимость программы на 2027 год при платном обучении? (обучение, общежитие, страховка, проживание)',
    hintZh: '请老师分项报价：每年学费、宿舍费、保险费，并记录币种（人民币/卢布）。',
    hintRu: 'Попросите разбивку: обучение в год, общежитие, страховка; зафиксируйте валюту (юани/рубли).',
    options: [
      { key: 'amount', zh: '得到具体数字（记入原话）', ru: 'Названа сумма (записать в цитату)', next: 'campus', tone: 'positive' },
      { key: 'estimate', zh: '只拿到大致范围', ru: 'Только примерная вилка', next: 'campus', tone: 'neutral' },
      { key: 'pending', zh: '2027 年费用标准尚未公布', ru: 'Стоимость на 2027 ещё не утверждена', next: 'campus', tone: 'uncertain' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'campus', tone: 'uncertain' },
    ],
  },
  {
    id: 'campus',
    cat: 'logistics',
    zh: '课程实际在哪个校区上？松江校区吗？国际学生住宿安排在哪里、费用多少？',
    ru: 'В каком кампусе реально идут занятия — в Сунцзяне? Где живут иностранные студенты и сколько стоит общежитие?',
    hintZh: '确认上课校区（松江/长宁/其他）、宿舍类型和价格、通勤方式。',
    hintRu: 'Уточните кампус занятий (Сунцзян/Чаннин/другой), тип и цену общежития, транспорт.',
    options: [
      { key: 'songjiang', zh: '确认在松江校区上课和住宿', ru: 'Подтверждено: занятия и жильё в Сунцзяне', next: 'degree', tone: 'positive' },
      { key: 'other', zh: '在其他校区（记录哪个）', ru: 'Другой кампус (записать какой)', next: 'degree', tone: 'neutral' },
      { key: 'mixed', zh: '多校区/不确定', ru: 'Несколько кампусов / не определено', next: 'degree', tone: 'uncertain' },
      { key: 'unclear', zh: '未能确认', ru: 'Не подтверждено', next: 'degree', tone: 'uncertain' },
    ],
  },
  {
    id: 'degree',
    cat: 'degree',
    zh: '毕业后获得的是正式的硕士学位证和毕业证吗？（还是只有结业证/课程证明）',
    ru: 'По окончании выдаётся официальный диплом магистра и диплом об окончании? (или только сертификат о прослушивании)',
    hintZh: '关键问题：确认拿的是硕士学位（degree）而非结业证书（certificate）。',
    hintRu: 'Ключевой вопрос: подтвердите, что выдают степень магистра (degree), а не сертификат о курсах.',
    options: [
      { key: 'formal', zh: '正式硕士学位+毕业证', ru: 'Официальная степень магистра + диплом', next: 'internship', tone: 'positive' },
      { key: 'diploma', zh: '只有结业/课程证明', ru: 'Только сертификат о прослушивании', next: 'degreeProof', tone: 'negative' },
      { key: 'unclear', zh: '答复含糊，需要书面确认', ru: 'Ответ расплывчатый, нужно письменное подтверждение', next: 'degreeProof', tone: 'uncertain' },
    ],
  },
  {
    id: 'degreeProof',
    cat: 'degree',
    zh: '能否提供学位授予文件、培养方案或往届证书样本给我们核实？',
    ru: 'Можно ли получить документы о присвоении степени, учебный план или образец диплома для проверки?',
    hintZh: '争取拿到书面材料：培养方案 PDF、证书样本照片、教育部备案信息。',
    hintRu: 'Постарайтесь получить письменные документы: PDF учебного плана, фото образца диплома, информацию о госаккредитации.',
    options: [
      { key: 'documents', zh: '拿到文件/样本', ru: 'Документы/образец получены', next: 'internship', tone: 'positive' },
      { key: 'partial', zh: '只拿到部分信息', ru: 'Получена часть информации', next: 'written', tone: 'neutral' },
      { key: 'refused', zh: '无法提供', ru: 'Не предоставили', next: 'written', tone: 'negative' },
      { key: 'unknown', zh: '未能确认', ru: 'Не подтверждено', next: 'written', tone: 'uncertain' },
    ],
  },
  {
    id: 'internship',
    cat: 'logistics',
    zh: '项目是否保证提供律所或企业的实习机会？实习如何安排？',
    ru: 'Гарантирует ли программа стажировку в юридической фирме или компании? Как она организована?',
    hintZh: '问实习是必修还是选修、是否保证安排、合作单位类型（律所/企业/仲裁机构）。',
    hintRu: 'Спросите: стажировка обязательна или опциональна, гарантируют ли место, с кем партнёрство (фирмы/компании/арбитраж).',
    options: [
      { key: 'guaranteed', zh: '保证安排实习', ru: 'Стажировка гарантирована', next: 'written', tone: 'positive' },
      { key: 'assistance', zh: '提供渠道但不保证', ru: 'Помогают с поиском, но не гарантируют', next: 'written', tone: 'neutral' },
      { key: 'none', zh: '没有实习安排', ru: 'Стажировки нет', next: 'written', tone: 'negative' },
      { key: 'unclear', zh: '未能确认', ru: 'Не подтверждено', next: 'written', tone: 'uncertain' },
    ],
  },
  {
    id: 'written',
    cat: 'contact',
    zh: '能否留下招生办官方邮箱、联系电话和联系人？今天的答复能否通过邮件书面确认？',
    ru: 'Можно ли получить официальный email приёмной комиссии, телефон и контактное лицо? Можно ли подтвердить сегодняшние ответы письменно?',
    hintZh: '务必记录：邮箱、电话、联系人姓名职务、微信公众号/招生群二维码。',
    hintRu: 'Обязательно запишите: email, телефон, имя и должность контакта, WeChat-группу или QR приёмной комиссии.',
    options: [
      { key: 'contact', zh: '拿到官方联系方式', ru: 'Контакты получены', next: 'complete', tone: 'positive' },
      { key: 'wechat', zh: '加了微信/进了招生群', ru: 'Добавили WeChat / вступили в группу', next: 'complete', tone: 'positive' },
      { key: 'promised', zh: '答应之后邮件确认', ru: 'Обещали подтвердить по почте', next: 'complete', tone: 'neutral' },
      { key: 'refused', zh: '没有留下联系方式', ru: 'Контакты не дали', next: 'complete', tone: 'negative' },
    ],
  },
];

export const NODE_MAP: Record<string, QNode> = Object.fromEntries(NODES.map((n) => [n.id, n]));

export const CATEGORIES: Record<string, { zh: string; ru: string }> = {
  program: { zh: '项目确认', ru: 'Программа' },
  admission: { zh: '招生与名额', ru: 'Приём' },
  requirements: { zh: '申请条件', ru: 'Требования' },
  alternative: { zh: '替代方案', ru: 'Альтернативы' },
  documents: { zh: '材料与时间', ru: 'Документы и сроки' },
  language: { zh: '语言要求', ru: 'Язык' },
  funding: { zh: '费用与奖学金', ru: 'Финансы' },
  logistics: { zh: '校区与生活', ru: 'Кампус и быт' },
  degree: { zh: '学位认证', ru: 'Диплом' },
  contact: { zh: '联系方式', ru: 'Контакты' },
};
