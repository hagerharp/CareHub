import React from 'react';
import { DAYS } from '../data';
import {
  ActivityIcon,
  BotIcon,
  CalendarIcon,
  ClockIcon,
  HeartPulseIcon,
  StethoscopeIcon,
  UsersIcon,
} from './Icons';
import { Avatar, EmptyState, StatCard, StatusBadge } from './UI';

export default function Dashboard({
  t,
  lang,
  doctors,
  patients,
  appts,
  ops,
  activity,
  setPage,
}) {
  const today = DAYS[0];
  const todayAppts = appts.filter((a) => a.date === today);
  const aiBookedCount = appts.filter((a) => a.source === 'AI').length;
  const pendingCount = appts.filter((a) => a.status === 'Pending').length;
  const upcomingOpsCount = ops.filter((o) => o.status !== 'Cancelled' && o.status !== 'Completed').length;

  const recentAppts = [...appts]
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
    .slice(0, 5);
  const upcomingAppts = appts
    .filter((a) => a.date >= today && a.status !== 'Cancelled' && a.status !== 'Completed')
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 5);

  const getPatient = (id) => patients.find((p) => p.id === id);
  const getDoctor = (id) => doctors.find((d) => d.id === id);

  const availableDocs = doctors.filter((d) => d.available);
  const unavailableDocs = doctors.filter((d) => !d.available);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{t('dash')}</h1>
          <p className="page-sub">
            {lang === 'ar'
              ? 'نظرة عامة على عمليات المركز الطبي اليوم'
              : 'Central overview of your multi-specialty medical center'}
          </p>
        </div>
        <button className="btn btn-pri" onClick={() => setPage('appointments')}>
          <CalendarIcon size={16} />
          {t('newAppointment')}
        </button>
      </div>

      <div className="stats-grid">
        <StatCard
          title={t('todayAppts')}
          value={todayAppts.length}
          icon={<CalendarIcon size={20} />}
          tone="blue"
          sub={`${appts.length} ${t('all')}`}
        />
        <StatCard
          title={t('totalDoctors')}
          value={doctors.length}
          icon={<StethoscopeIcon size={20} />}
          tone="blue"
          sub={`${availableDocs.length} ${t('available')}`}
        />
        <StatCard
          title={t('totalPatients')}
          value={patients.length}
          icon={<UsersIcon size={20} />}
          tone="ok"
        />
        <StatCard
          title={t('aiBooked')}
          value={aiBookedCount}
          icon={<BotIcon size={20} />}
          tone="blue"
          sub={`${appts.length ? Math.round((aiBookedCount / appts.length) * 100) : 0}%`}
        />
        <StatCard
          title={t('pendingAppts')}
          value={pendingCount}
          icon={<ClockIcon size={20} />}
          tone="warn"
        />
        <StatCard
          title={t('upcomingOps')}
          value={upcomingOpsCount}
          icon={<HeartPulseIcon size={20} />}
          tone="err"
        />
      </div>

      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-title">
            <span>{t('recentAppts')}</span>
            <button className="btn btn-sm btn-soft" onClick={() => setPage('appointments')}>
              {t('viewAll')}
            </button>
          </div>
          {recentAppts.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('patient')}</th>
                    <th>{t('doctorLabel')}</th>
                    <th>{t('date')}</th>
                    <th>{t('status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAppts.map((a) => {
                    const pat = getPatient(a.patientId);
                    const doc = getDoctor(a.doctorId);
                    return (
                      <tr key={a.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>
                            {lang === 'ar' && pat?.nameAr ? pat.nameAr : pat?.name || '?'}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--mut)' }}>{a.code}</div>
                        </td>
                        <td>
                          <div>{lang === 'ar' && doc?.nameAr ? doc.nameAr : doc?.name || '?'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--mut)' }}>
                            {lang === 'ar' && doc?.specAr ? doc.specAr : doc?.spec}
                          </div>
                        </td>
                        <td>
                          <div>{a.date}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--mut)' }}>{a.time}</div>
                        </td>
                        <td>
                          <StatusBadge status={a.status} t={t} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={<CalendarIcon size={28} />} title={t('none')} />
          )}
        </div>

        <div className="card">
          <div className="card-title">
            <span>{t('upcomingAppts')}</span>
            <button className="btn btn-sm btn-soft" onClick={() => setPage('appointments')}>
              {t('viewAll')}
            </button>
          </div>
          {upcomingAppts.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {upcomingAppts.map((a) => {
                const pat = getPatient(a.patientId);
                const doc = getDoctor(a.doctorId);
                return (
                  <div
                    key={a.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'var(--soft)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Avatar name={pat?.name || '?'} />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                          {lang === 'ar' && pat?.nameAr ? pat.nameAr : pat?.name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--mut)' }}>
                          {lang === 'ar' && doc?.nameAr ? doc.nameAr : doc?.name} · {a.date} {a.time}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {a.source === 'AI' && <span className="badge b-blue">AI</span>}
                      <StatusBadge status={a.status} t={t} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState icon={<ClockIcon size={28} />} title={t('none')} />
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>{t('doctorsOverview')}</span>
            <span className="badge b-ok">
              {availableDocs.length} {t('available')} · {unavailableDocs.length} {t('unavailable')}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {doctors.map((d) => (
              <div
                key={d.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 0',
                  borderBottom: '1px solid var(--bd)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar name={d.name} initials={d.initials} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                      {lang === 'ar' && d.nameAr ? d.nameAr : d.name}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--mut)' }}>
                      {lang === 'ar' && d.specAr ? d.specAr : d.spec} · {d.workingHours}
                    </div>
                  </div>
                </div>
                <StatusBadge status={d.available ? 'Available' : 'Unavailable'} t={t} />
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-title">
              <span>{t('aiActivity')}</span>
              <button className="btn btn-sm btn-soft" onClick={() => setPage('ai')}>
                <BotIcon size={14} />
                {t('ai')}
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--pri)' }}>
                  {aiBookedCount}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--mut)' }}>
                  {lang === 'ar'
                    ? 'موعد تم حجزه تلقائيًا عبر المساعد الذكي'
                    : 'Appointments booked automatically via AI Agent'}
                </div>
              </div>
              <div className="stat-icon tone-blue">
                <BotIcon size={22} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">
              <span>{t('recentActivity')}</span>
              <ActivityIcon size={16} />
            </div>
            {activity.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {activity.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 10,
                      fontSize: '0.84rem',
                      paddingBottom: 8,
                      borderBottom: '1px solid var(--bd)',
                    }}
                  >
                    <span>{item.text}</span>
                    <span style={{ color: 'var(--mut)', whiteSpace: 'nowrap', fontSize: '0.76rem' }}>
                      {item.time}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={<ActivityIcon size={24} />} title={t('none')} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
