import React, { useState } from 'react';
import { DAYS, SLOTS } from '../data';
import { api } from '../services';
import { BotIcon, CalendarIcon, ClockIcon, PhoneIcon, PlusIcon, SearchIcon } from './Icons';
import { Avatar, ConfirmDialog, EmptyState, Modal, StatusBadge } from './UI';

export default function Appointments({
  t,
  lang,
  doctors,
  patients,
  appts,
  setAppts,
  logActivity,
  notify,
}) {
  const [viewMode, setViewMode] = useState('cards'); // cards | list | calendar | daily | weekly | monthly
  const [docFilter, setDocFilter] = useState('all');
  const [specFilter, setSpecFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');

  const [showNew, setShowNew] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [form, setForm] = useState({
    patientId: patients[0]?.id || 1,
    doctorId: doctors[0]?.id || 1,
    date: DAYS[0],
    time: '',
    type: 'New Consultation',
    source: 'Reception',
    notes: '',
  });

  const getPatient = (id) => patients.find((p) => p.id === id);
  const getDoctor = (id) => doctors.find((d) => d.id === id);

  const specialties = [...new Set(doctors.map((d) => d.spec))];
  const selectedDoc = getDoctor(form.doctorId) || doctors[0];
  const freeSlots = api.getAvailableSlots(selectedDoc, form.date, appts);

  const filtered = appts
    .filter((a) => {
      const doc = getDoctor(a.doctorId);
      const pat = getPatient(a.patientId);
      const q = search.trim().toLowerCase();
      if (docFilter !== 'all' && a.doctorId !== Number(docFilter)) return false;
      if (specFilter !== 'all' && doc?.spec !== specFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (sourceFilter !== 'all' && a.source !== sourceFilter) return false;
      if (dateFilter && a.date !== dateFilter) return false;
      if (viewMode === 'daily' && a.date !== (dateFilter || DAYS[0])) return false;
      if (viewMode === 'weekly' && (a.date < DAYS[0] || a.date > DAYS[6])) return false;
      if (viewMode === 'monthly' && !a.date.startsWith((dateFilter || DAYS[0]).slice(0, 7))) return false;
      if (
        q &&
        !pat?.name.toLowerCase().includes(q) &&
        !(a.code || '').toLowerCase().includes(q) &&
        !doc?.name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  const bookAppointment = (e) => {
    e.preventDefault();
    if (!form.time) return;
    // Double-booking prevention check
    const conflict = appts.some(
      (a) =>
        a.doctorId === form.doctorId &&
        a.date === form.date &&
        a.time === form.time &&
        a.status !== 'Cancelled'
    );
    if (conflict) {
      notify(t('slotTaken'), 'err');
      return;
    }
    const code = `APT-${1000 + appts.length + 1}`;
    const newAppt = {
      id: Date.now(),
      code,
      ...form,
      status: 'Confirmed',
      reminder24h: 'Pending',
      reminder2h: 'Pending',
    };
    setAppts((prev) => [...prev, newAppt]);
    logActivity(`Booked ${code} for ${getPatient(form.patientId)?.name} with ${selectedDoc?.name}`);
    notify(t('book'), 'ok');
    setShowNew(false);
    setForm({ ...form, time: '', notes: '' });
  };

  const updateStatus = (id, status) => {
    setAppts((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    logActivity(`Appointment #${id} marked ${status}`);
    notify(t(status), 'ok');
  };

  const calDoctor = docFilter !== 'all' ? getDoctor(Number(docFilter)) : doctors[0];

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{t('appointments')}</h1>
          <p className="page-sub">
            {filtered.length} {t('appointments')}
          </p>
        </div>
        <button className="btn btn-pri" onClick={() => setShowNew(true)}>
          <PlusIcon size={16} />
          {t('newAppointment')}
        </button>
      </div>

      {/* Views + Filters */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div className="tabs">
            {[
              ['cards', t('cardView')],
              ['list', t('listView')],
              ['calendar', t('calendarView')],
              ['daily', t('dailyView')],
              ['weekly', t('weeklyView')],
              ['monthly', t('monthlyView')],
            ].map(([id, label]) => (
              <button
                key={id}
                className={`tab ${viewMode === id ? 'act' : ''}`}
                onClick={() => setViewMode(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', minWidth: 220 }}>
            <SearchIcon
              size={15}
              style={{
                position: 'absolute',
                insetInlineStart: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--mut)',
              }}
            />
            <input
              className="input"
              style={{ paddingInlineStart: 34 }}
              placeholder={t('search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <select className="select" style={{ width: 'auto' }} value={docFilter} onChange={(e) => setDocFilter(e.target.value)}>
            <option value="all">{t('doctorLabel')}: {t('all')}</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>{lang === 'ar' && d.nameAr ? d.nameAr : d.name}</option>
            ))}
          </select>

          <select className="select" style={{ width: 'auto' }} value={specFilter} onChange={(e) => setSpecFilter(e.target.value)}>
            <option value="all">{t('specialty')}: {t('all')}</option>
            {specialties.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select className="select" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">{t('status')}: {t('all')}</option>
            {['Confirmed', 'Pending', 'Completed', 'Rescheduled', 'Cancelled'].map((s) => (
              <option key={s} value={s}>{t(s)}</option>
            ))}
          </select>

          <select className="select" style={{ width: 'auto' }} value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
            <option value="all">{t('bookingSource')}: {t('all')}</option>
            <option value="AI">{t('AI')}</option>
            <option value="Reception">{t('Reception')}</option>
            <option value="Manual">{t('Manual')}</option>
          </select>

          <input
            type="date"
            className="input"
            style={{ width: 'auto' }}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
          {dateFilter && (
            <button className="btn btn-sm" onClick={() => setDateFilter('')}>{t('all')}</button>
          )}
        </div>
      </div>

      {/* Calendar Matrix View */}
      {viewMode === 'calendar' && calDoctor && (
        <div className="card table-wrap" style={{ marginBottom: 16 }}>
          <div className="card-title">
            <span>
              {t('calendarView')} — {lang === 'ar' && calDoctor.nameAr ? calDoctor.nameAr : calDoctor.name}
            </span>
            <span className="badge b-blue">{calDoctor.spec}</span>
          </div>
          <table className="cal-table">
            <thead>
              <tr>
                <th />
                {DAYS.slice(0, 6).map((d) => (
                  <th key={d}>{d.slice(5)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SLOTS.map((slot) => (
                <tr key={slot}>
                  <th>{slot}</th>
                  {DAYS.slice(0, 6).map((day) => {
                    const booked = appts.find(
                      (a) =>
                        a.doctorId === calDoctor.id &&
                        a.date === day &&
                        a.time === slot &&
                        a.status !== 'Cancelled'
                    );
                    const isWorking = calDoctor.available && calDoctor.slots.includes(slot);
                    return (
                      <td key={day}>
                        {!isWorking ? (
                          <span className="slot-cell slot-off" style={{ display: 'block' }}>{t('off')}</span>
                        ) : booked ? (
                          <span className="slot-cell slot-booked" style={{ display: 'block' }}>
                            {getPatient(booked.patientId)?.name || '?'}
                          </span>
                        ) : (
                          <button
                            className="slot-cell slot-free"
                            onClick={() => {
                              setForm({ ...form, doctorId: calDoctor.id, date: day, time: slot });
                              setShowNew(true);
                            }}
                          >
                            {t('free')}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="card table-wrap">
          {filtered.length ? (
            <table className="table">
              <thead>
                <tr>
                  <th>{t('appointmentId')}</th>
                  <th>{t('patient')}</th>
                  <th>{t('doctorLabel')}</th>
                  <th>{t('date')}</th>
                  <th>{t('appointmentType')}</th>
                  <th>{t('bookingSource')}</th>
                  <th>{t('status')}</th>
                  <th>{t('actions')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => {
                  const pat = getPatient(a.patientId);
                  const doc = getDoctor(a.doctorId);
                  return (
                    <tr key={a.id}>
                      <td><span className="badge b-blue">{a.code}</span></td>
                      <td>
                        <strong>{lang === 'ar' && pat?.nameAr ? pat.nameAr : pat?.name}</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--mut)' }}><bdi>{pat?.phone}</bdi></div>
                      </td>
                      <td>
                        <div>{lang === 'ar' && doc?.nameAr ? doc.nameAr : doc?.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--mut)' }}>{doc?.spec}</div>
                      </td>
                      <td>{a.date} · {a.time}</td>
                      <td>{t(a.type)}</td>
                      <td>
                        {a.source === 'AI' ? (
                          <span className="badge b-blue"><BotIcon size={12} /> {t('AI')}</span>
                        ) : (
                          <span className="badge b-mut">{t(a.source)}</span>
                        )}
                      </td>
                      <td><StatusBadge status={a.status} t={t} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {a.status === 'Pending' && (
                            <button className="btn btn-sm btn-soft" onClick={() => updateStatus(a.id, 'Confirmed')}>
                              {t('confirm')}
                            </button>
                          )}
                          {a.status !== 'Cancelled' && (
                            <button className="btn btn-sm btn-danger-soft" onClick={() => setCancelTarget(a)}>
                              {t('cancel')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <EmptyState icon={<CalendarIcon size={28} />} title={t('none')} />
          )}
        </div>
      )}

      {/* DOCCURE-inspired Cards Grid (default for cards, daily, weekly, monthly) */}
      {viewMode !== 'list' && viewMode !== 'calendar' && (
        filtered.length ? (
          <div className="grid-3">
            {filtered.map((a) => {
              const pat = getPatient(a.patientId);
              const doc = getDoctor(a.doctorId);
              return (
                <div className="appt-card" key={a.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Avatar name={pat?.name || '?'} />
                      <div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--pri)', fontWeight: 700 }}>{a.code}</div>
                        <strong style={{ fontSize: '0.96rem' }}>
                          {lang === 'ar' && pat?.nameAr ? pat.nameAr : pat?.name}
                        </strong>
                      </div>
                    </div>
                    <StatusBadge status={a.status} t={t} />
                  </div>

                  <div className="appt-meta-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <CalendarIcon size={14} /> {a.date}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                        <ClockIcon size={14} /> {a.time}
                      </span>
                    </div>
                    <div>
                      <strong>{lang === 'ar' && doc?.nameAr ? doc.nameAr : doc?.name}</strong> ·{' '}
                      <span style={{ color: 'var(--mut)' }}>{doc?.spec}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--mut)' }}>
                        <PhoneIcon size={13} /> <bdi>{pat?.phone}</bdi>
                      </span>
                      {a.source === 'AI' ? (
                        <span className="badge b-blue"><BotIcon size={11} /> {t('AI')}</span>
                      ) : (
                        <span className="badge b-mut">{t(a.source)}</span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--mut)' }}>{t(a.type)}</span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {a.status === 'Pending' && (
                        <button className="btn btn-sm btn-pri" onClick={() => updateStatus(a.id, 'Confirmed')}>
                          {t('confirm')}
                        </button>
                      )}
                      {a.status === 'Confirmed' && (
                        <button className="btn btn-sm btn-soft" onClick={() => updateStatus(a.id, 'Completed')}>
                          {t('complete')}
                        </button>
                      )}
                      {a.status !== 'Cancelled' && a.status !== 'Completed' && (
                        <button className="btn btn-sm btn-danger-soft" onClick={() => setCancelTarget(a)}>
                          {t('cancel')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card">
            <EmptyState icon={<CalendarIcon size={28} />} title={t('none')} />
          </div>
        )
      )}

      {/* New Appointment Modal */}
      <Modal open={showNew} onClose={() => setShowNew(false)} title={t('newAppointment')}>
        <form onSubmit={bookAppointment} className="form-grid">
          <label className="field">
            <span>{t('patient')}</span>
            <select
              className="select"
              value={form.patientId}
              onChange={(e) => setForm({ ...form, patientId: Number(e.target.value) })}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{lang === 'ar' && p.nameAr ? p.nameAr : p.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('doctorLabel')}</span>
            <select
              className="select"
              value={form.doctorId}
              onChange={(e) => setForm({ ...form, doctorId: Number(e.target.value), time: '' })}
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {lang === 'ar' && d.nameAr ? d.nameAr : d.name} ({d.spec})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('date')}</span>
            <input
              type="date"
              className="input"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value, time: '' })}
              required
            />
          </label>
          <label className="field">
            <span>{t('time')}</span>
            <select
              className="select"
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
              required
            >
              <option value="">{t('pick')}</option>
              {freeSlots.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('appointmentType')}</span>
            <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="New Consultation">{t('New Consultation')}</option>
              <option value="Follow-up">{t('Follow-up')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('bookingSource')}</span>
            <select className="select" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
              <option value="Reception">{t('Reception')}</option>
              <option value="Manual">{t('Manual')}</option>
              <option value="AI">{t('AI')}</option>
            </select>
          </label>
          <label className="field field-full">
            <span>{t('notes')}</span>
            <input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </label>
          <div className="field-full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <button type="button" className="btn" onClick={() => setShowNew(false)}>{t('cancel')}</button>
            <button type="submit" className="btn btn-pri" disabled={!form.time}>{t('book')}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          updateStatus(cancelTarget.id, 'Cancelled');
          setCancelTarget(null);
        }}
        title={t('confirmCancelTitle')}
        message={t('confirmCancelMsg')}
        confirmLabel={t('cancel')}
        cancelLabel={t('close')}
      />
    </div>
  );
}
