import React, { useState } from 'react';
import { DAYS, SLOTS } from '../data';
import {
  BotIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  PhoneIcon,
  SparklesIcon,
  UsersIcon,
  XCircleIcon,
} from './Icons';
import { Avatar, DoctorAvatar, EmptyState, Modal, StatCard, StatusBadge } from './UI';
import DoctorProfileEditor from './DoctorProfileEditor';

export default function DoctorPortal({
  user,
  page,
  setPage,
  t,
  lang,
  doctors,
  setDoctors,
  patients,
  appts,
  setAppts,
  reviews = [],
  setReviews,
  notify,
}) {
  const doctor = doctors.find((d) => d.id === user.doctorId) || doctors[0];
  const [period, setPeriod] = useState('today'); // today | tomorrow | week
  const [selectedAppt, setSelectedAppt] = useState(null);

  // Strict data isolation: only appointments belonging to this logged-in doctor
  const myAppts = appts.filter((a) => a.doctorId === doctor.id);
  const myPatientIds = new Set(myAppts.map((a) => a.patientId));
  const myPatients = patients.filter((p) => myPatientIds.has(p.id));

  const today = DAYS[0];
  const tomorrow = DAYS[1];
  const todayAppts = myAppts
    .filter((a) => a.date === today)
    .sort((a, b) => a.time.localeCompare(b.time));

  const filteredAppts = myAppts
    .filter((a) => {
      if (period === 'today') return a.date === today;
      if (period === 'tomorrow') return a.date === tomorrow;
      return a.date >= today && a.date <= DAYS[6];
    })
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  const completedToday = todayAppts.filter((a) => a.status === 'Completed').length;
  const upcomingToday = todayAppts.filter((a) => ['Confirmed', 'Pending', 'Rescheduled'].includes(a.status)).length;
  const cancelledToday = todayAppts.filter((a) => a.status === 'Cancelled').length;
  const pendingTotal = myAppts.filter((a) => a.status === 'Pending').length;

  const getPatient = (id) => patients.find((p) => p.id === id);

  const markStatus = (id, status) => {
    setAppts((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    if (selectedAppt?.id === id) setSelectedAppt({ ...selectedAppt, status });
    notify(t(status), 'ok');
  };

  const toggleAvailability = () => {
    setDoctors((prev) =>
      prev.map((d) => (d.id === doctor.id ? { ...d, available: !d.available } : d))
    );
    notify(doctor.available ? t('unavailable') : t('available'), 'ok');
  };

  const toggleSlot = (slot) => {
    setDoctors((prev) =>
      prev.map((d) => {
        if (d.id !== doctor.id) return d;
        const slots = d.slots.includes(slot)
          ? d.slots.filter((s) => s !== slot)
          : [...d.slots, slot].sort();
        return { ...d, slots };
      })
    );
  };

  // Doctor Header Banner
  const DoctorBanner = () => (
    <div
      className="card"
      style={{
        marginBottom: 20,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <DoctorAvatar doctor={doctor} large />
        <div>
          <div style={{ fontSize: '0.8rem', color: 'var(--pri)', fontWeight: 600 }}>
            {t('welcomeDoctor')} · {today}
          </div>
          <h1 style={{ margin: '2px 0', fontSize: '1.35rem' }}>
            {lang === 'ar' && doctor.nameAr ? doctor.nameAr : doctor.name}
          </h1>
          <div style={{ fontSize: '0.86rem', color: 'var(--mut)' }}>
            {lang === 'ar' && doctor.specAr ? doctor.specAr : doctor.spec} · {doctor.workingHours}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <StatusBadge status={doctor.available ? 'Available' : 'Unavailable'} t={t} />
        <button className="btn btn-sm btn-soft" onClick={toggleAvailability}>
          {doctor.available ? t('deactivate') : t('activate')}
        </button>
        {setPage && page !== 'doc-profile' && (
          <button className="btn btn-sm btn-pri" onClick={() => setPage('doc-profile')}>
            {t('manageProfile')}
          </button>
        )}
      </div>
    </div>
  );

  if (page === 'doc-profile') {
    return (
      <div>
        <DoctorBanner />
        <DoctorProfileEditor
          user={user}
          doctor={doctor}
          doctors={doctors}
          setDoctors={setDoctors}
          patients={patients}
          appts={appts}
          reviews={reviews}
          setReviews={setReviews}
          t={t}
          lang={lang}
          notify={notify}
        />
      </div>
    );
  }

  if (page === 'doc-patients') {
    return (
      <div>
        <DoctorBanner />
        <div className="card">
          <div className="card-title">
            <span>{t('myPatients')}</span>
            <span className="badge b-blue">{myPatients.length}</span>
          </div>
          {myPatients.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('patient')}</th>
                    <th>{t('phone')}</th>
                    <th>{t('totalVisits')}</th>
                    <th>{t('lastAppt')}</th>
                  </tr>
                </thead>
                <tbody>
                  {myPatients.map((p) => {
                    const pAppts = myAppts.filter((a) => a.patientId === p.id);
                    const last = [...pAppts].sort((a, b) => b.date.localeCompare(a.date))[0];
                    return (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 600 }}>
                          {lang === 'ar' && p.nameAr ? p.nameAr : p.name}
                        </td>
                        <td>
                          <bdi>{p.phone}</bdi>
                        </td>
                        <td>{pAppts.length}</td>
                        <td>{last ? `${last.date} ${last.time}` : '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={<UsersIcon size={28} />} title={t('none')} />
          )}
        </div>
      </div>
    );
  }

  if (page === 'doc-availability') {
    return (
      <div>
        <DoctorBanner />
        <div className="card">
          <div className="card-title">
            <span>{t('availability')}</span>
            <StatusBadge status={doctor.available ? 'Available' : 'Unavailable'} t={t} />
          </div>
          <p style={{ color: 'var(--mut)', fontSize: '0.88rem', marginTop: 0 }}>
            {t('workingDays')}: <strong>{doctor.workingDays.join(', ')}</strong> · {t('workingHours')}:{' '}
            <strong>{doctor.workingHours}</strong> · {t('consultDuration')}:{' '}
            <strong>{doctor.consultationDuration} {t('minutes')}</strong>
          </p>
          <div style={{ fontSize: '0.84rem', color: 'var(--mut)', marginBottom: 10 }}>{t('schedule')}</div>
          <div className="chip-grid">
            {SLOTS.map((s) => (
              <button
                key={s}
                className={`slot-chip ${doctor.slots.includes(s) ? 'on' : ''}`}
                onClick={() => toggleSlot(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Default: doc-dash or doc-schedule
  return (
    <div>
      <DoctorBanner />

      {page === 'doc-dash' && (
        <div className="stats-grid">
          <StatCard title={t('todayAppts')} value={todayAppts.length} icon={<CalendarIcon size={20} />} tone="blue" />
          <StatCard title={t('completedAppts')} value={completedToday} icon={<CheckCircleIcon size={20} />} tone="ok" />
          <StatCard title={t('upcomingAppts')} value={upcomingToday} icon={<ClockIcon size={20} />} tone="blue" />
          <StatCard title={t('cancelledAppts')} value={cancelledToday} icon={<XCircleIcon size={20} />} tone="err" />
          <StatCard title={t('pendingAppts')} value={pendingTotal} icon={<SparklesIcon size={20} />} tone="warn" />
        </div>
      )}

      <div className="grid-2-wide">
        <div className="card">
          <div className="card-title" style={{ flexWrap: 'wrap' }}>
            <span>{period === 'today' ? t('todaysSchedule') : t('weeklySchedule')}</span>
            <div className="tabs">
              {['today', 'tomorrow', 'week'].map((p) => (
                <button
                  key={p}
                  className={`tab ${period === p ? 'act' : ''}`}
                  onClick={() => setPeriod(p)}
                >
                  {p === 'today' ? t('today') : p === 'tomorrow' ? t('tomorrow') : t('thisWeek')}
                </button>
              ))}
            </div>
          </div>

          {filteredAppts.length ? (
            filteredAppts.map((a) => {
              const pat = getPatient(a.patientId);
              const isCompleted = a.status === 'Completed';
              return (
                <div
                  key={a.id}
                  className={`timeline-item ${isCompleted ? 'is-completed' : ''}`}
                  onClick={() => setSelectedAppt(a)}
                >
                  <div className="timeline-time">
                    <div>{a.time}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--mut)', fontWeight: 500 }}>
                      {a.date.slice(5)}
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.96rem' }}>
                        {lang === 'ar' && pat?.nameAr ? pat.nameAr : pat?.name || '?'}
                      </strong>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {a.source === 'AI' ? (
                          <span className="badge b-blue">
                            <BotIcon size={12} /> {t('aiBookedBadge')}
                          </span>
                        ) : (
                          <span className="badge b-mut">{t('manualBadge')}</span>
                        )}
                        <StatusBadge status={a.status} t={t} />
                      </div>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--mut)', marginTop: 4, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                      <span>{t(a.type)}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <PhoneIcon size={13} />
                        <bdi>{pat?.phone}</bdi>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <EmptyState icon={<CalendarIcon size={28} />} title={t('noApptsToday')} />
          )}
        </div>

        <div className="card">
          <div className="card-title">
            <span>{t('availability')}</span>
            <StatusBadge status={doctor.available ? 'Available' : 'Unavailable'} t={t} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.86rem' }}>
            <div>
              <div style={{ color: 'var(--mut)', fontSize: '0.78rem' }}>{t('workingDays')}</div>
              <strong>{doctor.workingDays.join(', ')}</strong>
            </div>
            <div>
              <div style={{ color: 'var(--mut)', fontSize: '0.78rem' }}>{t('workingHours')}</div>
              <strong>{doctor.workingHours}</strong>
            </div>
            <div>
              <div style={{ color: 'var(--mut)', fontSize: '0.78rem' }}>{t('consultDuration')}</div>
              <strong>{doctor.consultationDuration} {t('minutes')}</strong>
            </div>
            {!doctor.available && (
              <div className="badge b-err" style={{ whiteSpace: 'normal', padding: '8px 10px' }}>
                {lang === 'ar'
                  ? 'حالتك حاليًا غير متاح — لن يتم حجز مواعيد جديدة.'
                  : 'You are currently marked Unavailable — new slots are paused.'}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(selectedAppt)}
        onClose={() => setSelectedAppt(null)}
        title={t('appointmentDetails')}
      >
        {selectedAppt && (() => {
          const pat = getPatient(selectedAppt.patientId);
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge b-blue">{selectedAppt.code}</span>
                <StatusBadge status={selectedAppt.status} t={t} />
              </div>
              <div className="appt-meta-box">
                <div><strong>{t('patient')}:</strong> {lang === 'ar' && pat?.nameAr ? pat.nameAr : pat?.name}</div>
                <div><strong>{t('phone')}:</strong> <bdi>{pat?.phone}</bdi></div>
                <div><strong>{t('date')}:</strong> {selectedAppt.date} · {selectedAppt.time}</div>
                <div><strong>{t('appointmentType')}:</strong> {t(selectedAppt.type)}</div>
                <div><strong>{t('bookingSource')}:</strong> {selectedAppt.source === 'AI' ? t('aiBookedBadge') : t('manualBadge')}</div>
                {selectedAppt.notes && <div><strong>{t('notes')}:</strong> {selectedAppt.notes}</div>}
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                {selectedAppt.status !== 'Completed' && selectedAppt.status !== 'Cancelled' && (
                  <button
                    className="btn btn-ok btn-sm"
                    onClick={() => markStatus(selectedAppt.id, 'Completed')}
                  >
                    <CheckCircleIcon size={15} /> {t('complete')}
                  </button>
                )}
                <button className="btn btn-sm" onClick={() => setSelectedAppt(null)}>
                  {t('close')}
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
