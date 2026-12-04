import React, { useEffect, useState } from 'react';
import { DAYS } from '../data';
import { api } from '../services';
import {
  AlertCircleIcon,
  BotIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  MicIcon,
  SendIcon,
  StethoscopeIcon,
  UsersIcon,
} from './Icons';
import { Avatar, EmptyState, Modal, StatCard, StatusBadge } from './UI';
import DoctorDirectory from './DoctorDirectory';

function PatientAIChat({
  t,
  lang,
  user,
  patient,
  doctors,
  conversations,
  setConversations,
  height = 500,
}) {
  const [txt, setTxt] = useState('');
  const [typing, setTyping] = useState(false);
  const [recording, setRecording] = useState(false);
  const [sec, setSec] = useState(0);

  useEffect(() => {
    if (!recording) return;
    const i = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(i);
  }, [recording]);

  // Strict data isolation: patient can only read/write their own conversation
  const myConv =
    user.patientId != null
      ? conversations.find((c) => c.patientId === user.patientId) || null
      : null;

  const nowT = () => new Date().toTimeString().slice(0, 5);
  const displayMessages = myConv?.messages?.length
    ? myConv.messages
    : [
        {
          id: 'welcome',
          from: 'bot',
          text: t('patientAiWelcome'),
          time: nowT(),
        },
      ];

  const appendMessagesToPatientConv = (msgsToAppend, timeStr) => {
    setConversations((prev) => {
      const existing = prev.find((c) => c.patientId === user.patientId);
      if (existing) {
        return prev.map((c) =>
          c.patientId === user.patientId
            ? { ...c, lastTime: timeStr, messages: [...c.messages, ...msgsToAppend] }
            : c
        );
      }
      const welcomeMsg = {
        id: Date.now() - 1,
        from: 'bot',
        text: t('patientAiWelcome'),
        time: timeStr,
      };
      return [
        ...prev,
        {
          id: `conv-pat-${user.patientId}`,
          patientId: user.patientId,
          contactName: patient?.name || user.name,
          phone: patient?.phone || user.phone || '',
          status: 'AI Handling',
          doctorId: doctors[0]?.id || 1,
          aiBooked: false,
          needsHuman: false,
          lastTime: timeStr,
          messages: [welcomeMsg, ...msgsToAppend],
        },
      ];
    });
  };

  const send = (text) => {
    if (!text.trim() || user.patientId == null) return;
    const timeStr = nowT();
    const msg = { id: Date.now(), from: 'me', text, time: timeStr };
    appendMessagesToPatientConv([msg], timeStr);
    setTxt('');

    if (!myConv?.needsHuman) {
      setTyping(true);
      api.reply(text, lang).then((reply) => {
        setTyping(false);
        const replyTime = nowT();
        const botMsg = { id: Date.now() + 1, from: 'bot', text: reply, time: replyTime };
        appendMessagesToPatientConv([botMsg], replyTime);
      });
    }
  };

  const toggleMic = () => {
    if (recording) {
      setRecording(false);
      send(`🎤 0:${String(Math.max(sec, 1)).padStart(2, '0')}`);
    } else {
      setSec(0);
      setRecording(true);
    }
  };

  return (
    <div className="chat-panel" style={{ height }}>
      <div className="chat-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="stat-icon tone-blue" style={{ width: 36, height: 36 }}>
            <BotIcon size={18} />
          </div>
          <div>
            <strong>{t('patientAi')}</strong>
            <div style={{ fontSize: '0.75rem', color: 'var(--mut)' }}>{t('patientAiSub')}</div>
          </div>
        </div>
        <StatusBadge status={myConv?.status || 'AI Handling'} t={t} />
      </div>

      {myConv?.needsHuman && (
        <div
          style={{
            padding: '8px 14px',
            background: 'var(--err-bg)',
            color: 'var(--err)',
            fontSize: '0.8rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <AlertCircleIcon size={15} /> {t('needsHuman')}
        </div>
      )}

      <div className="chat-body">
        {displayMessages.map((m) => (
          <div key={m.id} className={`bubble ${m.from}`}>
            {m.text}
            <small>{m.time}</small>
          </div>
        ))}
        {typing && (
          <div className="bubble bot" style={{ color: 'var(--mut)' }}>
            {t('typing')}
          </div>
        )}
      </div>

      <div
        style={{
          padding: '8px 14px',
          display: 'flex',
          gap: 6,
          flexWrap: 'wrap',
          borderTop: '1px solid var(--bd)',
        }}
      >
        {['sug1', 'sug2', 'sug3'].map((k) => (
          <button key={k} type="button" className="btn btn-sm" onClick={() => send(t(k))}>
            {t(k)}
          </button>
        ))}
      </div>

      <div className="chat-input">
        {recording ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--err)' }}>
            <span className="rec-dot" /> {t('rec')} 0:{String(sec).padStart(2, '0')}
          </div>
        ) : (
          <input
            className="input"
            value={txt}
            placeholder={t('type')}
            onChange={(e) => setTxt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send(txt)}
          />
        )}
        <button
          type="button"
          className={`btn btn-icon ${recording ? 'btn-danger' : ''}`}
          onClick={toggleMic}
          aria-label="Voice message"
        >
          <MicIcon size={16} />
        </button>
        {!recording && (
          <button type="button" className="btn btn-pri" onClick={() => send(txt)}>
            <SendIcon size={15} />
            {t('send')}
          </button>
        )}
      </div>
    </div>
  );
}

export default function PatientDashboard({
  user,
  page,
  setPage,
  t,
  lang,
  doctors,
  patients,
  appts,
  setAppts,
  reviews = [],
  setReviews,
  conversations,
  setConversations,
  notify,
  logActivity,
}) {
  const [apptTab, setApptTab] = useState('upcoming'); // 'upcoming' | 'all'
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [directoryDocId, setDirectoryDocId] = useState(null);

  // Strict data isolation: only the logged-in patient's own profile & appointments
  const patient =
    user.patientId != null ? patients.find((p) => p.id === user.patientId) || null : null;
  const myAppts =
    user.patientId != null ? appts.filter((a) => a.patientId === user.patientId) : [];

  const today = DAYS[0];
  const upcomingAppts = myAppts
    .filter((a) => a.date >= today && a.status !== 'Cancelled' && a.status !== 'Completed')
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  const sortedAllAppts = [...myAppts].sort((a, b) =>
    (b.date + b.time).localeCompare(a.date + a.time)
  );
  const displayedAppts = apptTab === 'upcoming' ? upcomingAppts : sortedAllAppts;

  const completedCount = myAppts.filter((a) => a.status === 'Completed').length;
  const getDoctor = (id) => doctors.find((d) => d.id === id);

  const displayName =
    lang === 'ar' && (patient?.nameAr || user.nameAr)
      ? patient?.nameAr || user.nameAr
      : patient?.name || user.name;

  const PatientBanner = () => (
    <div
      className="card"
      style={{
        marginBottom: 20,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <Avatar name={patient?.name || user.name} initials={user.initials} large />
        <div>
          <div style={{ fontSize: '0.8rem', color: 'var(--pri)', fontWeight: 600 }}>
            {t('welcomeDoctor')} · {today}
          </div>
          <h1 style={{ margin: '2px 0', fontSize: '1.35rem' }}>{displayName}</h1>
          <div style={{ fontSize: '0.86rem', color: 'var(--mut)' }}>
            <bdi>{patient?.email || user.username}</bdi> · <bdi>{patient?.phone || user.phone || '-'}</bdi>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn btn-sm btn-soft" onClick={() => setPage('pat-profile')}>
          <UsersIcon size={15} />
          {t('myProfile')}
        </button>
        {page !== 'pat-doctors' && (
          <button
            className="btn btn-sm btn-soft"
            onClick={() => {
              setDirectoryDocId(null);
              setPage('pat-doctors');
            }}
          >
            <StethoscopeIcon size={15} />
            {t('browseDoctors')}
          </button>
        )}
        {page === 'pat-ai' ? (
          <button className="btn btn-sm btn-pri" onClick={() => setPage('pat-dash')}>
            <CalendarIcon size={15} />
            {t('myDash')}
          </button>
        ) : (
          <button className="btn btn-sm btn-pri" onClick={() => setPage('pat-ai')}>
            <BotIcon size={15} />
            {t('patientAi')}
          </button>
        )}
      </div>
    </div>
  );

  if (page === 'pat-doctors') {
    return (
      <div>
        <PatientBanner />
        <DoctorDirectory
          user={user}
          doctors={doctors}
          patients={patients}
          appts={appts}
          setAppts={setAppts}
          reviews={reviews}
          setReviews={setReviews}
          t={t}
          lang={lang}
          notify={notify}
          logActivity={logActivity}
          initialDoctorId={directoryDocId}
          onClearInitialDoctor={() => setDirectoryDocId(null)}
        />
      </div>
    );
  }

  if (page === 'pat-ai') {
    return (
      <div>
        <PatientBanner />
        <PatientAIChat
          t={t}
          lang={lang}
          user={user}
          patient={patient}
          doctors={doctors}
          conversations={conversations}
          setConversations={setConversations}
          height={580}
        />
      </div>
    );
  }

  return (
    <div>
      <PatientBanner />

      <div className="stats-grid">
        <StatCard
          title={t('myUpcomingAppts')}
          value={upcomingAppts.length}
          icon={<CalendarIcon size={20} />}
          tone="blue"
        />
        <StatCard
          title={t('Completed')}
          value={completedCount}
          icon={<CheckCircleIcon size={20} />}
          tone="ok"
        />
        <StatCard
          title={t('totalVisitsPatient')}
          value={myAppts.length}
          icon={<ClockIcon size={20} />}
          tone="blue"
        />
      </div>

      <div className="grid-2-wide">
        <div className="card">
          <div className="card-title" style={{ flexWrap: 'wrap' }}>
            <span>{apptTab === 'upcoming' ? t('myUpcomingAppts') : t('allMyAppts')}</span>
            <div className="tabs">
              <button
                className={`tab ${apptTab === 'upcoming' ? 'act' : ''}`}
                onClick={() => setApptTab('upcoming')}
              >
                {t('myUpcomingAppts')}
              </button>
              <button
                className={`tab ${apptTab === 'all' ? 'act' : ''}`}
                onClick={() => setApptTab('all')}
              >
                {t('allMyAppts')}
              </button>
            </div>
          </div>

          {displayedAppts.length ? (
            displayedAppts.map((a) => {
              const doc = getDoctor(a.doctorId);
              const docName = lang === 'ar' && doc?.nameAr ? doc.nameAr : doc?.name || '-';
              const docSpec = lang === 'ar' && doc?.specAr ? doc.specAr : doc?.spec || '-';
              const isCompleted = a.status === 'Completed';
              return (
                <div
                  key={a.id}
                  className={`timeline-item ${isCompleted ? 'is-completed' : ''}`}
                  onClick={() => setSelectedAppt(a)}
                >
                  <div className="timeline-time">
                    <div>{a.time}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--mut)', fontWeight: 500 }}>
                      {a.date}
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.96rem', display: 'block' }}>{docName}</strong>
                        <span
                          style={{
                            fontSize: '0.82rem',
                            color: 'var(--pri)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <StethoscopeIcon size={13} />
                          {docSpec}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                        <span className="badge b-blue">{a.code}</span>
                        <StatusBadge status={a.status} t={t} />
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: '0.82rem',
                        color: 'var(--mut)',
                        marginTop: 6,
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 10,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span>
                        {t(a.type)} · {a.source === 'AI' ? t('aiBookedBadge') : t(a.source)}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {a.status === 'Completed' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-soft"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDirectoryDocId(a.doctorId);
                              setPage('pat-doctors');
                            }}
                          >
                            {reviews.some((r) => r.appointmentId === a.id)
                              ? t('reviewedBadge')
                              : t('leaveReview')}
                          </button>
                        )}
                        <span style={{ color: 'var(--pri)', fontWeight: 600 }}>
                          {t('viewDetails')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <EmptyState icon={<CalendarIcon size={28} />} title={t('noPatientAppts')} />
          )}
        </div>

        <PatientAIChat
          t={t}
          lang={lang}
          user={user}
          patient={patient}
          doctors={doctors}
          conversations={conversations}
          setConversations={setConversations}
          height={520}
        />
      </div>

      <Modal
        open={Boolean(selectedAppt)}
        onClose={() => setSelectedAppt(null)}
        title={t('appointmentDetails')}
      >
        {selectedAppt &&
          (() => {
            const doc = getDoctor(selectedAppt.doctorId);
            const docName = lang === 'ar' && doc?.nameAr ? doc.nameAr : doc?.name || '-';
            const docSpec = lang === 'ar' && doc?.specAr ? doc.specAr : doc?.spec || '-';
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge b-blue">{selectedAppt.code}</span>
                  <StatusBadge status={selectedAppt.status} t={t} />
                </div>
                <div className="appt-meta-box">
                  <div>
                    <strong>{t('doctorLabel')}:</strong> {docName}
                  </div>
                  <div>
                    <strong>{t('specialty')}:</strong> {docSpec}
                  </div>
                  <div>
                    <strong>{t('date')}:</strong> <bdi>{selectedAppt.date}</bdi> ·{' '}
                    <bdi>{selectedAppt.time}</bdi>
                  </div>
                  <div>
                    <strong>{t('appointmentType')}:</strong> {t(selectedAppt.type)}
                  </div>
                  <div>
                    <strong>{t('bookingSource')}:</strong>{' '}
                    {selectedAppt.source === 'AI' ? t('aiBookedBadge') : t(selectedAppt.source)}
                  </div>
                  {selectedAppt.notes && (
                    <div>
                      <strong>{t('notes')}:</strong> {selectedAppt.notes}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn btn-sm" onClick={() => setSelectedAppt(null)}>
                    {t('close')}
                  </button>
                </div>
              </div>
            );
          })()}
      </Modal>
    </div>
  );
}
