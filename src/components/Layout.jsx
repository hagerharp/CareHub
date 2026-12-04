import logoIcon from '../assets/logo-icon.png';
import React, { useState } from 'react';
import {
  ActivityIcon,
  BarChartIcon,
  BellIcon,
  BotIcon,
  CalendarIcon,
  ClockIcon,
  GlobeIcon,
  HeartPulseIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MenuIcon,
  MessageSquareIcon,
  SearchIcon,
  MoonIcon,
  SunIcon,
  ShieldIcon,
  StethoscopeIcon,
  UsersIcon,
} from './Icons';
import { Avatar } from './UI';
import { allowedPages } from '../permissions';
import { fmtTime } from '../time';

const TYPE_ICON = {
  ai: BotIcon,
  reschedule: CalendarIcon,
  op: HeartPulseIcon,
  doctor: StethoscopeIcon,
  event: ActivityIcon,
};

const loadSeen = () => {
  try {
    return JSON.parse(localStorage.getItem('ch_seen') || '[]');
  } catch {
    return [];
  }
};

export default function Layout({
  user,
  page,
  setPage,
  lang,
  setLang,
  theme,
  setTheme,
  t,
  onLogout,
  doctors,
  patients,
  appts,
  activity,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [showNotif, setShowNotif] = useState(false);
  const [seen, setSeen] = useState(loadSeen);

  const isDoctor = user.role === 'doctor';
  const isPatient = user.role === 'patient';

  const allNav = [
    { id: 'dash', label: t('dash'), icon: LayoutDashboardIcon },
    { id: 'doctors', label: t('doctors'), icon: StethoscopeIcon },
    { id: 'patients', label: t('patients'), icon: UsersIcon },
    { id: 'appointments', label: t('appointments'), icon: CalendarIcon },
    { id: 'operations', label: t('operations'), icon: HeartPulseIcon },
    { id: 'ai', label: t('ai'), icon: BotIcon },
    { id: 'wa', label: t('wa'), icon: MessageSquareIcon },
    { id: 'reports', label: t('reports'), icon: BarChartIcon },
    { id: 'users', label: t('users'), icon: ShieldIcon },
    { id: 'activity', label: t('activityLog'), icon: ClockIcon },
    { id: 'doc-dash', label: t('myDash'), icon: LayoutDashboardIcon },
    { id: 'doc-schedule', label: t('mySchedule'), icon: CalendarIcon },
    { id: 'doc-patients', label: t('myPatients'), icon: UsersIcon },
    { id: 'doc-availability', label: t('availability'), icon: ClockIcon },
    { id: 'doc-profile', label: t('myProfileReviews'), icon: StethoscopeIcon },
    { id: 'pat-dash', label: t('myDash'), icon: LayoutDashboardIcon },
    { id: 'pat-doctors', label: t('doctorsDirectory'), icon: StethoscopeIcon },
    { id: 'pat-ai', label: t('patientAi'), icon: BotIcon },
    { id: 'pat-profile', label: t('myProfile'), icon: UsersIcon },
  ];
  const allowed = allowedPages(user.role);
  const navItems = allNav.filter((n) => allowed.includes(n.id));

  const visibleActivity = isPatient
    ? activity.filter((a) => a.patientId === user.patientId)
    : activity;
  const unread = visibleActivity.filter((a) => !seen.includes(a.id)).length;
  const markAllRead = () => {
    const ids = visibleActivity.map((a) => a.id);
    setSeen(ids);
    try {
      localStorage.setItem('ch_seen', JSON.stringify(ids));
    } catch {
      /* ignore */
    }
  };

  // Scoped search results (Doctor/Patient only see their own data)
  const q = search.trim().toLowerCase();
  const visibleAppts = isDoctor
    ? appts.filter((a) => a.doctorId === user.doctorId)
    : isPatient
      ? appts.filter((a) => a.patientId === user.patientId)
      : appts;
  const visiblePatientIds = new Set(visibleAppts.map((a) => a.patientId));
  const visiblePatients = isDoctor
    ? patients.filter((p) => visiblePatientIds.has(p.id))
    : isPatient
      ? patients.filter((p) => p.id === user.patientId)
      : patients;

  const searchResults = q
    ? [
        ...visiblePatients
          .filter((p) => p.name.toLowerCase().includes(q) || (p.phone || '').includes(q))
          .slice(0, 3)
          .map((p) => ({
            id: `p-${p.id}`,
            label: lang === 'ar' && p.nameAr ? p.nameAr : p.name,
            sub: isPatient ? t('myProfile') : t('patient'),
            target: isDoctor ? 'doc-patients' : isPatient ? 'pat-profile' : 'patients',
          })),
        ...(!isDoctor
          ? doctors
              .filter(
                (d) =>
                  (!isPatient || !d.approvalStatus || d.approvalStatus === 'approved') &&
                  (d.name.toLowerCase().includes(q) ||
                    (d.nameAr || '').toLowerCase().includes(q) ||
                    d.spec.toLowerCase().includes(q) ||
                    (d.specAr || '').toLowerCase().includes(q))
              )
              .slice(0, 3)
              .map((d) => ({
                id: `d-${d.id}`,
                label: lang === 'ar' && d.nameAr ? d.nameAr : d.name,
                sub: lang === 'ar' && d.specAr ? d.specAr : d.spec,
                target: isPatient ? 'pat-doctors' : 'doctors',
              }))
          : []),
        ...visibleAppts
          .filter((a) => {
            const doc = doctors.find((d) => d.id === a.doctorId);
            return (
              (a.code || '').toLowerCase().includes(q) ||
              (isPatient &&
                ((doc?.name || '').toLowerCase().includes(q) ||
                  (doc?.spec || '').toLowerCase().includes(q)))
            );
          })
          .slice(0, 2)
          .map((a) => ({
            id: `a-${a.id}`,
            label: `${a.code} · ${a.date} ${a.time}`,
            sub: t('appointments'),
            target: isDoctor ? 'doc-schedule' : isPatient ? 'pat-dash' : 'appointments',
          })),
      ]
    : [];

  return (
    <div className="shell">
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
        <div className="side-head">
          <div className="side-brand">
            <div className="brand-mark">
              <img src={logoIcon} alt="CareHub" />
            </div>
            <div className="side-brand-text">
              <strong>{t('brandName')}</strong>
              <span>{t('brandSub')}</span>
            </div>
          </div>
          <button className="side-toggle" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle sidebar">
            <MenuIcon size={16} />
          </button>
        </div>

        <nav className="side-nav">
          {navItems.map((item) => {
            const IconComp = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-item ${page === item.id ? 'act' : ''}`}
                onClick={() => setPage(item.id)}
                title={collapsed ? item.label : undefined}
              >
                <IconComp size={18} />
                <span className="nav-label">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="side-foot">
          <div className="popover">
            <button className="side-btn" onClick={() => setShowNotif(!showNotif)} title={t('notifications')}>
              <BellIcon size={18} />
              <span className="side-label">{t('notifications')}</span>
              {unread > 0 && <span className="count-pill">{unread}</span>}
            </button>
            {showNotif && (
              <>
                <div className="notif-backdrop" onClick={() => setShowNotif(false)} />
                <div className="notif-panel">
                  <div className="notif-head">
                    <strong>{t('notifications')}</strong>
                    {unread > 0 && (
                      <button className="link-btn" onClick={markAllRead}>
                        {t('markRead')}
                      </button>
                    )}
                  </div>
                  <div className="notif-list">
                    {visibleActivity.length ? (
                      visibleActivity.slice(0, 8).map((a) => {
                        const NIcon = TYPE_ICON[a.type] || ActivityIcon;
                        return (
                          <div key={a.id} className={`notif-item ${seen.includes(a.id) ? '' : 'new'}`}>
                            <span className={`notif-ico n-${TYPE_ICON[a.type] ? a.type : 'event'}`}>
                              <NIcon size={15} />
                            </span>
                            <div>
                              <div className="notif-text">{a.text}</div>
                              <div className="notif-time">{fmtTime(a, lang)}</div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="notif-empty">{t('noNotif')}</div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <button className="side-btn" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} title="Language">
            <GlobeIcon size={18} />
            <span className="side-label">{lang === 'en' ? 'العربية' : 'English'}</span>
          </button>

          <button
            className="side-btn theme-btn"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title={theme === 'dark' ? t('lightModeBtn') : t('darkModeBtn')}
          >
            {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
            <span className="side-label">{theme === 'dark' ? t('lightModeBtn') : t('darkModeBtn')}</span>
          </button>

          <div className={`profile-card ${page === 'profile' || page === 'pat-profile' ? 'act' : ''}`}>
            <button
              className="pc-main"
              onClick={() => setPage(isPatient ? 'pat-profile' : 'profile')}
              title={t('myProfile')}
            >
              <Avatar name={user.name} initials={user.initials} />
              <div className="pc-text">
                <div className="pc-name">{lang === 'ar' && user.nameAr ? user.nameAr : user.name}</div>
                <div className="pc-role">{t(user.role)}</div>
              </div>
            </button>
            <button className="pc-out" onClick={onLogout} title={t('logout')}>
              <LogOutIcon size={16} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main">
        <div className="main-top">
          <div className="main-search">
            <SearchIcon size={16} />
            <input
              className="input"
              value={search}
              placeholder={t('searchPlaceholder')}
              onChange={(e) => setSearch(e.target.value)}
            />
            {q && (
              <>
                <div className="search-backdrop" onClick={() => setSearch('')} />
                <div className="search-dropdown">
                  {searchResults.length ? (
                    searchResults.map((r) => (
                      <button
                        key={r.id}
                        className="search-item"
                        onClick={() => {
                          setPage(r.target);
                          setSearch('');
                        }}
                      >
                        <span style={{ fontWeight: 500 }}>{r.label}</span>
                        <span className="badge b-blue">{r.sub}</span>
                      </button>
                    ))
                  ) : (
                    <div style={{ padding: 10, fontSize: '0.84rem', color: 'var(--mut)' }}>{t('none')}</div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
