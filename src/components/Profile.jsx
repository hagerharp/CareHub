import React from 'react';
import { DAYS } from '../data';
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  PhoneIcon,
  StethoscopeIcon,
  UsersIcon,
} from './Icons';
import { Avatar, DoctorAvatar, StatCard, StatusBadge } from './UI';

const DAY_AR = { Sat: 'السبت', Sun: 'الأحد', Mon: 'الاثنين', Tue: 'الثلاثاء', Wed: 'الأربعاء', Thu: 'الخميس', Fri: 'الجمعة' };

function InfoRow({ label, children }) {
  return (
    <div className="info-row">
      <span className="info-label">{label}</span>
      <span className="info-value">{children}</span>
    </div>
  );
}

export default function Profile({ t, lang, user, doctors, patients, appts, setPage }) {
  const ar = lang === 'ar';
  const isDoctor = user.role === 'doctor';
  const isPatient = user.role === 'patient';
  const doctor = isDoctor ? doctors.find((d) => d.id === user.doctorId) || doctors[0] : null;
  const patient =
    isPatient && user.patientId != null
      ? patients.find((p) => p.id === user.patientId) || null
      : null;

  const displayName =
    ar && (patient?.nameAr || user.nameAr)
      ? patient?.nameAr || user.nameAr
      : patient?.name || user.name;
  const displayTitle = isPatient ? t('patient') : ar && user.titleAr ? user.titleAr : user.title;
  const today = DAYS[0];

  // Doctor & Patient: strictly own data. Reception/Admin: clinic-wide front-desk numbers.
  const myAppts = isDoctor
    ? appts.filter((a) => a.doctorId === doctor.id)
    : isPatient
      ? user.patientId != null
        ? appts.filter((a) => a.patientId === user.patientId)
        : []
      : appts;
  const todayAppts = myAppts.filter((a) => a.date === today);
  const upcomingToday = todayAppts.filter((a) => ['Confirmed', 'Pending', 'Rescheduled'].includes(a.status)).length;
  const upcomingPatient = myAppts.filter(
    (a) => a.date >= today && ['Confirmed', 'Pending', 'Rescheduled'].includes(a.status)
  ).length;
  const completedToday = todayAppts.filter((a) => a.status === 'Completed').length;
  const completedTotal = myAppts.filter((a) => a.status === 'Completed').length;
  const pendingTotal = myAppts.filter((a) => a.status === 'Pending').length;
  const myPatientsCount = isDoctor ? new Set(myAppts.map((a) => a.patientId)).size : patients.length;
  const activeDoctors = doctors.filter((d) => d.available).length;

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{t('myProfile')}</h1>
          <p className="page-sub">
            {isDoctor ? t('profileDoctorSub') : isPatient ? t('profilePatientSub') : t('profileStaffSub')}
          </p>
        </div>
      </div>

      <div className="card profile-hero">
        {isDoctor ? (
          <DoctorAvatar doctor={doctor} large />
        ) : (
          <Avatar name={patient?.name || user.name} initials={user.initials} large />
        )}
        <div style={{ minWidth: 0 }}>
          <div className="profile-name">{displayName}</div>
          <div className="profile-sub">{displayTitle}</div>
        </div>
        <div className="profile-hero-badges">
          <span className="badge b-blue">{t(user.role)}</span>
          {isDoctor && <StatusBadge status={doctor.available ? 'Available' : 'Unavailable'} t={t} />}
          {isDoctor && setPage && (
            <button className="btn btn-sm btn-pri" onClick={() => setPage('doc-profile')}>
              {t('manageProfile')}
            </button>
          )}
        </div>
      </div>

      <div className="stats-grid">
        {isDoctor ? (
          <>
            <StatCard title={t('todayAppts')} value={todayAppts.length} icon={<CalendarIcon size={20} />} tone="blue" />
            <StatCard title={t('upcomingAppts')} value={upcomingToday} icon={<ClockIcon size={20} />} tone="warn" />
            <StatCard title={t('Completed')} value={completedToday} icon={<CheckCircleIcon size={20} />} tone="ok" />
            <StatCard title={t('myPatients')} value={myPatientsCount} icon={<UsersIcon size={20} />} tone="blue" />
          </>
        ) : isPatient ? (
          <>
            <StatCard title={t('myUpcomingAppts')} value={upcomingPatient} icon={<CalendarIcon size={20} />} tone="blue" />
            <StatCard title={t('awaitingConfirm')} value={pendingTotal} icon={<ClockIcon size={20} />} tone="warn" />
            <StatCard title={t('Completed')} value={completedTotal} icon={<CheckCircleIcon size={20} />} tone="ok" />
            <StatCard title={t('totalVisitsPatient')} value={myAppts.length} icon={<UsersIcon size={20} />} tone="blue" />
          </>
        ) : (
          <>
            <StatCard title={t('todayAppts')} value={todayAppts.length} icon={<CalendarIcon size={20} />} tone="blue" />
            <StatCard title={t('awaitingConfirm')} value={pendingTotal} icon={<ClockIcon size={20} />} tone="warn" />
            <StatCard title={t('totalPatients')} value={myPatientsCount} icon={<UsersIcon size={20} />} tone="blue" />
            <StatCard title={t('activeDoctors')} value={activeDoctors} icon={<StethoscopeIcon size={20} />} tone="ok" />
          </>
        )}
      </div>

      <div>
        <div>
          <div className="card">
            <div className="card-title">
              <span>{isDoctor ? t('clinicInfo') : isPatient ? t('personalInfo') : t('contactInfo')}</span>
              {isDoctor ? <StethoscopeIcon size={18} /> : isPatient ? <UsersIcon size={18} /> : <PhoneIcon size={18} />}
            </div>

            {isDoctor ? (
              <>
                <InfoRow label={t('specialty')}>{ar && doctor.specAr ? doctor.specAr : doctor.spec}</InfoRow>
                <InfoRow label={t('email')}>{user.username}</InfoRow>
                <InfoRow label={t('phone')}>
                  <span dir="ltr">{doctor.phone}</span>
                </InfoRow>
                {doctor.experienceYears != null && (
                  <InfoRow label={t('yearsExp')}>
                    {doctor.experienceYears} {t('yearsShort')}
                  </InfoRow>
                )}
                {(ar ? doctor.clinicNameAr || doctor.clinicName : doctor.clinicName) && (
                  <InfoRow label={t('clinicName')}>
                    {ar ? doctor.clinicNameAr || doctor.clinicName : doctor.clinicName}
                  </InfoRow>
                )}
                {(ar ? doctor.clinicAddressAr || doctor.clinicAddress : doctor.clinicAddress) && (
                  <InfoRow label={t('clinicAddress')}>
                    {ar ? doctor.clinicAddressAr || doctor.clinicAddress : doctor.clinicAddress}
                  </InfoRow>
                )}
                {(ar ? doctor.bioAr || doctor.bio : doctor.bio) && (
                  <InfoRow label={t('biography')}>
                    {ar ? doctor.bioAr || doctor.bio : doctor.bio}
                  </InfoRow>
                )}
                <InfoRow label={t('workingHours')}>
                  <span dir="ltr">{doctor.workingHours}</span>
                </InfoRow>
                <InfoRow label={t('consultDuration')}>
                  {doctor.consultationDuration} {t('minutesShort')}
                </InfoRow>
                <InfoRow label={t('workingDays')}>
                  <span className="chip-grid">
                    {doctor.workingDays.map((d) => (
                      <span key={d} className="slot-chip on">
                        {ar ? DAY_AR[d] || d : d}
                      </span>
                    ))}
                  </span>
                </InfoRow>
              </>
            ) : isPatient ? (
              <>
                <InfoRow label={t('fullName')}>{displayName}</InfoRow>
                <InfoRow label={t('email')}>
                  <span dir="ltr">{patient?.email || user.username}</span>
                </InfoRow>
                <InfoRow label={t('phone')}>
                  <span dir="ltr">{patient?.phone || user.phone || '-'}</span>
                </InfoRow>
                <InfoRow label={t('dob')}>
                  <span dir="ltr">{patient?.dob || user.dob || '-'}</span>
                </InfoRow>
                <InfoRow label={t('gender')}>
                  {patient?.gender || user.gender ? t(patient?.gender || user.gender) : '-'}
                </InfoRow>
                <InfoRow label={t('regDate')}>
                  <span dir="ltr">{patient?.regDate || '-'}</span>
                </InfoRow>
              </>
            ) : (
              <>
                <InfoRow label={t('roleLabel')}>{displayTitle}</InfoRow>
                <InfoRow label={t('email')}>{user.username}</InfoRow>
                <InfoRow label={t('deskInfo')}>{t(user.role)}</InfoRow>
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
