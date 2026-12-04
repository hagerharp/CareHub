import React, { useState } from 'react';
import { api } from '../services';
import { EyeIcon, EyeOffIcon } from './Icons';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d\s()-]{8,20}$/;

export default function PatientRegister({
  t,
  users,
  doctors = [],
  patients,
  onRegistered,
  onBackToLogin,
  embedded = false,
}) {
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    dob: '',
    gender: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (error) setError('');
  };

  const validate = () => {
    const errs = {};
    const name = form.fullName.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const digitCount = phone.replace(/\D/g, '').length;

    if (name.length < 2) errs.fullName = t('invalidName');
    if (!EMAIL_RE.test(email)) {
      errs.email = t('invalidEmail');
    } else {
      const duplicate =
        (users || []).some(
          (u) =>
            (u.username || '').toLowerCase() === email ||
            (u.email || '').toLowerCase() === email
        ) ||
        (doctors || []).some((d) => (d.email || '').toLowerCase() === email) ||
        (patients || []).some((p) => (p.email || '').toLowerCase() === email);
      if (duplicate) errs.email = t('emailTaken');
    }

    if (!PHONE_RE.test(phone) || digitCount < 8) errs.phone = t('invalidPhone');
    if (!form.dob || form.dob > today || form.dob < '1900-01-01') errs.dob = t('invalidDob');
    if (!['male', 'female'].includes(form.gender)) errs.gender = t('invalidGender');
    if (form.password.length < 6) errs.password = t('passwordShort');
    if (!form.confirmPassword || form.confirmPassword !== form.password) {
      errs.confirmPassword = t('passwordMismatch');
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setLoading(true);
    const res = await api.registerPatient(users, patients, form, doctors);
    setLoading(false);

    if (!res.ok) {
      if (res.error === 'emailTaken') {
        setFieldErrors((prev) => ({ ...prev, email: t('emailTaken') }));
      }
      setError(t(res.error));
      return;
    }

    onRegistered(res.user, res.patient);
  };

  const errStyle = { borderColor: 'var(--err)' };
  const errTxt = { color: 'var(--err)', fontSize: '0.75rem', fontWeight: 500 };

  return (
    <div>
      {!embedded && (
        <>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>{t('registerTitle')}</h1>
          <p style={{ margin: '0 0 16px', color: 'var(--mut)', fontSize: '0.88rem' }}>
            {t('registerSubtitle')}
          </p>
        </>
      )}

      <div
        className="badge b-blue"
        style={{
          padding: '8px 12px',
          borderRadius: 10,
          whiteSpace: 'normal',
          fontWeight: 500,
          lineHeight: 1.4,
          marginBottom: 16,
          width: '100%',
        }}
      >
        {t('demoPatientAuthNote')}
      </div>

      <form onSubmit={handleSubmit} noValidate className="form-grid">
        <label className="field field-full">
          <span>{t('fullName')}</span>
          <input
            className="input"
            type="text"
            value={form.fullName}
            style={fieldErrors.fullName ? errStyle : undefined}
            onChange={(e) => updateField('fullName', e.target.value)}
            required
          />
          {fieldErrors.fullName && <span style={errTxt}>{fieldErrors.fullName}</span>}
        </label>

        <label className="field">
          <span>{t('email')}</span>
          <input
            className="input"
            type="email"
            dir="ltr"
            value={form.email}
            placeholder="name@example.com"
            style={fieldErrors.email ? errStyle : undefined}
            onChange={(e) => updateField('email', e.target.value)}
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
            value={form.phone}
            placeholder="+20 100 000 0000"
            style={fieldErrors.phone ? errStyle : undefined}
            onChange={(e) => updateField('phone', e.target.value)}
            required
          />
          {fieldErrors.phone && <span style={errTxt}>{fieldErrors.phone}</span>}
        </label>

        <label className="field">
          <span>{t('dob')}</span>
          <input
            className="input"
            type="date"
            max={today}
            value={form.dob}
            style={fieldErrors.dob ? errStyle : undefined}
            onChange={(e) => updateField('dob', e.target.value)}
            required
          />
          {fieldErrors.dob && <span style={errTxt}>{fieldErrors.dob}</span>}
        </label>

        <label className="field">
          <span>{t('gender')}</span>
          <select
            className="select"
            value={form.gender}
            style={fieldErrors.gender ? errStyle : undefined}
            onChange={(e) => updateField('gender', e.target.value)}
            required
          >
            <option value="">{t('selectGender')}</option>
            <option value="male">{t('male')}</option>
            <option value="female">{t('female')}</option>
          </select>
          {fieldErrors.gender && <span style={errTxt}>{fieldErrors.gender}</span>}
        </label>

        <label className="field">
          <span>{t('password')}</span>
          <div style={{ position: 'relative' }}>
            <input
              className="input"
              type={showPwd ? 'text' : 'password'}
              value={form.password}
              placeholder={t('passwordPlaceholder')}
              style={{
                paddingInlineEnd: 40,
                ...(fieldErrors.password ? errStyle : {}),
              }}
              onChange={(e) => updateField('password', e.target.value)}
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
              value={form.confirmPassword}
              placeholder={t('confirmPasswordPlaceholder')}
              style={{
                paddingInlineEnd: 40,
                ...(fieldErrors.confirmPassword ? errStyle : {}),
              }}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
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
          <div
            className="badge b-err field-full"
            style={{ padding: '8px 12px', borderRadius: 10, whiteSpace: 'normal' }}
          >
            {error}
          </div>
        )}

        <button
          className="btn btn-pri field-full"
          type="submit"
          disabled={loading}
          style={{ padding: '11px 16px', marginTop: 4 }}
        >
          {loading ? '...' : t('registerAccount')}
        </button>
      </form>

      {!embedded && (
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
      )}
    </div>
  );
}
