import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { store } from './lib/store';
import {
  ALL_ITEMS,
  DEPARTURE_DATE,
  ENTRY_DEADLINE,
  LEGACY_LABELS,
  PHRASE_ITEM_ID,
  SECTIONS,
  SOURCES_CHECKED_ON,
  daysUntilDeparture,
  type ChecklistItem,
  type ChecklistSection,
  type Phrase,
} from './lib/checklist';
import { Avatar, ListSkeleton, LoginCard, Toast, type ToastData } from './components/Chrome';
import { Sheet } from './components/Sheet';
import { Check, Chevron, ChevronRight, Logout, Speech } from './components/icons';

const useStore = () => useSyncExternalStore(store.subscribe, store.get);

const ITEM_BY_ID = new Map(ALL_ITEMS.map((x) => [x.item.id, x]));

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${Number(y)}年${Number(m)}月${Number(d)}日`;
}
function fmtMonthDay(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${Number(m)}月${Number(d)}日`;
}

const stepsDone = (item: ChecklistItem) => item.steps.filter((s) => store.isChecked(s.id)).length;
const hasDetail = (item: ChecklistItem) => item.how.length + item.links.length + item.steps.length + item.phrases.length > 0;

function useToast() {
  const [toast, setToast] = useState<ToastData | null>(null);
  const timers = useRef<number[]>([]);
  const show = useCallback((text: string, ms = 2600, top = false) => {
    timers.current.forEach(clearTimeout);
    const id = Date.now();
    setToast({ id, text, top });
    timers.current = [
      window.setTimeout(() => setToast((t) => (t && t.id === id ? { ...t, out: true } : t)), ms),
      window.setTimeout(() => setToast((t) => (t && t.id === id ? null : t)), ms + 320),
    ];
  }, []);
  return { toast, show };
}

/** 1項目。タップするとやり方と結果メモのシートが開く */
function Item({ item, onOpen }: { item: ChecklistItem; onOpen(id: string): void }) {
  const done = store.isChecked(item.id);
  const note = store.noteOf(item.id);
  const open = () => onOpen(item.id);
  return (
    <div
      className="cl-item"
      data-done={done ? 'true' : 'false'}
      data-testid={`item-${item.id}`}
      role="button"
      aria-label={`${item.label}（${done ? '完了' : '未完了'}）`}
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      }}
    >
      <span className="cl-check">
        <Check />
      </span>
      <span className="cl-item-body">
        <span className="cl-item-label">{item.label}</span>
        {note && <span className="cl-item-note">{note}</span>}
      </span>
      {item.steps.length > 0 && !done && (
        <span className="cl-item-steps" data-testid={`steps-count-${item.id}`}>
          {stepsDone(item)}/{item.steps.length}
        </span>
      )}
      {hasDetail(item) && (
        <span className="cl-item-more" aria-hidden="true">
          <ChevronRight />
        </span>
      )}
    </div>
  );
}

function Section({
  section,
  open,
  onToggleOpen,
  onOpenItem,
}: {
  section: ChecklistSection;
  open: boolean;
  onToggleOpen(): void;
  onOpenItem(id: string): void;
}) {
  const done = section.items.filter((i) => store.isChecked(i.id)).length;
  const complete = done === section.items.length;
  return (
    <section className="cl-section glass" data-open={open ? 'true' : 'false'} data-testid={`section-${section.id}`}>
      <button type="button" className="cl-section-head" onClick={onToggleOpen} aria-expanded={open}>
        <div className="cl-section-title">{section.title}</div>
        <span className="cl-count" data-complete={complete ? 'true' : 'false'}>
          {done}/{section.items.length}
        </span>
        <Chevron className="cl-chevron" />
      </button>
      {open && (
        <div className="cl-section-body">
          {section.items.map((it) => (
            <Item key={it.id} item={it} onOpen={onOpenItem} />
          ))}
        </div>
      )}
    </section>
  );
}

/** 書いた結果メモをまとめて見る場所（小さなチェックや、以前の版の項目に残っているメモも出す） */
function MemoCard({ onOpenItem }: { onOpenItem(id: string): void }) {
  const memos: { id: string; label: string; open?: string }[] = [];
  for (const { item } of ALL_ITEMS) {
    if (store.noteOf(item.id).trim()) memos.push({ id: item.id, label: item.label, open: item.id });
    for (const st of item.steps) {
      if (store.noteOf(st.id).trim()) memos.push({ id: st.id, label: `${item.label}｜${st.label}`, open: item.id });
    }
  }
  for (const [id, label] of Object.entries(LEGACY_LABELS)) {
    if (store.noteOf(id).trim()) memos.push({ id, label: `以前の項目｜${label}` });
  }
  return (
    <div className="cl-memos glass" data-testid="memos">
      <div className="cl-card-title">結果メモ</div>
      {memos.length === 0 ? (
        <p className="cl-memos-empty">項目を完了にするときに書いたメモが、ここにまとまります。</p>
      ) : (
        memos.map(({ id, label, open }) => {
          const body = (
            <>
              <span className="cl-memo-label">{label}</span>
              <span className="cl-memo-text">{store.noteOf(id)}</span>
            </>
          );
          return open ? (
            <button key={id} type="button" className="cl-memo" data-testid={`memo-${id}`} onClick={() => onOpenItem(open)}>
              {body}
            </button>
          ) : (
            <div key={id} className="cl-memo" data-testid={`memo-${id}`}>
              {body}
            </div>
          );
        })
      )}
    </div>
  );
}

/** 相手に見せるための全画面表示。どこかをタップするか Esc で閉じる */
function PhraseShow({ phrase, onClose }: { phrase: Phrase; onClose(): void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation(); // 下のシートまでは閉じない
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return createPortal(
    <div className="cl-show" role="dialog" aria-modal="true" aria-label="相手に見せるフレーズ" data-testid="phrase-show" onClick={onClose}>
      <div className="cl-show-en" lang="en">
        {phrase.en}
      </div>
      <div className="cl-show-ja">{phrase.ja}</div>
      <div className="cl-show-hint">タップで閉じる</div>
    </div>,
    document.body,
  );
}

/** 項目を開いたときのシート：小さなチェックをつけ、やり方を読み、結果メモを書いて完了にする／完了を戻す */
function ItemSheet({
  id,
  open,
  onClose,
  onToast,
}: {
  id: string | null;
  open: boolean;
  onClose(): void;
  onToast(text: string, ms?: number, top?: boolean): void;
}) {
  const entry = id ? ITEM_BY_ID.get(id) : undefined;
  const [note, setNote] = useState('');
  const [shown, setShown] = useState<Phrase | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  const done = id ? store.isChecked(id) : false;

  useEffect(() => {
    if (id && open) setNote(store.noteOf(id));
  }, [id, open]);

  useEffect(() => {
    if (!open) setShown(null);
  }, [open]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [note, open]);

  // 閉じるときは、完了ボタンを押していなくてもメモだけは残す
  const close = () => {
    if (id) store.update(id, { note });
    onClose();
  };
  const complete = () => {
    if (id) store.update(id, { checked: true, note });
    onClose();
  };
  const reopen = () => {
    if (id) store.update(id, { checked: false, note });
    onClose();
  };

  // 小さなチェック：全部つけたら項目も完了にし、1つでも外したら未完了に戻す
  const toggleStep = (stepId: string) => {
    if (!entry) return;
    const item = entry.item;
    const next = !store.isChecked(stepId);
    store.update(stepId, { checked: next });
    if (next && item.steps.every((s) => store.isChecked(s.id))) {
      if (!store.isChecked(item.id)) {
        store.update(item.id, { checked: true, note });
        onToast('全部終わったので、この項目を完了にしました', 2600, true);
      }
    } else if (!next && store.isChecked(item.id)) {
      store.update(item.id, { checked: false, note });
    }
  };

  const item = entry?.item;
  const closeShown = useCallback(() => setShown(null), []);

  return (
    <>
      <Sheet open={open} onClose={close} testid="sheet" label="やり方と結果メモ">
        {entry && item && (
          <>
            <div className="cl-sheet-head">
              <div className="cl-sheet-section">{entry.sectionTitle}</div>
              <div className="cl-sheet-label" data-testid="sheet-label">
                {item.label}
              </div>
            </div>
            {hasDetail(item) && (
              <div className="cl-how" data-sheet-scroll data-testid="sheet-how">
                {item.steps.length > 0 && (
                  <div className="cl-steps" data-testid="sheet-steps">
                    <div className="cl-how-title">
                      やること
                      <span
                        className="cl-steps-count"
                        data-testid="sheet-steps-count"
                        data-complete={stepsDone(item) === item.steps.length ? 'true' : 'false'}
                      >
                        {stepsDone(item)}/{item.steps.length}
                      </span>
                    </div>
                    {item.steps.map((st) => {
                      const d = store.isChecked(st.id);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          className="cl-step"
                          data-done={d ? 'true' : 'false'}
                          data-testid={`step-${st.id}`}
                          aria-pressed={d}
                          onClick={() => toggleStep(st.id)}
                        >
                          <span className="cl-check">
                            <Check />
                          </span>
                          <span className="cl-step-body">
                            <span className="cl-step-label">{st.label}</span>
                            {st.detail && <span className="cl-step-detail">{st.detail}</span>}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {item.phrases.length > 0 && (
                  <div className="cl-phrases" data-testid="sheet-phrases">
                    <div className="cl-how-title">見せるフレーズ（タップで大きく表示）</div>
                    {item.phrases.map((p, i) => (
                      <button key={i} type="button" className="cl-phrase" data-testid={`phrase-${i}`} onClick={() => setShown(p)}>
                        <span className="cl-phrase-en" lang="en">
                          {p.en}
                        </span>
                        <span className="cl-phrase-ja">{p.ja}</span>
                      </button>
                    ))}
                  </div>
                )}
                {item.how.length > 0 && (
                  <div className="cl-how-block">
                    <div className="cl-how-title">やり方</div>
                    <ol className="cl-how-steps">
                      {item.how.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ol>
                  </div>
                )}
                {item.links.length > 0 && (
                  <div className="cl-sources">
                    <div className="cl-sources-title">公式ページ</div>
                    {item.links.map((l) => (
                      <a key={l.url} className="cl-source" href={l.url} target="_blank" rel="noopener noreferrer">
                        {l.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
            <textarea
              ref={ref}
              className="field"
              data-testid="sheet-note"
              aria-label="結果メモ"
              placeholder="結果メモ（例：どこで・何に決めたか、番号、日付）"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            {done ? (
              <div className="row">
                <button type="button" className="btn btn-plain" data-testid="sheet-reopen" onClick={reopen}>
                  未完了に戻す
                </button>
                <button type="button" className="btn cl-btn-primary" data-testid="sheet-save" onClick={close}>
                  保存
                </button>
              </div>
            ) : (
              <button type="button" className="btn cl-btn-primary" data-testid="sheet-done" onClick={complete}>
                <Check />
                完了にする
              </button>
            )}
          </>
        )}
      </Sheet>
      {shown && <PhraseShow phrase={shown} onClose={closeShown} />}
    </>
  );
}

const AUTH_ERRORS: Record<string, string> = {
  denied: 'このアカウントでは使えません',
  google_access_denied: 'Googleでアクセスが拒否されました',
  secret: 'サーバーにクライアントシークレットが未登録です',
  token: 'クライアントシークレットが一致しません',
  state: 'もう一度ログインしてください',
  token_invalid_grant: 'もう一度ログインしてください（Googleの確認コードが無効）',
};

export function App() {
  const s = useStore();
  const { toast, show } = useToast();
  const [menu, setMenu] = useState(false);

  // 静的スケルトン（#boot）から React の画面へ、描画前に差し替える
  useLayoutEffect(() => {
    document.getElementById('boot')?.remove();
  }, []);

  useEffect(() => {
    void store.boot();
    const params = new URLSearchParams(location.search);
    if (params.has('auth_error')) {
      const code = params.get('auth_error') ?? '';
      show(`ログインできませんでした：${AUTH_ERRORS[code] ?? code}`, 8000);
      history.replaceState(null, '', '/');
    }
    const resync = () => document.visibilityState === 'visible' && void store.sync(true);
    document.addEventListener('visibilitychange', resync);
    window.addEventListener('online', resync);
    return () => {
      document.removeEventListener('visibilitychange', resync);
      window.removeEventListener('online', resync);
    };
  }, [show]);

  const days = useMemo(() => daysUntilDeparture(new Date()), []);

  // 初期状態：まだ終わっていない項目がある最初のセクションだけ開く
  const firstOpenId = useMemo(
    () => SECTIONS.find((sec) => sec.items.some((i) => !store.isChecked(i.id)))?.id ?? null,
    // 読み込み完了時点の状態で決める
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.ready],
  );
  const [openIds, setOpenIds] = useState<Set<string> | null>(null);
  const effectiveOpen = openIds ?? new Set(firstOpenId ? [firstOpenId] : []);
  const toggleOpen = (id: string) => {
    const next = new Set(effectiveOpen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setOpenIds(next);
  };

  // 開いている項目（シートを閉じるアニメーション中も中身を保つ）
  const [sheetId, setSheetId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const openItem = (id: string) => {
    setSheetId(id);
    setSheetOpen(true);
  };

  const totalDone = ALL_ITEMS.filter(({ item }) => store.isChecked(item.id)).length;
  const totalAll = ALL_ITEMS.length;
  const pct = totalAll ? totalDone / totalAll : 0;
  const R = 31;
  const C = 2 * Math.PI * R;

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const nextUp = useMemo(() => ALL_ITEMS.filter(({ item }) => !store.isChecked(item.id)).slice(0, 5), [s]);

  return (
    <>
      <div className="app" data-testid="app" data-ready={s.ready ? 'true' : 'false'}>
        <header className="top">
          <div className="bar cl-head">
            <div className="cl-head-text">
              <div className="cl-title">カナダワーホリ準備</div>
              <div className="cl-sub">
                {fmtMonthDay(DEPARTURE_DATE)}入国予定・期限 {fmtMonthDay(ENTRY_DEADLINE)}
              </div>
            </div>
            {s.user && (
              <button
                type="button"
                className="icon-btn glass cl-phrase-btn"
                aria-label="聴き取りにくいときのフレーズ"
                data-testid="phrase-button"
                onClick={() => openItem(PHRASE_ITEM_ID)}
              >
                <Speech />
              </button>
            )}
            <Avatar user={s.user} onClick={() => setMenu(true)} />
          </div>
        </header>

        <main className="list" data-testid="list">
          {!s.ready ? (
            <ListSkeleton />
          ) : !s.user ? (
            <LoginCard />
          ) : (
            <>
              <div className="cl-hero glass">
                <div className="cl-ring">
                  <svg viewBox="0 0 76 76">
                    <circle className="cl-ring-track" cx="38" cy="38" r={R} />
                    <circle className="cl-ring-bar" cx="38" cy="38" r={R} strokeDasharray={`${C * pct} ${C}`} />
                  </svg>
                  <div className="cl-ring-label" data-testid="progress">
                    {Math.round(pct * 100)}%
                  </div>
                </div>
                <div className="cl-hero-body">
                  <div className="cl-days" data-testid="days">
                    {days > 0 ? (
                      <>
                        {days}
                        <span>日後に入国</span>
                      </>
                    ) : days === 0 ? (
                      <>
                        今日<span>入国の日</span>
                      </>
                    ) : (
                      <>
                        {1 - days}
                        <span>日目（入国から）</span>
                      </>
                    )}
                  </div>
                  <div className="cl-phase" data-testid="done-count">
                    {totalDone}/{totalAll} 完了
                  </div>
                </div>
              </div>

              {nextUp.length > 0 && (
                <div className="cl-next glass" data-testid="next">
                  <div className="cl-card-title">次にやること</div>
                  {nextUp.map(({ item }) => (
                    <Item key={item.id} item={item} onOpen={openItem} />
                  ))}
                </div>
              )}

              <MemoCard onOpenItem={openItem} />

              {SECTIONS.map((sec) => (
                <Section
                  key={sec.id}
                  section={sec}
                  open={effectiveOpen.has(sec.id)}
                  onToggleOpen={() => toggleOpen(sec.id)}
                  onOpenItem={openItem}
                />
              ))}

              <p className="cl-foot">
                やり方は {fmtDate(SOURCES_CHECKED_ON)} に公式ページで確認した内容です。制度は変わるので、手続きの前にリンク先で最新の内容を確認してください。
              </p>
            </>
          )}
        </main>
      </div>

      <ItemSheet id={sheetId} open={sheetOpen} onClose={() => setSheetOpen(false)} onToast={show} />

      <Sheet open={menu} onClose={() => setMenu(false)} testid="menu" label="アカウント">
        <div className="menu-email" data-testid="menu-email">
          {s.user?.email}
        </div>
        <button
          type="button"
          className="btn btn-plain"
          data-testid="logout"
          onClick={async () => {
            setMenu(false);
            await store.logout();
          }}
        >
          <Logout />
          ログアウト
        </button>
      </Sheet>

      <Toast toast={toast} />
    </>
  );
}
