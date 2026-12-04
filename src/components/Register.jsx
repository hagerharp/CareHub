import React, { useState } from 'react';
import { api } from '../services';
import {
  EyeIcon,
  EyeOffIcon,
  ShieldIcon,
  StethoscopeIcon,
  UsersIcon,
} from './Icons';
import { DoctorAvatar } from './UI';
import PatientRegister from './PatientRegister';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d\s()-]{8,20}$/;
const PHOTO_RE = /^(https?:\/\/|data:image\/)/i;

export default function Register({
  t,
  lang,
  initialRole = 'patient',
  users,
  doctors,
  patients,
  onRegisterSuccess,
  onBackToLogin,
}) {
  const [role, setRole] = useState(initialRole);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);

  const [adminForm, setAdminForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [docForm, setDocForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    spec: '',
    clinicName: '',
    clinicAddress: '',
    qualifications: '',
    photo: '',
  });
  const [photoUrlInput, setPhotoUrlInput] = useState('');

  const errStyle = { borderColor: 'var(--err)' };
  const errTxt = { color: 'var(--err)', fontSize: '0.75rem', fontWeight: 500 };

  const isDuplicateEmail = (rawEmail) => {
    const email = (rawEmail || '').trim().toLowerCase();
    return (
      (users || []).some(
        (u) =>
          (u.username || '').toLowerCase() === email ||
          (u.email || '').toLowerCase() === email
      ) ||
      (doctors || []).some((d) => (d.email || '').toLowerCase() === email) ||
      (patients || []).some((p) => (p.email || '').toLowerCase() === email)
    );
  };

  const switchRole = (nextRole) => {
    setRole(nextRole);
    setError('');
    setFieldErrors({});
  };

  const updateAdmin = (key, val) => {
    setAdminForm((prev) => ({ ...prev, [key]: val }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (error) setError('');
  };

  const updateDoc = (key, val) => {
    setDocForm((prev) => ({ ...prev, [key]: val }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (error) setError('');
  };

  const handlePhotoFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFieldErrors((prev) => ({ ...prev, photo: t('invalidPhotoUrl') }));
      return;
    }
    if (file.size > 350 * 1024) {
      setFieldErrors((prev) => ({ ...prev, photo: t('imageTooLarge') }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateDoc('photo', reader.result);
        setPhotoUrlInput('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};
    const name = adminForm.name.trim();
    const email = adminForm.email.trim().toLowerCase();

    if (name.length < 2) errs.name = t('invalidName');
    if (!EMAIL_RE.test(email)) errs.email = t('invalidEmail');
    else if (isDuplicateEmail(email)) errs.email = t('emailTaken');
    if (adminForm.password.length < 6) errs.password = t('passwordShort');
    if (!adminForm.confirmPassword || adminForm.confirmPassword !== adminForm.password) {
      errs.confirmPassword = t('passwordMismatch');
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    const res = await api.registerAdmin(users, doctors, patients, adminForm);
    setLoading(false);
    if (!res.ok) {
      if (res.error === 'emailTaken') {
        setFieldErrors((prev) => ({ ...prev, email: t('emailTaken') }));
      }
      setError(t(res.error));
      return;
    }
    onRegisterSuccess('admin', { user: res.user });
  };

  const handleDoctorSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};
    const name = docForm.name.trim();
    const email = docForm.email.trim().toLowerCase();
    const phone = docForm.phone.trim();
    const digits = phone.replace(/\D/g, '').length;
    const photoCandidate = (docForm.photo || photoUrlInput).trim();

    if (name.length < 2) errs.name = t('invalidName');
    if (!EMAIL_RE.test(email)) errs.email = t('invalidEmail');
    else if (isDuplicateEmail(email)) errs.email = t('emailTaken');
    if (!PHONE_RE.test(phone) || digits < 8) errs.phone = t('invalidPhone');
    if (docForm.password.length < 6) errs.password = t('passwordShort');
    if (docForm.spec.trim().length < 2) errs.spec = t('invalidSpecialty');
    if (docForm.clinicName.trim().length < 2) errs.clinicName = t('invalidClinicName');
    if (docForm.clinicAddress.trim().length < 4) errs.clinicAddress = t('invalidClinicAddress');
    if (docForm.qualifications.trim().length < 3) errs.qualifications = t('invalidQualifications');
    if (photoCandidate && !PHOTO_RE.test(photoCandidate)) errs.photo = t('invalidPhotoUrl');

    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    const res = await api.registerDoctor(users, doctors, patients, {
      ...docForm,
      photo: photoCandidate,
    });
    setLoading(false);
    if (!res.ok) {
      if (res.error === 'emailTaken') {
        setFieldErrors((prev) => ({ ...prev, email: t('emailTaken') }));
      }
      setError(t(res.error));
      return;
    }
    onRegisterSuccess('doctor', { user: res.user, doctor: res.doctor });
  };

  const specialties = [...new Set((doctors || []).map((d) => d.spec).filter(Boolean))];

  return (
    <div>
      <h1 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>{t('createAccountTitle')}</h1>
      <p style={{ margin: '0 0 16px', color: 'var(--mut)', fontSize: '0.88rem' }}>
        {t('createAccountSub')}
      </p>

      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--mut)', fontWeight: 500, marginBottom: 6 }}>
          {t('accountType')}
        </div>
        <div className="tabs" style={{ display: 'flex', width: '100%' }}>
          {[
            { id: 'admin', label: t('admin'), icon: ShieldIcon },
            { id: 'doctor', label: t('doctor'), icon: StethoscopeIcon },
            { id: 'patient', label: t('patient'), icon: UsersIcon },
          ].map((opt) => {
            const OptIcon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                className={`tab ${role === opt.id ? 'act' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => switchRole(opt.id)}
              >
                <OptIcon size={14} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {role === 'patient' && (
        <PatientRegister
          t={t}
          lang={lang}
          users={users}
          doctors={doctors}
          patients={patients}
          onRegistered={(newUser, newPatient) =>
            onRegisterSuccess('patient', { user: newUser, patient: newPatient })
          }
          onBackToLogin={onBackToLogin}
          embedded
        />
      )}

      {role === 'admin' && (
        <form onSubmit={handleAdminSubmit} noValidate className="form-grid">
          <div
            className="badge b-blue field-full"
            style={{
              padding: '8px 12px',
              borderRadius: 10,
              whiteSpace: 'normal',
              fontWeight: 500,
              lineHeight: 1.4,
            }}
          >
            {t('demoAuthNote')}
          </div>

          <label className="field field-full">
            <span>{t('fullName')}</span>
            <input
              className="input"
              type="text"
              value={adminForm.name}
              style={fieldErrors.name ? errStyle : undefined}
              onChange={(e) => updateAdmin('name', e.target.value)}
              required
            />
            {fieldErrors.name && <span style={errTxt}>{fieldErrors.name}</span>}
          </label>

          <label className="field field-full">
            <span>{t('email')}</span>
            <input
              className="input"
              type="email"
              dir="ltr"
              placeholder="admin@carehub.med"
              value={adminForm.email}
              style={fieldErrors.email ? errStyle : undefined}
              onChange={(e) => updateAdmin('email', e.target.value)}
              required
            />
            {fieldErrors.email && <span style={errTxt}>{fieldErrors.email}</span>}
          </label>

          <label className="field">
            <span>{t('password')}</span>
            <div style={{ position: 'relative' }}>
              <input
                className="input"
                type={showPwd ? 'text' : 'password'}
                value={adminForm.password}
                placeholder={t('passwordPlaceholder')}
                style={{ paddingInlineEnd: 40, ...(fieldErrors.password ? errStyle : {}) }}
                onChange={(e) => updateAdmin('password', e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                aria-label="Toggle password visibility"
                style={{
                  position: 'absolute',
                  insetInlineEnd: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 0,
                  background: 'transparent',
                  color: 'var(--mut)',
                  padding: 4,
                }}
              >
                {showPwd ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
              </button>
            </div>
            {fieldErrors.password && <span style={errTxt}>{fieldErrors.password}</span>}
          </label>

          <label className="field">
            <span>{t('confirmPassword')}</span>
            <div style={{ position: 'relative' }}>
              <input
                className="input"
                type={showConfirmPwd ? 'text' : 'password'}
                value={adminForm.confirmPassword}
                placeholder={t('confirmPasswordPlaceholder')}
                style={{ paddingInlineEnd: 40, ...(fieldErrors.confirmPassword ? errStyle : {}) }}
                onChange={(e) => updateAdmin('confirmPassword', e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                aria-label="Toggle confirm password visibility"
                style={{
                  position: 'absolute',
                  insetInlineEnd: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 0,
                  background: 'transparent',
                  color: 'var(--mut)',
                  padding: 4,
                }}
              >
                {showConfirmPwd ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <span style={errTxt}>{fieldErrors.confirmPassword}</span>
            )}
          </label>

          {error && (
            <div className="badge b-err field-full" style={{ padding: '8px 12px', borderRadius: 10, whiteSpace: 'normal' }}>
              {error}
            </div>
          )}

          <button
            className="btn btn-pri field-full"
            type="submit"
            disabled={loading}
            style={{ padding: '11px 16px', marginTop: 4 }}
          >
            {loading ? '...' : t('createAccount')}
          </button>
        </form>
      )}

      {role === 'doctor' && (
        <form onSubmit={handleDoctorSubmit} noValidate className="form-grid">
          <div
            className="badge b-warn field-full"
            style={{
              padding: '8px 12px',
              borderRadius: 10,
              whiteSpace: 'normal',
              fontWeight: 500,
              lineHeight: 1.4,
            }}
          >
            {t('doctorPendingNotice')}
          </div>

          <label className="field">
            <span>{t('fullName')}</span>
            <input
              className="input"
              type="text"
              value={docForm.name}
              style={fieldErrors.name ? errStyle : undefined}
              onChange={(e) => updateDoc('name', e.target.value)}
              required
            />
            {fieldErrors.name && <span style={errTxt}>{fieldErrors.name}</span>}
          </label>

          <label className="field">
            <span>{t('specialty')}</span>
            <input
              className="input"
              type="text"
              list="carehub-doctor-specs"
              placeholder={t('specialtyPlaceholder')}
              value={docForm.spec}
              style={fieldErrors.spec ? errStyle : undefined}
              onChange={(e) => updateDoc('spec', e.target.value)}
              required
            />
            <datalist id="carehub-doctor-specs">
              {specialties.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            {fieldErrors.spec && <span style={errTxt}>{fieldErrors.spec}</span>}
          </label>

          <label className="field">
            <span>{t('email')}</span>
            <input
              className="input"
              type="email"
              dir="ltr"
              placeholder="doctor@carehub.med"
              value={docForm.email}
              style={fieldErrors.email ? errStyle : undefined}
              onChange={(e) => updateDoc('email', e.target.value)}
              required
            />
            {fieldErrors.email && <span style={errTxt}>{fieldErrors.email}</span>}
          </label>

          <label className="field">
            <span>{t('phone')}</span>
            <input
              className="input"
              type="tel"
              dir="ltr"
              placeholder="+20 100 000 0000"
              value={docForm.phone}
              style={fieldErrors.phone ? errStyle : undefined}
              onChange={(e) => updateDoc('phone', e.target.value)}
              required
            />
            {fieldErrors.phone && <span style={errTxt}>{fieldErrors.phone}</span>}
          </label>

          <label className="field">
            <span>{t('clinicName')}</span>
            <input
              className="input"
              type="text"
              placeholder={t('clinicNamePlaceholder')}
              value={docForm.clinicName}
              style={fieldErrors.clinicName ? errStyle : undefined}
              onChange={(e) => updateDoc('clinicName', e.target.value)}
              required
            />
            {fieldErrors.clinicName && <span style={errTxt}>{fieldErrors.clinicName}</span>}
          </label>

          <label className="field">
            <span>{t('clinicAddress')}</span>
            <input
              className="input"
              type="text"
              placeholder={t('clinicAddressPlaceholder')}
              value={docForm.clinicAddress}
              style={fieldErrors.clinicAddress ? errStyle : undefined}
              onChange={(e) => updateDoc('clinicAddress', e.target.value)}
              required
            />
            {fieldErrors.clinicAddress && <span style={errTxt}>{fieldErrors.clinicAddress}</span>}
          </label>

          <label className="field field-full">
            <span>{t('qualificationsLabel')}</span>
            <textarea
              className="textarea"
              rows={2}
              placeholder={t('qualificationsPlaceholder')}
              value={docForm.qualifications}
              style={fieldErrors.qualifications ? errStyle : undefined}
              onChange={(e) => updateDoc('qualifications', e.target.value)}
              required
            />
            {fieldErrors.qualifications && <span style={errTxt}>{fieldErrors.qualifications}</span>}
          </label>

          <label className="field field-full">
            <span>{t('password')}</span>
            <div style={{ position: 'relative' }}>
              <input
                className="input"
                type={showPwd ? 'text' : 'password'}
                value={docForm.password}
                placeholder={t('passwordPlaceholder')}
                style={{ paddingInlineEnd: 40, ...(fieldErrors.password ? errStyle : {}) }}
                onChange={(e) => updateDoc('password', e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                aria-label="Toggle password visibility"
                style={{
                  position: 'absolute',
                  insetInlineEnd: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 0,
                  background: 'transparent',
                  color: 'var(--mut)',
                  padding: 4,
                }}
              >
                {showPwd ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
              </button>
            </div>
            {fieldErrors.password && <span style={errTxt}>{fieldErrors.password}</span>}
          </label>

          <div className="field field-full">
            <span>{t('profilePhoto')}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <DoctorAvatar
                doctor={{
                  name: docForm.name || 'DR',
                  photo: docForm.photo || photoUrlInput,
                }}
                size={46}
              />
              <label className="btn btn-sm btn-soft" style={{ cursor: 'pointer' }}>
                {t('uploadPhoto')}
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handlePhotoFile(e.target.files?.[0])}
                />
              </label>
              <input
                className="input"
                style={{ flex: '1 1 170px', ...(fieldErrors.photo ? errStyle : {}) }}
                placeholder={t('photoUrlPlaceholder')}
                value={photoUrlInput}
                onChange={(e) => {
                  setPhotoUrlInput(e.target.value);
                  updateDoc('photo', e.target.value);
                }}
              />
              {(docForm.photo || photoUrlInput) && (
                <button
                  type="button"
                  className="btn btn-sm btn-danger-soft"
                  onClick={() => {
                    setPhotoUrlInput('');
                    updateDoc('photo', '');
                  }}
                >
                  {t('removePhoto')}
                </button>
              )}
            </div>
            {fieldErrors.photo && <span style={errTxt}>{fieldErrors.photo}</span>}
          </div>

          {error && (
            <div className="badge b-err field-full" style={{ padding: '8px 12px', borderRadius: 10, whiteSpace: 'normal' }}>
              {error}
            </div>
          )}

          <button
            className="btn btn-pri field-full"
            type="submit"
            disabled={loading}
            style={{ padding: '11px 16px', marginTop: 4 }}
          >
            {loading ? '...' : t('createAccount')}
          </button>
        </form>
      )}

      <div
        style={{
          marginTop: 18,
          paddingTop: 14,
          borderTop: '1px solid var(--bd)',
          textAlign: 'center',
          fontSize: '0.85rem',
          color: 'var(--mut)',
        }}
      >
        {t('alreadyHaveAccount')}{' '}
        <button
          type="button"
          className="link-btn"
          style={{ fontSize: '0.85rem' }}
          onClick={onBackToLogin}
        >
          {t('backToLogin')}
        </button>
      </div>
    </div>
  );
}
