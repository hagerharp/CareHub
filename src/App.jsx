import React, { useEffect, useState } from 'react';
import {
  INITIAL_ACTIVITY,
  INITIAL_APPTS,
  INITIAL_CONVERSATIONS,
  INITIAL_DOCTORS,
  INITIAL_OPS,
  INITIAL_PATIENTS,
  INITIAL_REVIEWS,
  INITIAL_USERS,
} from './data';
import { canAccess, homePage } from './permissions';
import Users from './components/Users';
import ActivityLog from './components/ActivityLog';
import { D } from './i18n';
import AIAgent from './components/AIAgent';
import Appointments from './components/Appointments';
import Dashboard from './components/Dashboard';
import DoctorPortal from './components/DoctorPortal';
import Doctors from './components/Doctors';
import Layout from './components/Layout';
import Login from './components/Login';
import Operations from './components/Operations';
import PatientDashboard from './components/PatientDashboard';
import Patients from './components/Patients';
import Reports from './components/Reports';
import Profile from './components/Profile';
import WhatsApp from './components/WhatsApp';

function usePersist(key, initial) {
  const [val, setVal] = useState(() => {
    try {
      const raw = localStorage.getItem(`ch_${key}`);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(`ch_${key}`, JSON.stringify(val));
    } catch {
      // ignore storage quota errors
    }
  }, [key, val]);
  return [val, setVal];
}

export default function App() {
  const [lang, setLang] = usePersist('lang', 'en');
  const [theme, setTheme] = usePersist('theme', 'light');
  const [sessionUser, setUser] = usePersist('user', null);
  const [page, setPage] = usePersist('page', 'dash');

  const [users, setUsers] = usePersist('users', INITIAL_USERS);
  // Always use the live approved & active account record so role/status changes apply immediately
  const user = sessionUser
    ? users.find(
        (u) =>
          u.id === sessionUser.id &&
          u.active !== false &&
          (!u.approvalStatus || u.approvalStatus === 'approved')
      ) || null
    : null;
  const [doctors, setDoctors] = usePersist('doctors', INITIAL_DOCTORS);
  const [patients, setPatients] = usePersist('patients', INITIAL_PATIENTS);
  const [appts, setAppts] = usePersist('appts', INITIAL_APPTS);
  const [fups, setFups] = usePersist('fups', []);
  const [ops, setOps] = usePersist('ops', INITIAL_OPS);
  const [reviews, setReviews] = usePersist('reviews', INITIAL_REVIEWS);
  const [conversations, setConversations] = usePersist('convs', INITIAL_CONVERSATIONS);
  const [activity, setActivity] = usePersist('activity', INITIAL_ACTIVITY);

  const [toast, setToast] = useState(null);

  const t = (k) => D[lang]?.[k] || k;

  useEffect(() => {
    if (sessionUser && !user) setUser(null);
  }, [sessionUser, user]);

  // Seed demo patient accounts & doctor profile fields once for existing localStorage caches
  useEffect(() => {
    try {
      if (localStorage.getItem('ch_dir_v1')) return;
      const demoPatients = INITIAL_USERS.filter((u) => u.role === 'patient');
      setUsers((prev) => {
        const missing = demoPatients.filter((dp) => !prev.some((u) => u.id === dp.id));
        return missing.length ? [...prev, ...missing] : prev;
      });
      setPatients((prev) =>
        prev.map((p) => {
          const seed = INITIAL_PATIENTS.find((x) => x.id === p.id);
          return seed && !p.email
            ? { ...p, email: seed.email, dob: seed.dob, gender: seed.gender }
            : p;
        })
      );
      setDoctors((prev) =>
        prev.map((d) => {
          const seed = INITIAL_DOCTORS.find((x) => x.id === d.id);
          if (!seed || d.bio !== undefined) return d;
          return {
            ...seed,
            ...d,
            photo: d.photo ?? seed.photo,
            experienceYears: d.experienceYears ?? seed.experienceYears,
            bio: d.bio ?? seed.bio,
            bioAr: d.bioAr ?? seed.bioAr,
            clinicName: d.clinicName ?? seed.clinicName,
            clinicNameAr: d.clinicNameAr ?? seed.clinicNameAr,
            clinicAddress: d.clinicAddress ?? seed.clinicAddress,
            clinicAddressAr: d.clinicAddressAr ?? seed.clinicAddressAr,
            clinicPhotos: d.clinicPhotos ?? seed.clinicPhotos,
            degrees: d.degrees ?? seed.degrees,
            degreesAr: d.degreesAr ?? seed.degreesAr,
            certificates: d.certificates ?? seed.certificates,
            certificatesAr: d.certificatesAr ?? seed.certificatesAr,
          };
        })
      );
      localStorage.setItem('ch_dir_v1', '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.title = 'CareHub';
    const root = document.documentElement;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    root.lang = lang;
    root.dataset.theme = theme;
  }, [lang, theme]);

  const notify = (msg, type = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2600);
  };

  const logActivity = (text, meta = {}) => {
    setActivity((prev) => [
      { id: Date.now(), type: meta.type || 'event', text, by: user ? user.name : '', ts: Date.now(), ...meta },
      ...prev.slice(0, 99),
    ]);
  };

  const handleLogin = (loggedUser) => {
    setUser(loggedUser);
    setPage(homePage(loggedUser.role));
    notify(`${t('welcomeDoctor')} ${loggedUser.name}`, 'ok');
  };

  const handleRegisterAccount = (regRole, payload) => {
    if (regRole === 'patient') {
      setPatients((prev) => [...prev, payload.patient]);
      setUsers((prev) => [...prev, payload.user]);
      notify(t('registerSuccess'), 'ok');
    } else if (regRole === 'doctor') {
      setDoctors((prev) => [...prev, payload.doctor]);
      setUsers((prev) => [...prev, payload.user]);
      logActivity(`${t('pendingApproval')}: ${payload.user.name}`);
      notify(t('doctorRegisterSubmitted'), 'ok');
    } else if (regRole === 'admin') {
      setUsers((prev) => [...prev, payload.user]);
      notify(t('adminRegisterSuccessLogin'), 'ok');
    }
  };

  const handleLogout = () => {
    setUser(null);
  };

  if (!user) {
    return (
      <Login
        t={t}
        lang={lang}
        setLang={setLang}
        onLogin={handleLogin}
        users={users}
        doctors={doctors}
        patients={patients}
        onRegisterAccount={handleRegisterAccount}
      />
    );
  }

  // Route guard: each role can only open the pages allowed for it (see permissions.js)
  const isDoctor = user.role === 'doctor';
  const isPatient = user.role === 'patient';
  const activePage = canAccess(user.role, page) ? page : homePage(user.role);

  const renderContent = () => {
    if (isDoctor && activePage !== 'profile') {
      return (
        <DoctorPortal
          user={user}
          page={activePage}
          setPage={setPage}
          t={t}
          lang={lang}
          doctors={doctors}
          setDoctors={setDoctors}
          patients={patients}
          appts={appts}
          setAppts={setAppts}
          reviews={reviews}
          setReviews={setReviews}
          notify={notify}
        />
      );
    }

    if (isPatient && activePage !== 'profile' && activePage !== 'pat-profile') {
      return (
        <PatientDashboard
          user={user}
          page={activePage}
          setPage={setPage}
          t={t}
          lang={lang}
          doctors={doctors}
          patients={patients}
          appts={appts}
          setAppts={setAppts}
          reviews={reviews}
          setReviews={setReviews}
          conversations={conversations}
          setConversations={setConversations}
          notify={notify}
          logActivity={logActivity}
        />
      );
    }

    switch (activePage) {
      case 'dash':
        return (
          <Dashboard
            t={t}
            lang={lang}
            doctors={doctors}
            patients={patients}
            appts={appts}
            ops={ops}
            activity={activity}
            setPage={setPage}
          />
        );
      case 'doctors':
        return <Doctors t={t} lang={lang} doctors={doctors} setDoctors={setDoctors} notify={notify} role={user.role} logActivity={logActivity} />;
      case 'patients':
        return (
          <Patients
            t={t}
            lang={lang}
            patients={patients}
            setPatients={setPatients}
            doctors={doctors}
            appts={appts}
            fups={fups}
            setFups={setFups}
            notify={notify}
          />
        );
      case 'appointments':
        return (
          <Appointments
            t={t}
            lang={lang}
            doctors={doctors}
            patients={patients}
            appts={appts}
            setAppts={setAppts}
            logActivity={logActivity}
            notify={notify}
          />
        );
      case 'operations':
        return (
          <Operations
            t={t}
            lang={lang}
            patients={patients}
            doctors={doctors}
            ops={ops}
            setOps={setOps}
            logActivity={logActivity}
            notify={notify}
          />
        );
      case 'ai':
        return (
          <AIAgent
            t={t}
            lang={lang}
            doctors={doctors}
            conversations={conversations}
            setConversations={setConversations}
            notify={notify}
          />
        );
      case 'wa':
        return (
          <WhatsApp
            t={t}
            lang={lang}
            doctors={doctors}
            patients={patients}
            appts={appts}
            setAppts={setAppts}
            conversations={conversations}
            setConversations={setConversations}
            logActivity={logActivity}
            notify={notify}
          />
        );
      case 'reports':
        return <Reports t={t} lang={lang} doctors={doctors} patients={patients} appts={appts} ops={ops} />;
      case 'activity':
        return <ActivityLog t={t} lang={lang} activity={activity} />;
      case 'users':
        return (
          <Users
            t={t}
            lang={lang}
            users={users}
            setUsers={setUsers}
            doctors={doctors}
            setDoctors={setDoctors}
            currentUser={user}
            notify={notify}
            logActivity={logActivity}
          />
        );
      case 'pat-profile':
      case 'profile':
        return (
          <Profile
            t={t}
            lang={lang}
            user={user}
            doctors={doctors}
            patients={patients}
            appts={appts}
            setPage={setPage}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
      <Layout
        user={user}
        page={activePage}
        setPage={setPage}
        lang={lang}
        setLang={setLang}
        theme={theme}
        setTheme={setTheme}
        t={t}
        onLogout={handleLogout}
        doctors={doctors}
        patients={patients}
        appts={appts}
        activity={activity}
      >
        {renderContent()}
      </Layout>

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </>
  );
}
