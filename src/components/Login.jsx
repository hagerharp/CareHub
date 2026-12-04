import logoFull from '../assets/logo-full.png';
import React, { useState } from 'react';
import { api } from '../services';
import {
  EyeIcon,
  EyeOffIcon,
  GlobeIcon,
  ShieldIcon,
  StethoscopeIcon,
  UsersIcon,
} from './Icons';
import Register from './Register';

const DEFAULT_IDENTIFIERS = {
  admin: 'admin@carehub.med',
  doctor: 'sara.nabil@carehub.med',
  patient: 'fatma.hassan@carehub.med',
};

export default function Login({
  t,
  lang,
  setLang,
  onLogin,
  users,
  doctors,
  patients,
  onRegisterAccount,
}) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [accountType, setAccountType] = useState('admin'); // 'admin' | 'doctor' | 'patient'
  const [identifier, setIdentifier] = useState(DEFAULT_IDENTIFIERS.admin);
  const [password, setPassword] = useState('password123');
  const [manualEdit, setManualEdit] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleAccountTypeChange = (type) => {
    setAccountType(type);
    setError('');
    setForgotMsg('');
    setSuccessMsg('');
    if (!manualEdit) {
      setIdentifier(DEFAULT_IDENTIFIERS[type]);
      setPassword('password123');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);
    const res = await api.login(users, identifier, password, accountType);
    setLoading(false);
    if (!res.ok) {
      setError(t(res.error));
      return;
    }
    onLogin(res.user, remember);
  };

  const fillDemo = (user) => {
    setIdentifier(user.username);
    setPassword(user.password);
    setManualEdit(false);
    setError('');
    setSuccessMsg('');
  };

  const handleRegistered = (regRole, payload) => {
    onRegisterAccount(regRole, payload);
    setMode('login');
    setAccountType(regRole);
    setIdentifier(payload.user.email || payload.user.username);
    setPassword('');
    setManualEdit(true);
    setError('');
    setForgotMsg('');
    setSuccessMsg(
      regRole === 'doctor'
        ? t('doctorRegisterSubmitted')
        : regRole === 'admin'
          ? t('adminRegisterSuccessLogin')
          : t('registerSuccessLogin')
    );
  };

  const demoUsers = users.filter((u) => {
    if (u.active === false) return false;
    if (u.approvalStatus && u.approvalStatus !== 'approved') return false;
    if (u.isDemo === false) return false;
    if (accountType === 'admin') return u.role === 'admin' || u.role === 'reception';
    if (accountType === 'doctor') return u.role === 'doctor';
    return u.role === 'patient';
  });

  return (
    <div className="login-page">
      <div className="login-hero">
        <div className="login-logo-panel">
          <img src={logoFull} alt="CareHub - Smart Care. Better Health" />
        </div>

        <div style={{ maxWidth: 460 }}>
          <h2 style={{ fontSize: '2rem', lineHeight: 1.25, margin: '0 0 14px' }}>
            {lang === 'ar'
              ? 'منصة متكاملة لإدارة المركز الطبي وجدول الأطباء'
              : 'Modern Multi-Specialty Medical Center Platform'}
          </h2>
          <p style={{ opacity: 0.9, lineHeight: 1.6, margin: '0 0 28px' }}>
            {lang === 'ar'
              ? 'إدارة المواعيد، بوابة خاصة لكل طبيب، حجوزات المساعد الذكي عبر واتساب، وتنسيق العمليات الجراحية في مكان واحد.'
              : 'Unified scheduling, dedicated doctor portals, AI-assisted WhatsApp bookings, and surgical operations coordination in one clean workspace.'}
          </p>
          <div style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <StethoscopeIcon size={18} />
              <span>
                {lang === 'ar'
                  ? 'لوحة تحكم مخصصة لكل طبيب بخصوصية كاملة'
                  : 'Dedicated Doctor Dashboard with strict schedule privacy'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <UsersIcon size={18} />
              <span>
                {lang === 'ar'
                  ? 'صلاحيات واضحة للمدير والاستقبال والأطباء'
                  : 'Role-based workspace for Admin, Reception, and Doctors'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShieldIcon size={18} />
              <span>
                {lang === 'ar'
                  ? 'منع تضارب المواعيد والتذكير التلقائي عبر واتساب'
                  : 'Double-booking prevention & automated WhatsApp reminders'}
              </span>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.8rem', opacity: 0.78 }}>{t('demoAuthNote')}</div>
      </div>

      <div className="login-form-wrap">
        <div className="login-card" style={mode === 'register' ? { maxWidth: 520 } : undefined}>
          <img className="login-card-logo" src={logoFull} alt="CareHub" />
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginBottom: 20 }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
            >
              <GlobeIcon size={15} />
              {lang === 'en' ? 'العربية' : 'English'}
            </button>
          </div>

          {mode === 'register' ? (
            <Register
              t={t}
              lang={lang}
              initialRole={accountType}
              users={users}
              doctors={doctors}
              patients={patients}
              onRegisterSuccess={handleRegistered}
              onBackToLogin={() => {
                setMode('login');
                setError('');
              }}
            />
          ) : (
            <>
              <h1 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>{t('loginTitle')}</h1>
              <p style={{ margin: '0 0 18px', color: 'var(--mut)', fontSize: '0.88rem' }}>
                {t('loginSubtitle')}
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
                        className={`tab ${accountType === opt.id ? 'act' : ''}`}
                        style={{ flex: 1, justifyContent: 'center' }}
                        onClick={() => handleAccountTypeChange(opt.id)}
                      >
                        <OptIcon size={14} />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {accountType === 'patient' && (
                <div
                  className="badge b-blue"
                  style={{
                    padding: '8px 12px',
                    borderRadius: 10,
                    whiteSpace: 'normal',
                    fontWeight: 500,
                    lineHeight: 1.4,
                    marginBottom: 14,
                    width: '100%',
                  }}
                >
                  {t('demoPatientAuthNote')}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <label className="field">
                  <span>{t('emailOrUser')}</span>
                  <input
                    className="input"
                    type="text"
                    value={identifier}
                    placeholder={`e.g. ${DEFAULT_IDENTIFIERS[accountType]}`}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      setManualEdit(true);
                    }}
                    required
                  />
                </label>

                <label className="field">
                  <span>{t('password')}</span>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="input"
                      type={showPwd ? 'text' : 'password'}
                      value={password}
                      placeholder={t('passwordPlaceholder')}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setManualEdit(true);
                      }}
                      style={{ paddingInlineEnd: 40 }}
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
                </label>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.83rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--mut)' }}>
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    {t('rememberMe')}
                  </label>
                  <button
                    type="button"
                    style={{ border: 0, background: 'transparent', color: 'var(--pri)', fontWeight: 500, padding: 0 }}
                    onClick={() => setForgotMsg(t('forgotNotice'))}
                  >
                    {t('forgotPassword')}
                  </button>
                </div>

                {successMsg && (
                  <div
                    className={`badge ${accountType === 'doctor' ? 'b-warn' : 'b-ok'}`}
                    style={{ padding: '8px 12px', borderRadius: 10, whiteSpace: 'normal' }}
                  >
                    {successMsg}
                  </div>
                )}
                {error && (
                  <div className="badge b-err" style={{ padding: '8px 12px', borderRadius: 10, whiteSpace: 'normal' }}>
                    {error}
                  </div>
                )}
                {forgotMsg && (
                  <div className="badge b-blue" style={{ padding: '8px 12px', borderRadius: 10, whiteSpace: 'normal' }}>
                    {forgotMsg}
                  </div>
                )}

                <button className="btn btn-pri" type="submit" disabled={loading} style={{ padding: '11px 16px' }}>
                  {loading ? '...' : t('signIn')}
                </button>
              </form>

              <div
                style={{
                  marginTop: 14,
                  textAlign: 'center',
                  fontSize: '0.85rem',
                  color: 'var(--mut)',
                }}
              >
                {t('noAccountPrompt')}{' '}
                <button
                  type="button"
                  className="link-btn"
                  style={{ fontSize: '0.85rem' }}
                  onClick={() => {
                    setMode('register');
                    setError('');
                    setForgotMsg('');
                    setSuccessMsg('');
                  }}
                >
                  {t('createAccount')}
                </button>
              </div>

              <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--bd)' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--mut)', marginBottom: 8 }}>
                  {t('demoAccounts')} (password123)
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {demoUsers.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      className={`btn btn-sm ${identifier === u.username ? 'btn-soft' : ''}`}
                      onClick={() => fillDemo(u)}
                    >
                      <span>{lang === 'ar' && u.nameAr ? u.nameAr : u.name}</span>
                      <span className="badge b-mut" style={{ fontSize: '0.68rem' }}>
                        {t(u.role)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
