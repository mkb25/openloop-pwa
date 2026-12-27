import { useEffect, useMemo, useState } from 'react';
import { AppState, OpenLoopCategory, OpenLoopItem, OpenLoopStatus, ViewId } from './types';
import { addDaysIso, isEvening, makeId, todayKey } from './utils/dates';
import { loadState, resetState, saveState } from './utils/storage';
import {
  fetchGoogleUserProfile,
  GoogleUserProfile,
  isGoogleConfigured,
  requestGoogleAccessToken,
  revokeGoogleToken,
} from './utils/googleAuth';
import { loadStateFromDrive, saveStateToDrive } from './utils/googleDrive';
import { syncDeadlinesToCalendar } from './utils/googleCalendar';
import { ResumeCard } from './components/ResumeCard';
import { GroceryView } from './components/GroceryView';
import { OpenLoopView } from './components/OpenLoopView';
import { EndOfDayView } from './components/EndOfDayView';
import { HomeView } from './components/HomeView';
import { QuickAddFab } from './components/QuickAddFab';
import { IconBook, IconCode, IconGroceries, IconHome, IconMoon, IconSun } from './components/Icons';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [lastDayView, setLastDayView] = useState<Exclude<ViewId, 'eod'>>('home');

  function selectView(view: ViewId) {
    if (view === 'eod') {
      if (activeView === 'eod') {
        setActiveView(lastDayView);
      } else {
        setLastDayView(activeView);
        setActiveView('eod');
      }
      return;
    }
    setLastDayView(view);
    setActiveView(view);
  }
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [googleUser, setGoogleUser] = useState<GoogleUserProfile | null>(null);
  const [syncStatus, setSyncStatus] = useState<string>('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [hasUnsyncedChanges, setHasUnsyncedChanges] = useState(false);

  useEffect(() => {
    saveState(state);
    if (googleToken) {
      setHasUnsyncedChanges(true);
    }
  }, [state]);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return window.localStorage.getItem('openloop.v1.theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('openloop.v1.theme', theme);
    } catch {
      // ignore storage restrictions
    }
  }, [theme]);

  useEffect(() => {
    document.body.dataset.theme = activeView === 'eod' ? 'dusk' : theme;
  }, [activeView, theme]);

  const counts = useMemo(() => {
    const groceryPending = state.groceryItems.filter((i) => !i.bought).length;
    const devPending = state.openLoops.filter(
      (i) => i.view === 'dev' && (i.status === 'active' || i.status === 'paused')
    ).length;
    const lifePending = state.openLoops.filter(
      (i) => i.view === 'life' && (i.status === 'active' || i.status === 'paused')
    ).length;
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const dueSoon = state.openLoops.filter((i) => {
      if (!i.deadline || i.status === 'done' || i.status === 'blocked') return false;
      const [y, m, d] = i.deadline.split('-').map(Number);
      const diffDays = Math.round((new Date(y, m - 1, d).getTime() - now.getTime()) / 86400000);
      return diffDays <= 3;
    }).length;
    return {
      groceries: groceryPending,
      dev: devPending,
      life: lifePending,
      dueSoon,
      eod: groceryPending + devPending + lifePending,
    };
  }, [state]);

  const eodHour = state.eodHour ?? 18;
  const showEveningBanner =
    activeView !== 'eod' &&
    isEvening(new Date(), eodHour) &&
    state.eodDismissedDate !== todayKey() &&
    counts.eod > 0;

  function handleAddWindow(label: string, days: number) {
    const now = new Date();
    const id = makeId('gw');
    setState((prev) => ({
      ...prev,
      groceryWindows: [
        {
          id,
          label,
          days,
          startsAt: now.toISOString(),
          endsAt: addDaysIso(now, days),
        },
        ...prev.groceryWindows,
      ],
    }));
  }

  function handleDeleteWindow(windowId: string) {
    setState((prev) => ({
      ...prev,
      groceryWindows: prev.groceryWindows.filter((w) => w.id !== windowId),
      groceryItems: prev.groceryItems.filter((i) => i.windowId !== windowId),
    }));
  }

  function handleAddGrocery(windowId: string, name: string, quantity: string) {
    setState((prev) => ({
      ...prev,
      groceryItems: [
        {
          id: makeId('gi'),
          windowId,
          name,
          quantity: quantity || undefined,
          bought: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.groceryItems,
      ],
    }));
  }

  function handleToggleGrocery(id: string) {
    setState((prev) => ({
      ...prev,
      groceryItems: prev.groceryItems.map((item) =>
        item.id === id ? { ...item, bought: !item.bought } : item
      ),
    }));
  }

  function handleDeleteGrocery(id: string) {
    setState((prev) => ({
      ...prev,
      groceryItems: prev.groceryItems.filter((item) => item.id !== id),
    }));
  }

  function handleAddLoop(draft: {
    view: 'dev' | 'life';
    category: OpenLoopCategory;
    title: string;
    status: OpenLoopStatus;
    pauseNote: string;
    deadline?: string;
  }) {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      openLoops: [
        {
          id: makeId('ol'),
          ...draft,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...prev.openLoops,
      ],
    }));
  }

  function handleUpdateLoop(
    id: string,
    patch: Partial<Pick<OpenLoopItem, 'status' | 'pauseNote' | 'deadline' | 'title'>>
  ) {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      openLoops: prev.openLoops.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: nowIso } : item
      ),
    }));
  }

  function handleDeleteLoop(id: string) {
    setState((prev) => ({
      ...prev,
      openLoops: prev.openLoops.filter((item) => item.id !== id),
    }));
  }

  function handleToggleTheme() {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    if (activeView === 'eod') {
      setActiveView(lastDayView);
    }
  }

  function handleResetDemo() {
    if (window.confirm('Reset to sample demo data? Current local changes will be replaced.')) {
      setState(resetState());
    }
  }

  async function runGoogleSync(token: string) {
    setSyncBusy(true);
    setSyncStatus('Syncing…');
    try {
      await saveStateToDrive(token, state);
      const { synced } = await syncDeadlinesToCalendar(token, state.openLoops);
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setHasUnsyncedChanges(false);
      setSyncStatus(`Synced ${time} · ${synced} calendar event${synced === 1 ? '' : 's'}`);
    } catch (err) {
      setHasUnsyncedChanges(true);
      setSyncStatus(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncBusy(false);
    }
  }

  async function handleConnectGoogle() {
    if (!isGoogleConfigured()) {
      setSyncStatus('Set VITE_GOOGLE_CLIENT_ID in .env to enable sync.');
      return;
    }
    setSyncBusy(true);
    setSyncStatus('Connecting…');
    try {
      const token = await requestGoogleAccessToken('consent');
      setGoogleToken(token);
      fetchGoogleUserProfile(token).then((profile) => setGoogleUser(profile));
      const remoteState = await loadStateFromDrive(token);
      if (remoteState) {
        setState(remoteState);
        const { synced } = await syncDeadlinesToCalendar(token, remoteState.openLoops);
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setHasUnsyncedChanges(false);
        setSyncStatus(`Pulled ${time} · ${synced} calendar event${synced === 1 ? '' : 's'}`);
      } else {
        await runGoogleSync(token);
      }
    } catch (err) {
      setSyncStatus(err instanceof Error ? err.message : 'Sign-in failed.');
      setSyncBusy(false);
    } finally {
      setSyncBusy(false);
    }
  }

  async function handleSignOutGoogle() {
    if (googleToken) {
      await revokeGoogleToken(googleToken);
    }
    setGoogleToken(null);
    setGoogleUser(null);
    setHasUnsyncedChanges(false);
    setSyncStatus('Disconnected (local mode)');
  }

  const navItems: { id: ViewId; label: string; badge: number; urgent?: boolean; icon: JSX.Element }[] = [
    { id: 'home', label: 'Home', badge: counts.dueSoon, urgent: counts.dueSoon > 0, icon: <IconHome /> },
    { id: 'groceries', label: 'Groceries', badge: counts.groceries, icon: <IconGroceries /> },
    { id: 'dev', label: 'Dev list', badge: counts.dev, icon: <IconCode /> },
    { id: 'life', label: 'Life', badge: counts.life, icon: <IconBook /> },
    { id: 'eod', label: 'End of Day', badge: counts.eod, icon: <IconMoon /> },
  ];

  return (
    <div className={`app-shell ${activeView === 'eod' ? 'app-shell--dusk' : ''}`}>
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand brand--with-action">
          <div className="brand__left">
            <div className="brand__mark" aria-hidden="true">
              <span className="brand__dot" />
            </div>
            <div>
              <div className="brand__name">OpenLoop</div>
              <div className="brand__tag">v1 Local PWA</div>
            </div>
          </div>
          <button
            type="button"
            className="theme-icon-btn"
            onClick={handleToggleTheme}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? <IconMoon size={15} /> : <IconSun size={15} />}
          </button>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => (
            <div key={item.id}>
              {item.id === 'eod' && <div className="nav-divider" aria-hidden="true" />}
              <button
                type="button"
                className={`nav-btn nav-btn--full ${
                  item.id === 'eod' ? 'nav-btn--eod-clean' : ''
                } ${activeView === item.id ? 'nav-btn--active' : ''}`}
                onClick={() => selectView(item.id)}
              >
                <span className="nav-btn__label">
                  <span className="nav-btn__symbol">{item.icon}</span>
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span className={`nav-btn__count ${item.urgent ? 'nav-btn__count--urgent' : ''}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            </div>
          ))}
        </nav>

        <div className="sidebar__footer">
          <div className="sync-box">
            {googleToken ? (
              <>
                <div className="sync-profile">
                  <button
                    type="button"
                    className={`sync-avatar-btn ${
                      syncBusy
                        ? 'sync-avatar-btn--syncing'
                        : hasUnsyncedChanges
                        ? 'sync-avatar-btn--unsynced'
                        : 'sync-avatar-btn--synced'
                    }`}
                    disabled={syncBusy}
                    onClick={() => runGoogleSync(googleToken)}
                    title={
                      syncBusy
                        ? 'Syncing with Google…'
                        : hasUnsyncedChanges
                        ? 'Unsynced changes — click avatar to sync'
                        : 'All changes synced — click to sync again'
                    }
                    aria-label="Sync with Google"
                  >
                    {googleUser?.picture ? (
                      <img
                        src={googleUser.picture}
                        alt={googleUser.name}
                        className="sync-profile__avatar"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="sync-profile__fallback" aria-hidden="true">
                        {(googleUser?.name || 'G').charAt(0).toUpperCase()}
                      </span>
                    )}
                  </button>
                  <div className="sync-profile__info">
                    <span className="sync-profile__name">{googleUser?.name || 'Google user'}</span>
                    {googleUser?.email && (
                      <span className="sync-profile__email">{googleUser.email}</span>
                    )}
                  </div>
                </div>
                {syncStatus && <p className="sync-box__status">{syncStatus}</p>}
                <button
                  type="button"
                  className="reset-link sync-signout-row"
                  disabled={syncBusy}
                  onClick={handleSignOutGoogle}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn--xs btn--secondary sync-box__connect"
                  disabled={syncBusy}
                  onClick={handleConnectGoogle}
                >
                  {syncBusy ? 'Connecting…' : 'Connect Google'}
                </button>
                {syncStatus && <p className="sync-box__status">{syncStatus}</p>}
              </>
            )}
          </div>
          <p className="local-note">Stored locally · optional Google sync</p>
          <button type="button" className="reset-link reset-link--danger" onClick={handleResetDemo}>
            Reset demo data
          </button>
        </div>
      </aside>

      <header className="mobile-header" aria-label="Mobile header">
        <span className="brand__name">OpenLoop</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="theme-icon-btn"
            onClick={handleToggleTheme}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? <IconMoon size={15} /> : <IconSun size={15} />}
          </button>
          {googleToken ? (
          <button
            type="button"
            className={`sync-avatar-btn ${
              syncBusy
                ? 'sync-avatar-btn--syncing'
                : hasUnsyncedChanges
                ? 'sync-avatar-btn--unsynced'
                : 'sync-avatar-btn--synced'
            }`}
            disabled={syncBusy}
            onClick={() => runGoogleSync(googleToken)}
            aria-label="Sync with Google"
          >
            {googleUser?.picture ? (
              <img
                src={googleUser.picture}
                alt={googleUser.name}
                className="sync-profile__avatar"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="sync-profile__fallback" aria-hidden="true">
                {(googleUser?.name || 'G').charAt(0).toUpperCase()}
              </span>
            )}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn--xs btn--secondary"
            disabled={syncBusy}
            onClick={handleConnectGoogle}
          >
            Connect
          </button>
        )}
        </div>
      </header>

      <main className="main-content">
        {showEveningBanner && (
          <div className="eod-banner" role="status">
            <div>
              <strong>Evening check-in ready:</strong> {counts.eod} pending item
              {counts.eod === 1 ? '' : 's'} across groceries, dev, and personal goals.
            </div>
            <div className="eod-banner__actions">
              <button
                type="button"
                className="btn btn--xs btn--amber"
                onClick={() => setActiveView('eod')}
              >
                Open End of Day
              </button>
              <button
                type="button"
                className="icon-btn icon-btn--light"
                aria-label="Dismiss evening banner"
                onClick={() =>
                  setState((prev) => ({ ...prev, eodDismissedDate: todayKey() }))
                }
              >
                ×
              </button>
            </div>
          </div>
        )}

        {activeView !== 'eod' && activeView !== 'groceries' && activeView !== 'home' && (
          <ResumeCard
            items={state.openLoops}
            onJumpToView={(view) => setActiveView(view)}
            onMarkActive={(id) => handleUpdateLoop(id, { status: 'active' })}
            onMarkDone={(id) => handleUpdateLoop(id, { status: 'done' })}
          />
        )}

        {activeView === 'home' && (
          <HomeView
            windows={state.groceryWindows}
            groceryItems={state.groceryItems}
            openLoops={state.openLoops}
            onToggleGrocery={handleToggleGrocery}
            onUpdateLoopStatus={(id, status) => handleUpdateLoop(id, { status })}
            onJumpToView={(view) => setActiveView(view)}
          />
        )}

        {activeView === 'groceries' && (
          <GroceryView
            windows={state.groceryWindows}
            items={state.groceryItems}
            onAddWindow={handleAddWindow}
            onDeleteWindow={handleDeleteWindow}
            onAddItem={handleAddGrocery}
            onToggleItem={handleToggleGrocery}
            onDeleteItem={handleDeleteGrocery}
          />
        )}

        {activeView === 'dev' && (
          <OpenLoopView
            view="dev"
            title="Dev list"
            subtitle="Ongoing engineering tasks with status (active, paused, blocked, done) and exact context notes."
            items={state.openLoops}
            onAdd={handleAddLoop}
            onUpdate={handleUpdateLoop}
            onDelete={handleDeleteLoop}
          />
        )}

        {activeView === 'life' && (
          <OpenLoopView
            view="life"
            title="Life & Growth"
            subtitle="Books, courses, and personal side projects — capture the hook that pulls you back."
            items={state.openLoops}
            onAdd={handleAddLoop}
            onUpdate={handleUpdateLoop}
            onDelete={handleDeleteLoop}
          />
        )}

        {activeView === 'eod' && (
          <EndOfDayView
            windows={state.groceryWindows}
            groceryItems={state.groceryItems}
            openLoops={state.openLoops}
            eodHour={eodHour}
            onChangeEodHour={(hour) =>
              setState((prev) => ({ ...prev, eodHour: hour }))
            }
            onBack={() => setActiveView(lastDayView)}
            onToggleGrocery={handleToggleGrocery}
            onUpdateLoopStatus={(id, status) => handleUpdateLoop(id, { status })}
            onJumpToView={(view) => selectView(view)}
          />
        )}
      </main>

      {activeView === 'home' && (
        <QuickAddFab
          windows={state.groceryWindows}
          onAddGrocery={handleAddGrocery}
          onAddLoop={handleAddLoop}
        />
      )}

      <nav className="mobile-tabbar" aria-label="Mobile navigation">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`mobile-tab ${
              item.id === 'eod' ? 'mobile-tab--eod' : ''
            } ${activeView === item.id ? 'mobile-tab--active' : ''}`}
            onClick={() => setActiveView(item.id)}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
