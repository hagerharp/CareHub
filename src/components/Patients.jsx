import React, { useState } from 'react';
import { DAYS } from '../data';
import { BotIcon, PhoneIcon, PlusIcon, SearchIcon, UserCheckIcon, UsersIcon } from './Icons';
import { Avatar, EmptyState, Modal } from './UI';

export default function Patients({
  t,
  lang,
  patients,
  setPatients,
  doctors,
  appts,
  fups,
  setFups,
  notify,
}) {
  const [selectedId, setSelectedId] = useState(patients[0]?.id || 1);
  const [search, setSearch] = useState('');
  const [note, setNote] = useState('');
  const [fupDate, setFupDate] = useState(DAYS[1]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    isBookingForSelf: true,
    whatsappContactName: '',
    whatsappPhone: '',
    relationship: 'Self',
  });

  const filtered = patients.filter((p) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.phone.includes(q) ||
      (p.whatsappContactName || '').toLowerCase().includes(q)
    );
  });

  const selected = patients.find((p) => p.id === selectedId) || patients[0];
  const getDoc = (id) => doctors.find((d) => d.id === id);

  const addFollowUp = (e) => {
    e.preventDefault();
    if (!note.trim() || !selected) return;
    setFups((prev) => [...prev, { id: Date.now(), patientId: selected.id, note, date: fupDate }]);
    setNote('');
    notify(t('add'), 'ok');
  };

  const addPatient = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const newP = {
      id: Date.now(),
      name: form.name,
      phone: form.phone,
      isBookingForSelf: form.isBookingForSelf,
      whatsappContactName: form.isBookingForSelf ? form.name : form.whatsappContactName || form.name,
      whatsappPhone: form.whatsappPhone || form.phone,
      relationship: form.isBookingForSelf ? 'Self' : form.relationship || 'Family',
      regDate: DAYS[0],
      status: 'Active',
    };
    setPatients((prev) => [...prev, newP]);
    setSelectedId(newP.id);
    setShowAdd(false);
    setForm({ name: '', phone: '', isBookingForSelf: true, whatsappContactName: '', whatsappPhone: '', relationship: 'Self' });
    notify(t('addPatient'), 'ok');
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{t('patients')}</h1>
          <p className="page-sub">{patients.length} {t('totalPatients')}</p>
        </div>
        <button className="btn btn-pri" onClick={() => setShowAdd(true)}>
          <PlusIcon size={16} />
          {t('addPatient')}
        </button>
      </div>

      {/* WhatsApp Contact vs Actual Patient Distinction Banner */}
      <div
        className="card"
        style={{
          marginBottom: 16,
          background: 'var(--pri-light)',
          borderColor: 'var(--soft-bd)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div className="stat-icon tone-blue" style={{ background: 'var(--card)' }}>
          <BotIcon size={20} />
        </div>
        <div>
          <strong style={{ fontSize: '0.92rem', color: 'var(--pri-dark)' }}>{t('waIdentityTitle')}</strong>
          <div style={{ fontSize: '0.83rem', color: 'var(--tx)', marginTop: 2 }}>{t('waIdentityDesc')}</div>
        </div>
      </div>

      <div className="grid-2-patients">
        <div className="card">
          <div className="filter-bar">
            <div style={{ position: 'relative', flex: 1 }}>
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

          {filtered.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('actualPatient')}</th>
                    <th>{t('waContact')}</th>
                    <th>{t('totalVisits')}</th>
                    <th>{t('lastDoctor')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => {
                    const pAppts = appts.filter((a) => a.patientId === p.id);
                    const last = [...pAppts].sort((a, b) => b.date.localeCompare(a.date))[0];
                    const lastDoc = last ? getDoc(last.doctorId) : null;
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedId(p.id)}
                        style={{
                          cursor: 'pointer',
                          background: selected?.id === p.id ? 'var(--pri-light)' : undefined,
                        }}
                      >
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                            <Avatar name={p.name} />
                            <div>
                              <strong>{lang === 'ar' && p.nameAr ? p.nameAr : p.name}</strong>
                              <div style={{ fontSize: '0.75rem', color: 'var(--mut)' }}><bdi>{p.phone}</bdi></div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div>{p.whatsappContactName || p.name}</div>
                          <span className={`badge ${p.isBookingForSelf ? 'b-ok' : 'b-warn'}`} style={{ marginTop: 3 }}>
                            {p.isBookingForSelf ? t('bookingForSelf') : `${t('bookingForOther')} (${p.relationship})`}
                          </span>
                        </td>
                        <td>{pAppts.length}</td>
                        <td>{lastDoc ? (lang === 'ar' && lastDoc.nameAr ? lastDoc.nameAr : lastDoc.name) : '-'}</td>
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

        {/* Selected Patient Profile & Follow-ups */}
        <div className="card">
          {selected ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Avatar name={selected.name} large />
                <div>
                  <h3 style={{ margin: 0 }}>
                    {lang === 'ar' && selected.nameAr ? selected.nameAr : selected.name}
                  </h3>
                  <div style={{ fontSize: '0.83rem', color: 'var(--mut)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <PhoneIcon size={13} /> <bdi>{selected.phone}</bdi> · {t('regDate')}: {selected.regDate}
                  </div>
                </div>
              </div>

              <div className="appt-meta-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                  <UserCheckIcon size={15} /> {t('waContact')}: {selected.whatsappContactName}
                </div>
                <div style={{ color: 'var(--mut)' }}>
                  <bdi>{selected.whatsappPhone}</bdi> ·{' '}
                  {selected.isBookingForSelf ? t('bookingForSelf') : `${t('bookingForOther')} (${selected.relationship})`}
                </div>
              </div>

              <div>
                <h4 style={{ margin: '0 0 8px', fontSize: '0.92rem' }}>{t('appointments')}</h4>
                {appts.filter((a) => a.patientId === selected.id).map((a) => (
                  <div
                    key={a.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '6px 0',
                      borderBottom: '1px solid var(--bd)',
                      fontSize: '0.84rem',
                    }}
                  >
                    <strong>{a.date} {a.time}</strong>
                    <span style={{ color: 'var(--mut)' }}>{getDoc(a.doctorId)?.name}</span>
                  </div>
                ))}
              </div>

              <div>
                <h4 style={{ margin: '0 0 8px', fontSize: '0.92rem' }}>{t('followups')}</h4>
                {fups.filter((f) => f.patientId === selected.id).map((f) => (
                  <div
                    key={f.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 0',
                      borderBottom: '1px solid var(--bd)',
                      fontSize: '0.84rem',
                    }}
                  >
                    <span><strong>{f.date}</strong> · {f.note}</span>
                    <button
                      className="btn btn-sm btn-danger-soft"
                      onClick={() => setFups((prev) => prev.filter((x) => x.id !== f.id))}
                    >
                      ×
                    </button>
                  </div>
                ))}

                <form onSubmit={addFollowUp} style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                  <input
                    className="input"
                    placeholder={t('note')}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                  <input
                    type="date"
                    className="input"
                    style={{ width: 145 }}
                    value={fupDate}
                    onChange={(e) => setFupDate(e.target.value)}
                  />
                  <button type="submit" className="btn btn-pri btn-sm">{t('add')}</button>
                </form>
              </div>
            </div>
          ) : (
            <EmptyState icon={<UsersIcon size={28} />} title={t('none')} />
          )}
        </div>
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title={t('addPatient')}>
        <form onSubmit={addPatient} className="form-grid">
          <label className="field">
            <span>{t('actualPatient')}</span>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label className="field">
            <span>{t('phone')}</span>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          </label>
          <label className="field field-full" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={form.isBookingForSelf}
              onChange={(e) => setForm({ ...form, isBookingForSelf: e.target.checked })}
            />
            <span>{t('bookingForSelf')}</span>
          </label>
          {!form.isBookingForSelf && (
            <>
              <label className="field">
                <span>{t('waContact')}</span>
                <input
                  className="input"
                  value={form.whatsappContactName}
                  onChange={(e) => setForm({ ...form, whatsappContactName: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Relationship</span>
                <input
                  className="input"
                  value={form.relationship}
                  onChange={(e) => setForm({ ...form, relationship: e.target.value })}
                />
              </label>
            </>
          )}
          <div className="field-full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn" onClick={() => setShowAdd(false)}>{t('cancel')}</button>
            <button type="submit" className="btn btn-pri">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
