import React, { useState } from 'react';
import { EditIcon, PlusIcon, ShieldIcon } from './Icons';
import { Avatar, ConfirmDialog, EmptyState, Modal } from './UI';

const BLANK = {
  name: '',
  nameAr: '',
  username: '',
  password: '',
  role: 'reception',
  doctorId: '',
  active: true,
};

const makeInitials = (name) =>
  name
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0].toUpperCase())
    .join('');

export default function Users({ t, lang, users, setUsers, doctors, currentUser, notify, logActivity }) {
  const [modal, setModal] = useState(null); // 'add' | 'edit'
  const [form, setForm] = useState(BLANK);
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState('');

  const activeAdmins = users.filter((u) => u.role === 'admin' && u.active !== false);

  const openAdd = () => {
    setForm(BLANK);
    setError('');
    setModal('add');
  };
  const openEdit = (u) => {
    setForm({ ...u, doctorId: u.doctorId || '' });
    setError('');
    setModal('edit');
  };

  const save = (e) => {
    e.preventDefault();
    const username = form.username.trim().toLowerCase();
    if (!form.name.trim() || !username) return;
    if (users.some((u) => u.username.toLowerCase() === username && u.id !== form.id)) {
      setError(t('emailTaken'));
      return;
    }
    if (form.role === 'doctor' && !form.doctorId) {
      setError(t('pickDoctor'));
      return;
    }
    if (form.password.length < 6) {
      setError(t('passwordShort'));
      return;
    }
    // never leave the system without an active admin
    if (modal === 'edit') {
      const original = users.find((u) => u.id === form.id);
      const losesAdmin = original.role === 'admin' && (form.role !== 'admin' || form.active === false);
      if (losesAdmin && activeAdmins.length <= 1) {
        setError(t('lastAdmin'));
        return;
      }
    }
    const doc = form.role === 'doctor' ? doctors.find((d) => d.id === Number(form.doctorId)) : null;
    const clean = {
      ...form,
      username,
      doctorId: doc ? doc.id : undefined,
      initials: makeInitials(form.name),
      title: doc ? doc.spec : t(form.role),
      titleAr: doc ? doc.specAr || doc.spec : t(form.role),
    };
    if (modal === 'add') {
      setUsers((prev) => [...prev, { ...clean, id: `u-${Date.now()}` }]);
      logActivity(`${t('userAdded')}: ${clean.name}`);
      notify(t('userAdded'), 'ok');
    } else {
      setUsers((prev) => prev.map((u) => (u.id === form.id ? { ...u, ...clean } : u)));
      logActivity(`${t('userUpdated')}: ${clean.name}`);
      notify(t('userUpdated'), 'ok');
    }
    setModal(null);
  };

  const toggleActive = (u) => {
    if (u.id === currentUser.id) return notify(t('cannotSelf'), 'err');
    if (u.role === 'admin' && u.active !== false && activeAdmins.length <= 1) return notify(t('lastAdmin'), 'err');
    setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, active: x.active === false } : x)));
    logActivity(`${u.active === false ? t('activate') : t('deactivate')}: ${u.name}`);
    notify(t('save'), 'ok');
  };

  const askDelete = (u) => {
    if (u.id === currentUser.id) return notify(t('cannotSelf'), 'err');
    if (u.role === 'admin' && u.active !== false && activeAdmins.length <= 1) return notify(t('lastAdmin'), 'err');
    setToDelete(u);
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{t('users')}</h1>
          <p className="page-sub">{t('usersSub')}</p>
        </div>
        <button className="btn btn-pri" onClick={openAdd}>
          <PlusIcon size={16} />
          {t('addUser')}
        </button>
      </div>

      <div className="card">
        {users.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('fullName')}</th>
                  <th>{t('email')}</th>
                  <th>{t('role')}</th>
                  <th>{t('status')}</th>
                  <th>{t('actions')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Avatar name={u.name} initials={u.initials} />
                        <strong>{lang === 'ar' && u.nameAr ? u.nameAr : u.name}</strong>
                        {u.id === currentUser.id && <span className="badge b-mut">{t('you')}</span>}
                      </div>
                    </td>
                    <td><bdi>{u.username}</bdi></td>
                    <td><span className="badge b-blue">{t(u.role)}</span></td>
                    <td>
                      <span className={`badge ${u.active === false ? 'b-mut' : 'b-ok'}`}>
                        {u.active === false ? t('inactive') : t('activeStatus')}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="btn btn-sm" onClick={() => openEdit(u)}>
                          <EditIcon size={14} /> {t('edit')}
                        </button>
                        <button className="btn btn-sm" onClick={() => toggleActive(u)}>
                          {u.active === false ? t('activate') : t('deactivate')}
                        </button>
                        <button className="btn btn-sm btn-danger-soft" onClick={() => askDelete(u)}>
                          {t('delete')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={<ShieldIcon size={28} />} title={t('none')} />
        )}
      </div>

      <Modal open={Boolean(modal)} onClose={() => setModal(null)} title={modal === 'add' ? t('addUser') : t('editUser')}>
        <form onSubmit={save} className="form-grid">
          <label className="field">
            <span>{t('fullName')} (EN)</span>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label className="field">
            <span>{t('fullName')} (AR)</span>
            <input className="input" value={form.nameAr || ''} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
          </label>
          <label className="field field-full">
            <span>{t('email')}</span>
            <input className="input" type="email" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
          </label>
          <label className="field">
            <span>{t('role')}</span>
            <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="admin">{t('admin')}</option>
              <option value="reception">{t('reception')}</option>
              <option value="doctor">{t('doctor')}</option>
            </select>
          </label>
          {form.role === 'doctor' ? (
            <label className="field">
              <span>{t('linkedDoctor')}</span>
              <select className="input" value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
                <option value="">—</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>{lang === 'ar' && d.nameAr ? d.nameAr : d.name}</option>
                ))}
              </select>
            </label>
          ) : (
            <div />
          )}
          <label className="field field-full">
            <span>{t('password')}</span>
            <input className="input" type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </label>
          {error && (
            <div className="field-full">
              <span className="badge b-err" style={{ whiteSpace: 'normal', padding: '8px 12px' }}>{error}</span>
            </div>
          )}
          <div className="field-full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <button type="button" className="btn" onClick={() => setModal(null)}>{t('cancel')}</button>
            <button type="submit" className="btn btn-pri">{t('save')}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          setUsers((prev) => prev.filter((u) => u.id !== toDelete.id));
          logActivity(`${t('userDeleted')}: ${toDelete.name}`);
          notify(t('userDeleted'), 'ok');
          setToDelete(null);
        }}
        title={t('delete')}
        message={`${t('confirmDeleteUser')} ${toDelete ? toDelete.name : ''}`}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
      />
    </div>
  );
}
