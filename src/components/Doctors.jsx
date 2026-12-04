import React, { useState } from 'react';
import { SLOTS } from '../data';
import { ClockIcon, EditIcon, EyeIcon, PhoneIcon, PlusIcon, SearchIcon, StethoscopeIcon } from './Icons';
import { Avatar, ConfirmDialog, EmptyState, Modal, StatusBadge } from './UI';
import { can } from '../permissions';

const BLANK_DOC = {
  name: '',
  spec: 'Cardiology',
  phone: '',
  email: '',
  workingDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'],
  workingHours: '09:00 - 17:00',
  consultationDuration: 30,
  available: true,
  slots: SLOTS,
};

export default function Doctors({ t, lang, doctors, setDoctors, notify, role, logActivity }) {
  const canManage = can(role, 'doctor.manage');
  const canDelete = can(role, 'doctor.delete');
  const [toDelete, setToDelete] = useState(null);
  const [search, setSearch] = useState('');
  const [specFilter, setSpecFilter] = useState('all');
  const [availFilter, setAvailFilter] = useState('all');
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | 'view'
  const [form, setForm] = useState(BLANK_DOC);
  const [selected, setSelected] = useState(null);

  const specialties = [...new Set(doctors.map((d) => d.spec))];

  const filtered = doctors.filter((d) => {
    const q = search.trim().toLowerCase();
    const matchName = !q || d.name.toLowerCase().includes(q) || (d.nameAr || '').includes(q);
    const matchSpec = specFilter === 'all' || d.spec === specFilter;
    const matchAvail =
      availFilter === 'all' || (availFilter === 'available' ? d.available : !d.available);
    return matchName && matchSpec && matchAvail;
  });

  const toggleAvailable = (id) => {
    setDoctors((prev) => prev.map((d) => (d.id === id ? { ...d, available: !d.available } : d)));
    notify(t('save'), 'ok');
  };

  const toggleSlot = (docId, slot) => {
    setDoctors((prev) =>
      prev.map((d) => {
        if (d.id !== docId) return d;
        const slots = d.slots.includes(slot)
          ? d.slots.filter((s) => s !== slot)
          : [...d.slots, slot].sort();
        const updated = { ...d, slots };
        if (selected?.id === docId) setSelected(updated);
        return updated;
      })
    );
  };

  const openAdd = () => {
    setForm(BLANK_DOC);
    setModalMode('add');
  };

  const openEdit = (d) => {
    setForm({ ...d });
    setModalMode('edit');
  };

  const saveDoctor = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (modalMode === 'add') {
      const initials = form.name
        .replace(/^Dr\.\s*/i, '')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((x) => x[0].toUpperCase())
        .join('');
      setDoctors((prev) => [...prev, { ...form, id: Date.now(), initials }]);
      notify(t('addDoctor'), 'ok');
    } else {
      setDoctors((prev) => prev.map((d) => (d.id === form.id ? { ...d, ...form } : d)));
      notify(t('editDoctor'), 'ok');
    }
    setModalMode(null);
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{t('doctors')}</h1>
          <p className="page-sub">
            {doctors.length} {t('doctors')} · {doctors.filter((d) => d.available).length} {t('available')}
          </p>
        </div>
        {canManage && (
          <button className="btn btn-pri" onClick={openAdd}>
            <PlusIcon size={16} />
            {t('addDoctor')}
          </button>
        )}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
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
          <select className="select" style={{ width: 'auto', minWidth: 160 }} value={specFilter} onChange={(e) => setSpecFilter(e.target.value)}>
            <option value="all">{t('specialty')}: {t('all')}</option>
            {specialties.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select className="select" style={{ width: 'auto', minWidth: 160 }} value={availFilter} onChange={(e) => setAvailFilter(e.target.value)}>
            <option value="all">{t('status')}: {t('all')}</option>
            <option value="available">{t('available')}</option>
            <option value="unavailable">{t('unavailable')}</option>
          </select>
        </div>
      </div>

      {filtered.length ? (
        <div className="grid-3">
          {filtered.map((d) => (
            <div className="card" key={d.id} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Avatar name={d.name} initials={d.initials} large />
                  <div>
                    <strong style={{ fontSize: '1rem', display: 'block' }}>
                      {lang === 'ar' && d.nameAr ? d.nameAr : d.name}
                    </strong>
                    <span className="badge b-blue" style={{ marginTop: 4 }}>
                      {lang === 'ar' && d.specAr ? d.specAr : d.spec}
                    </span>
                  </div>
                </div>
                <StatusBadge status={d.available ? 'Available' : 'Unavailable'} t={t} />
              </div>

              <div className="appt-meta-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <PhoneIcon size={14} /> <bdi>{d.phone}</bdi>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ClockIcon size={14} /> {d.workingHours} ({d.consultationDuration} {t('minutes')})
                </div>
                <div style={{ color: 'var(--mut)' }}>
                  {t('workingDays')}: {d.workingDays.join(', ')}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
                <button
                  className="btn btn-sm btn-soft"
                  onClick={() => {
                    setSelected(d);
                    setModalMode('view');
                  }}
                >
                  <EyeIcon size={14} /> {t('view')}
                </button>
                {canManage && (
                  <>
                    <button className="btn btn-sm" onClick={() => openEdit(d)}>
                      <EditIcon size={14} /> {t('edit')}
                    </button>
                    <button
                      className={`btn btn-sm ${d.available ? 'btn-danger-soft' : 'btn-ok'}`}
                      onClick={() => toggleAvailable(d.id)}
                    >
                      {d.available ? t('deactivate') : t('activate')}
                    </button>
                  </>
                )}
                {canDelete && (
                  <button className="btn btn-sm btn-danger-soft" onClick={() => setToDelete(d)}>
                    {t('delete')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <EmptyState icon={<StethoscopeIcon size={28} />} title={t('none')} />
        </div>
      )}

      <Modal
        open={modalMode === 'add' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'add' ? t('addDoctor') : t('editDoctor')}
      >
        <form onSubmit={saveDoctor} className="form-grid">
          <label className="field field-full">
            <span>{t('fullName')}</span>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label className="field">
            <span>{t('specialty')}</span>
            <input className="input" value={form.spec} onChange={(e) => setForm({ ...form, spec: e.target.value })} required />
          </label>
          <label className="field">
            <span>{t('phone')}</span>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          </label>
          <label className="field">
            <span>{t('workingHours')}</span>
            <input className="input" value={form.workingHours} onChange={(e) => setForm({ ...form, workingHours: e.target.value })} />
          </label>
          <label className="field">
            <span>{t('consultDuration')} ({t('minutes')})</span>
            <input
              className="input"
              type="number"
              min={10}
              max={120}
              value={form.consultationDuration}
              onChange={(e) => setForm({ ...form, consultationDuration: Number(e.target.value) })}
            />
          </label>
          <div className="field-full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <button type="button" className="btn" onClick={() => setModalMode(null)}>{t('cancel')}</button>
            <button type="submit" className="btn btn-pri">{t('save')}</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={modalMode === 'view' && Boolean(selected)}
        onClose={() => setModalMode(null)}
        title={t('doctorProfile')}
      >
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Avatar name={selected.name} initials={selected.initials} large />
              <div>
                <h3 style={{ margin: 0 }}>{lang === 'ar' && selected.nameAr ? selected.nameAr : selected.name}</h3>
                <div style={{ color: 'var(--mut)', fontSize: '0.88rem' }}>{selected.spec} · <bdi>{selected.phone}</bdi></div>
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.84rem', color: 'var(--mut)', marginBottom: 8 }}>{t('schedule')}</div>
              <div className="chip-grid">
                {SLOTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`slot-chip ${selected.slots.includes(s) ? 'on' : ''}`}
                    onClick={() => canManage && toggleSlot(selected.id, s)}
                    disabled={!canManage}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          setDoctors((prev) => prev.filter((d) => d.id !== toDelete.id));
          logActivity && logActivity(`${t('doctorDeleted')}: ${toDelete.name}`);
          notify(t('doctorDeleted'), 'ok');
          setToDelete(null);
        }}
        title={t('delete')}
        message={`${t('confirmDeleteDoctor')} ${toDelete ? toDelete.name : ''}`}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
      />
    </div>
  );
}
