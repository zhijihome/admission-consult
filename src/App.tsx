import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { CATEGORIES, NODE_MAP, NODES } from './questions';
import { buildReportHtml, buildReportJson, buildReportTxt, downloadFile } from './report';
import { Session } from './session';
import { currentNode, genRoomId, lastRoomId } from './store';
import { detectLang, t } from './i18n';
import type { Lang, Role } from './types';

type Screen = 'home' | 'room' | 'report' | 'history';

function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLang] = useState<Lang>(detectLang);
  const set = useCallback((l: Lang) => {
    setLang(l);
    try {
      localStorage.setItem('ac-lang', l);
    } catch {
      /* noop */
    }
  }, []);
  return [lang, set];
}

function useSessionTick(s: Session | null): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!s) return;
    return s.onUpdate(() => setTick((x) => x + 1));
  }, [s]);
  return tick;
}

export default function App() {
  const [lang, setLang] = useLang();
  const [screen, setScreen] = useState<Screen>('home');
  const [session, setSession] = useState<Session | null>(null);
  const [name, setName] = useState(() => localStorage.getItem('ac-name') ?? '');
  const [codeInput, setCodeInput] = useState('');
  const [err, setErr] = useState('');
  const tick = useSessionTick(session);
  void tick;

  // Parse invite link on load: #/r/CODE. If the code matches the last room
  // we were in (or no code given), auto-resume that session so reopening the
  // app restores the consultation record.
  useEffect(() => {
    const m = location.hash.match(/#\/r\/([A-Z0-9]{6,10})/i);
    const hashCode = m ? m[1].toUpperCase() : null;
    const last = lastRoomId();
    const savedName = localStorage.getItem('ac-name') ?? '';
    if (hashCode && hashCode !== last) {
      setCodeInput(hashCode);
      return;
    }
    const code = hashCode ?? last;
    if (!code) return;
    const role = (localStorage.getItem('ac-role-' + code) as Role | null) ?? 'solo';
    const displayName = savedName || (role === 'guest' ? t('guest', detectLang()) : t('host', detectLang()));
    const s =
      role === 'guest'
        ? Session.join(code, displayName)
        : role === 'solo'
          ? Session.createSolo(code, displayName)
          : Session.createHost(code, displayName);
    setSession(s);
    setScreen('room');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If the invite hash changes to a different room while in a session, reload
  // so the user can join it cleanly.
  useEffect(() => {
    const onHash = () => {
      const m = location.hash.match(/#\/r\/([A-Z0-9]{6,10})/i);
      if (m && session && m[1].toUpperCase() !== session.code) location.reload();
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [session]);

  const saveName = (n: string) => {
    setName(n);
    try {
      localStorage.setItem('ac-name', n);
    } catch {
      /* noop */
    }
  };

  const begin = (s: Session) => {
    setSession(s);
    setScreen('room');
    location.hash = `#/r/${s.code}`;
  };

  const createRoom = () => {
    const code = genRoomId();
    begin(Session.createHost(code, name.trim() || t('host', lang)));
  };
  const joinRoom = () => {
    const code = codeInput.trim().toUpperCase();
    if (code.length < 6) {
      setErr(t('codeHint', lang));
      return;
    }
    setErr('');
    begin(Session.join(code, name.trim() || t('guest', lang)));
  };
  const solo = () => begin(Session.createSolo(genRoomId(), name.trim() || 'Me'));
  const resume = () => {
    const code = lastRoomId();
    if (!code) return;
    // resume as the role used last time if known, else solo-safe host rejoin
    const role = (localStorage.getItem('ac-role-' + code) as Role | null) ?? 'host';
    if (role === 'guest') begin(Session.join(code, name.trim() || t('guest', lang)));
    else if (role === 'solo') begin(Session.createSolo(code, name.trim() || 'Me'));
    else begin(Session.createHost(code, name.trim() || t('host', lang)));
  };

  useEffect(() => {
    if (session) {
      try {
        localStorage.setItem('ac-role-' + session.code, session.role);
      } catch {
        /* noop */
      }
    }
  }, [session]);

  if (screen === 'home' || !session) {
    return (
      <div className="wrap">
        <Header lang={lang} setLang={setLang} />
        <div className="card hero">
          <h1>{t('appTitle', lang)}</h1>
          <p className="sub">{t('appSub', lang)}</p>
        </div>
        <div className="card">
          <label className="lbl">{t('yourName', lang)}</label>
          <input
            className="inp"
            value={name}
            onChange={(e) => saveName(e.target.value)}
            placeholder={lang === 'zh' ? '例如：小王 / Аня' : 'e.g. Anya'}
            maxLength={24}
          />
          <button className="btn primary" onClick={createRoom}>
            {t('createRoom', lang)}
          </button>
          <div className="divider"><span>{t('inviteManually', lang)}</span></div>
          <label className="lbl">{t('roomCode', lang)}</label>
          <input
            className="inp code"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="K7M2XQ9P"
            maxLength={10}
            autoCapitalize="characters"
          />
          {err && <p className="err">{err}</p>}
          <button className="btn" onClick={joinRoom}>
            {t('joinRoom', lang)}
          </button>
          <div className="divider"><span>{t('continueSolo', lang)}</span></div>
          <button className="btn ghost" onClick={solo}>
            {t('soloMode', lang)}
          </button>
          {lastRoomId() && (
            <button className="btn ghost" onClick={resume}>
              {t('resumeRoom', lang)} ({lastRoomId()})
            </button>
          )}
        </div>
        <p className="tip">{t('installTip', lang)}</p>
      </div>
    );
  }

  return (
    <RoomView
      session={session}
      lang={lang}
      setLang={setLang}
      screen={screen}
      setScreen={setScreen}
      onLeave={() => {
        session.close();
        setSession(null);
        setScreen('home');
        location.hash = '';
      }}
    />
  );
}

function Header({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="topbar">
      <span className="logo">留学 · LLM</span>
      <div className="langsw" title={t('languageNote', lang)}>
        <button className={lang === 'zh' ? 'on' : ''} onClick={() => setLang('zh')}>中文</button>
        <button className={lang === 'ru' ? 'on' : ''} onClick={() => setLang('ru')}>РУ</button>
      </div>
    </div>
  );
}

function StatusBadge({ s, lang }: { s: Session; lang: Lang }) {
  const map: Record<string, [string, string]> = {
    open: ['ok', t('statusOpen', lang)],
    connecting: ['warn', t('statusConnecting', lang)],
    'no-host': ['warn', t('statusNoHost', lang)],
    'offline-solo': ['muted', t('statusSolo', lang)],
    degraded: ['warn', t('statusDegraded', lang)],
    closed: ['err', t('statusOffline', lang)],
  };
  const [cls, txt] = map[s.status] ?? map.connecting;
  return <span className={`badge ${cls}`}>{txt}</span>;
}

function RoomView({
  session,
  lang,
  setLang,
  screen,
  setScreen,
  onLeave,
}: {
  session: Session;
  lang: Lang;
  setLang: (l: Lang) => void;
  screen: Screen;
  setScreen: (s: Screen) => void;
  onLeave: () => void;
}) {
  const st = session.state;
  const isHost = session.role !== 'guest';
  const nodeId = currentNode(st);
  const node = NODE_MAP[nodeId];
  const [showHint, setShowHint] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [delCfm, setDelCfm] = useState(false);
  const inviteUrl = `${location.origin}${location.pathname}#/r/${session.code}`;

  if (session.deleted) {
    return (
      <div className="wrap">
        <Header lang={lang} setLang={setLang} />
        <div className="card">
          <h2>{t('roomDeleted', lang)}</h2>
          <button className="btn primary" onClick={onLeave}>{t('leave', lang)}</button>
        </div>
      </div>
    );
  }

  if (screen === 'report' || st.done) {
    return (
      <ReportView
        session={session}
        lang={lang}
        setLang={setLang}
        onBack={() => setScreen('room')}
        onReopen={() => session.sendOp({ t: 'reopen', by: session.selfName })}
        onLeave={onLeave}
        isHost={isHost}
      />
    );
  }

  if (screen === 'history') {
    return (
      <HistoryView
        session={session}
        lang={lang}
        setLang={setLang}
        onBack={() => setScreen('room')}
        onJump={(id) => {
          session.sendOp({ t: 'jump', nodeId: id, by: session.selfName });
          setScreen('room');
        }}
        isHost={isHost}
      />
    );
  }

  const rec = st.answers[nodeId];
  const cat = node ? CATEGORIES[node.cat] : null;
  const progress = `${st.cursor + 1}/${st.path.length}`;

  return (
    <div className="wrap">
      <Header lang={lang} setLang={setLang} />
      <div className="roombar">
        <div className="roommeta">
          <span className="code" onClick={() => setShowInvite(!showInvite)} title={t('shareQr', lang)}>
            {session.code}
          </span>
          <StatusBadge s={session} lang={lang} />
        </div>
        <div className="roombtns">
          <button className="chip" onClick={() => setShowInvite(!showInvite)}>{t('scanToJoin', lang)}</button>
          <button className="chip" onClick={() => setScreen('history')}>{t('history', lang)}</button>
          <button className="chip" onClick={() => setScreen('report')}>{t('report', lang)}</button>
        </div>
      </div>

      {showInvite && <InviteCard url={inviteUrl} code={session.code} lang={lang} members={session.members} />}

      {!navigator.onLine && <p className="banner warn">{t('offlineBanner', lang)}</p>}
      {session.role === 'guest' && <p className="banner muted">{t('guestCanNote', lang)}</p>}

      {node ? (
        <div className="card question">
          <div className="qmeta">
            <span className="cat">{cat ? cat[lang] : ''}</span>
            <span className="prog">{t('progress', lang)} {progress}</span>
          </div>
          <h2 className="qtext">{lang === 'zh' ? node.zh : node.ru}</h2>
          <button className="hintbtn" onClick={() => setShowHint(!showHint)}>
            💡 {t('hint', lang)} {showHint ? '▲' : '▼'}
          </button>
          {showHint && <p className="hinttext">{lang === 'zh' ? node.hintZh : node.hintRu}</p>}

          <div className="opts">
            {node.options.map((o) => {
              const sel = rec?.optionKey === o.key;
              return (
                <button
                  key={o.key}
                  className={`opt ${sel ? 'sel' : ''} ${!isHost ? 'ro' : ''}`}
                  disabled={!isHost}
                  onClick={() => session.sendOp({ t: 'answer', nodeId, optionKey: o.key, by: session.selfName })}
                >
                  <span className="dot" />
                  <span>{lang === 'zh' ? o.zh : o.ru}</span>
                </button>
              );
            })}
          </div>
          {rec?.optionKey && !isHost && (
            <p className="muted small">
              {t('selectedAnswer', lang)}: {lang === 'zh'
                ? node.options.find((o) => o.key === rec.optionKey)?.zh
                : node.options.find((o) => o.key === rec.optionKey)?.ru}
            </p>
          )}

          <FieldArea session={session} nodeId={nodeId} lang={lang} rec={rec} />

          <div className="navrow">
            <button
              className="btn"
              disabled={!isHost || st.cursor <= 0}
              onClick={() => session.sendOp({ t: 'back', by: session.selfName })}
            >
              ← {t('back', lang)}
            </button>
            <button
              className="btn"
              disabled={!isHost || st.cursor >= st.path.length - 1}
              onClick={() => session.sendOp({ t: 'fwd', by: session.selfName })}
            >
              {t('next', lang)} →
            </button>
          </div>
          {!isHost && <p className="muted small ctr">{t('waitingHost', lang)}</p>}
          {isHost && (
            <div className="roomadmin">
              <button className="chip" onClick={() => session.sendOp({ t: 'finish', by: session.selfName })}>
                {t('finish', lang)}
              </button>
              <button className="chip danger" onClick={() => setDelCfm(true)}>{t('deleteRoom', lang)}</button>
            </div>
          )}
          {delCfm && (
            <div className="cfmbox">
              <p>{t('deleteConfirm', lang)}</p>
              <button className="btn danger" onClick={() => { session.deleteRoom(); onLeave(); }}>
                {t('deleteRoom', lang)}
              </button>
              <button className="btn ghost" onClick={() => setDelCfm(false)}>{t('close', lang)}</button>
            </div>
          )}
        </div>
      ) : (
        <div className="card"><p>{t('statusConnecting', lang)}</p></div>
      )}
      <button className="leave" onClick={onLeave}>{t('leave', lang)}</button>
    </div>
  );
}

function FieldArea({
  session,
  nodeId,
  lang,
  rec,
}: {
  session: Session;
  nodeId: string;
  lang: Lang;
  rec?: { optionKey: string; quote: string; note: string; answeredBy: string; updatedAt: number };
}) {
  const [quote, setQuote] = useState(rec?.quote ?? '');
  const [note, setNote] = useState(rec?.note ?? '');
  const lastSent = useRef({ q: rec?.quote ?? '', n: rec?.note ?? '' });
  const quoteRef = useRef<HTMLTextAreaElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  // Pull remote values in, but never clobber a textarea the user is editing.
  useEffect(() => {
    if (quoteRef.current !== document.activeElement) setQuote(rec?.quote ?? '');
    if (noteRef.current !== document.activeElement) setNote(rec?.note ?? '');
    lastSent.current = { q: rec?.quote ?? '', n: rec?.note ?? '' };
  }, [nodeId, rec?.quote, rec?.note]);

  const commit = (field: 'quote' | 'note', val: string) => {
    if (val !== lastSent.current[field === 'quote' ? 'q' : 'n']) {
      lastSent.current[field === 'quote' ? 'q' : 'n'] = val;
      session.sendField(nodeId, field, val);
    }
  };

  return (
    <div className="fields">
      <label className="lbl">{t('teacherQuote', lang)}</label>
      <textarea
        ref={quoteRef}
        className="inp ta"
        value={quote}
        placeholder={t('teacherQuotePh', lang)}
        rows={3}
        onChange={(e) => setQuote(e.target.value)}
        onBlur={() => commit('quote', quote)}
      />
      <label className="lbl">{t('note', lang)}</label>
      <textarea
        ref={noteRef}
        className="inp ta"
        value={note}
        placeholder={t('notePh', lang)}
        rows={2}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => commit('note', note)}
      />
      {rec && rec.optionKey && (
        <p className="muted small">{t('answeredBy', lang)}: {rec.answeredBy} · {new Date(rec.updatedAt).toLocaleTimeString()}</p>
      )}
    </div>
  );
}

function InviteCard({ url, code, lang, members }: { url: string; code: string; lang: Lang; members: { id: string; name: string; role: string }[] }) {
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    QRCode.toDataURL(url, { width: 220, margin: 1 }).then(setQr).catch(() => setQr(''));
  }, [url]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const el = document.createElement('textarea');
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      el.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="card invite">
      <div className="invitegrid">
        {qr && <img src={qr} alt="QR" className="qr" />}
        <div>
          <p className="bigcode">{code}</p>
          <p className="muted small">{t('shareQr', lang)}</p>
          <button className="chip" onClick={copy}>{copied ? t('copied', lang) : t('copy', lang) + ' ' + t('inviteLink', lang)}</button>
          {typeof navigator.share === 'function' && (
            <button className="chip" onClick={() => navigator.share({ url, title: 'Admission consult' })}>Share</button>
          )}
          <p className="muted small">{t('members', lang)}: {members.length + 1} ({t('host', lang)}{members.length ? ' + ' + members.map((m) => m.name).join(', ') : ''})</p>
        </div>
      </div>
      <p className="muted small">{t('secretNote', lang)} · {t('installTip', lang)}</p>
    </div>
  );
}

function HistoryView({
  session,
  lang,
  setLang,
  onBack,
  onJump,
  isHost,
}: {
  session: Session;
  lang: Lang;
  setLang: (l: Lang) => void;
  onBack: () => void;
  onJump: (id: string) => void;
  isHost: boolean;
}) {
  const st = session.state;
  return (
    <div className="wrap">
      <Header lang={lang} setLang={setLang} />
      <div className="card">
        <div className="hrow">
          <h2>{t('history', lang)}</h2>
          <button className="chip" onClick={onBack}>{t('back', lang)}</button>
        </div>
        {st.path.map((id, i) => {
          const n = NODE_MAP[id];
          const rec = st.answers[id];
          const o = n?.options.find((x) => x.key === rec?.optionKey);
          const cur = i === st.cursor;
          return (
            <div key={id + i} className={`hitem ${cur ? 'cur' : ''}`} onClick={() => isHost && onJump(id)}>
              <div className="hhead">
                <span className="hnum">{i + 1}</span>
                <span className="hq">{n ? (lang === 'zh' ? n.zh : n.ru) : id}</span>
                {cur && <span className="badge ok">{t('current', lang)}</span>}
              </div>
              {o ? (
                <p className="ha">→ {lang === 'zh' ? o.zh : o.ru}</p>
              ) : (
                <p className="ha muted">{t('unanswered', lang)}</p>
              )}
              {rec?.quote && <p className="hmeta">“{rec.quote}”</p>}
              {rec?.note && <p className="hmeta">✎ {rec.note}</p>}
            </div>
          );
        })}
        {!st.path.length && <p className="muted">{t('noAnswersYet', lang)}</p>}
      </div>
    </div>
  );
}

function ReportView({
  session,
  lang,
  setLang,
  onBack,
  onReopen,
  onLeave,
  isHost,
}: {
  session: Session;
  lang: Lang;
  setLang: (l: Lang) => void;
  onBack: () => void;
  onReopen: () => void;
  onLeave: () => void;
  isHost: boolean;
}) {
  const st = session.state;
  const rows = useMemo(
    () =>
      st.path
        .filter((id) => st.answers[id]?.optionKey)
        .map((id) => ({ id, rec: st.answers[id] })),
    [st],
  );
  const dateStr = new Date().toISOString().slice(0, 10);
  const fname = `consult-${st.roomId}-${dateStr}`;

  const exportTxt = () => downloadFile(`${fname}.txt`, buildReportTxt(st));
  const exportJson = () => downloadFile(`${fname}.json`, JSON.stringify(buildReportJson(st), null, 2), 'application/json');
  const exportPdf = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(buildReportHtml(st));
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 400);
  };

  return (
    <div className="wrap">
      <Header lang={lang} setLang={setLang} />
      <div className="card">
        <div className="hrow">
          <h2>{st.done ? t('doneTitle', lang) : t('report', lang)}</h2>
          <button className="chip" onClick={onBack}>{t('back', lang)}</button>
        </div>
        <p className="muted small">{st.done ? t('doneSub', lang) : `${t('progress', lang)}: ${rows.length}/${NODES.length}`}</p>
        <div className="exprow">
          <button className="btn primary" onClick={exportTxt}>{t('exportTxt', lang)}</button>
          <button className="btn" onClick={exportJson}>{t('exportJson', lang)}</button>
          <button className="btn" onClick={exportPdf}>{t('exportPdf', lang)}</button>
        </div>
      </div>
      <div className="card">
        {rows.map(({ id, rec }, i) => {
          const n = NODE_MAP[id];
          const o = n?.options.find((x) => x.key === rec.optionKey);
          return (
            <div className="ritem" key={id + i}>
              <div className="rq">{i + 1}. {lang === 'zh' ? n?.zh : n?.ru}</div>
              <div className="ra">→ {lang === 'zh' ? o?.zh : o?.ru}</div>
              {rec.quote && <div className="rmeta">“{rec.quote}”</div>}
              {rec.note && <div className="rmeta">✎ {rec.note}</div>}
            </div>
          );
        })}
        {!rows.length && <p className="muted">{t('noAnswersYet', lang)}</p>}
      </div>
      {isHost && st.done && <button className="btn ghost" onClick={onReopen}>{t('reopen', lang)}</button>}
      <button className="leave" onClick={onLeave}>{t('leave', lang)}</button>
    </div>
  );
}
