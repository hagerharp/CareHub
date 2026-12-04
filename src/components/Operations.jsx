import React, { useState } from 'react';
import { DAYS } from '../data';
import { AlertCircleIcon, ClockIcon, EditIcon, EyeIcon, HeartPulseIcon, PlusIcon } from './Icons';
import { ConfirmDialog, EmptyState, Modal, StatusBadge } from './UI';

export default function Operations({
  t,
  lang,
  patients,
  doctors,
  ops,
  setOps,
  logActivity,
  notify,
}) {
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | 'view'
  const [selected, setSelected] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [form, setForm] = useState({
    name: '',
    patientId: patients[0]?.id || 1,
    doctorId: doctors[0]?.id || 1,
    specialty: doctors[0]?.spec || 'Cardiology',
    date: DAYS[1],
    time: '10:00',
    duration: '60 min',
    room: 'OR-1',
    status: 'Scheduled',
    notes: '',
    urgent: false,
  });

  const getPatient = (id) => patients.find((p) => p.id === id);
  const getDoctor = (id) => doctors.find((d) => d.id === id);

  const openAdd = () => {
    setForm({
      name: '',
      patientId: patients[0]?.id || 1,
      doctorId: doctors[0]?.id || 1,
      specialty: doctors[0]?.spec || 'Cardiology',
      date: DAYS[1],
      time: '10:00',
      duration: '60 min',
      room: 'OR-1',
      status: 'Scheduled',
      notes: '',
      urgent: false,
    });
    setModalMode('add');
  };

  const openEdit = (o) => {
    setForm({ ...o });
    setModalMode('edit');
  };

  const saveOp = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (modalMode === 'add') {
      setOps((prev) => [...prev, { ...form, id: Date.now() }]);
      logActivity(`Scheduled operation: ${form.name}`);
      notify(t('schedOp'), 'ok');
    } else {
      setOps((prev) => prev.map((o) => (o.id === form.id ? { ...form } : o)));
      logActivity(`Updated operation: ${form.name}`);
      notify(t('editOp'), 'ok');
    }
    setModalMode(null);
  };

  const updateStatus = (id, status) => {
    setOps((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    notify(t(status), 'ok');
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{t('operations')}</h1>
          <p className="page-sub">{ops.length} {t('operations')}</p>
        </div>
        <button className="btn btn-pri" onClick={openAdd}>
          <PlusIcon size={16} />
          {t('schedOp')}
        </button>
      </div>

      <div
        className="card"
        style={{
          marginBottom: 16,
          background: 'var(--warn-bg)',
          borderColor: 'var(--warn-bd)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <AlertCircleIcon size={20} style={{ color: 'var(--warn-tx)', flexShrink: 0 }} />
        <span style={{ fontSize: '0.88rem', color: 'var(--warn-tx)', fontWeight: 500 }}>{t('opNotice')}</span>
      </div>

      {ops.length ? (
        <div className="grid-3">
          {ops.map((o) => {
            const pat = getPatient(o.patientId);
            const doc = getDoctor(o.doctorId);
            return (
              <div className="card" key={o.id} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <strong style={{ fontSize: '1rem', display: 'block' }}>{o.name}</strong>
                    <span style={{ fontSize: '0.78rem', color: 'var(--mut)' }}>{o.specialty} · {o.room}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {o.urgent && <span className="badge b-err">{t('urgent')}</span>}
                    <StatusBadge status={o.status} t={t} />
                  </div>
                </div>

                <div className="appt-meta-box">
                  <div><strong>{t('patient')}:</strong> {lang === 'ar' && pat?.nameAr ? pat.nameAr : pat?.name}</div>
                  <div><strong>{t('doctorLabel')}:</strong> {lang === 'ar' && doc?.nameAr ? doc.nameAr : doc?.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ClockIcon size={14} /> {o.date} · {o.time} ({o.duration})
                  </div>
                  {o.notes && <div style={{ color: 'var(--mut)' }}>{o.notes}</div>}
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
                  <button className="btn btn-sm btn-soft" onClick={() => { setSelected(o); setModalMode('view'); }}>
                    <EyeIcon size={14} /> {t('view')}
                  </button>
                  <button className="btn btn-sm" onClick={() => openEdit(o)}>
                    <EditIcon size={14} /> {t('edit')}
                  </button>
                  {o.status === 'Scheduled' && (
                    <button className="btn btn-sm btn-ok" onClick={() => updateStatus(o.id, 'Confirmed')}>
                      {t('confirm')}
                    </button>
                  )}
                  {o.status !== 'Cancelled' && (
                    <button className="btn btn-sm btn-danger-soft" onClick={() => setCancelTarget(o)}>
                      {t('cancel')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <EmptyState icon={<HeartPulseIcon size={28} />} title={t('none')} />
        </div>
      )}

      <Modal
        open={modalMode === 'add' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'add' ? t('schedOp') : t('editOp')}
      >
        <form onSubmit={saveOp} className="form-grid">
          <label className="field field-full">
            <span>{t('procedure')}</span>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label className="field">
            <span>{t('patient')}</span>
            <select className="select" value={form.patientId} onChange={(e) => setForm({ ...form, patientId: Number(e.target.value) })}>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('doctorLabel')}</span>
            <select
              className="select"
              value={form.doctorId}
              onChange={(e) => {
                const docId = Number(e.target.value);
                const doc = getDoctor(docId);
                setForm({ ...form, doctorId: docId, specialty: doc?.spec || form.specialty });
              }}
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('date')}</span>
            <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </label>
          <label className="field">
            <span>{t('time')}</span>
            <input type="time" className="input" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          </label>
          <label className="field">
            <span>{t('duration')}</span>
            <input className="input" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
          </label>
          <label className="field">
            <span>{t('room')}</span>
            <select className="select" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })}>
              <option>OR-1</option>
              <option>OR-2</option>
              <option>OR-3</option>
            </select>
          </label>
          <label className="field field-full">
            <span>{t('notes')}</span>
            <input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </label>
          <label className="field field-full" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={form.urgent} onChange={(e) => setForm({ ...form, urgent: e.target.checked })} />
            <span>{t('urgent')}</span>
          </label>
          <div className="field-full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn" onClick={() => setModalMode(null)}>{t('cancel')}</button>
            <button type="submit" className="btn btn-pri">{t('save')}</button>
          </div>
        </form>
      </Modal>

      <Modal open={modalMode === 'view' && Boolean(selected)} onClose={() => setModalMode(null)} title={t('opDetails')}>
        {selected && (
          <div className="appt-meta-box">
            <div><strong>{t('procedure')}:</strong> {selected.name}</div>
            <div><strong>{t('patient')}:</strong> {getPatient(selected.patientId)?.name}</div>
            <div><strong>{t('doctorLabel')}:</strong> {getDoctor(selected.doctorId)?.name} ({selected.specialty})</div>
            <div><strong>{t('date')}:</strong> {selected.date} · {selected.time} ({selected.duration})</div>
            <div><strong>{t('room')}:</strong> {selected.room}</div>
            <div><strong>{t('status')}:</strong> {t(selected.status)}</div>
            {selected.notes && <div><strong>{t('notes')}:</strong> {selected.notes}</div>}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          updateStatus(cancelTarget.id, 'Cancelled');
          setCancelTarget(null);
        }}
        title={t('confirmCancelTitle')}
        message={t('opNotice')}
        confirmLabel={t('cancel')}
        cancelLabel={t('close')}
      />
    </div>
  );
}
