import React, { useState } from 'react';
import { BellIcon, BotIcon, CheckCircleIcon, MessageSquareIcon, SendIcon, XCircleIcon } from './Icons';
import { Avatar, StatusBadge } from './UI';

export default function WhatsApp({
  t,
  lang,
  doctors,
  patients,
  appts,
  setAppts,
  conversations,
  setConversations,
  logActivity,
  notify,
}) {
  const [tab, setTab] = useState('reminders'); // reminders | chats
  const [selectedId, setSelectedId] = useState(conversations[0]?.id || 'conv-1');
  const [txt, setTxt] = useState('');

  const active = conversations.find((c) => c.id === selectedId) || conversations[0];
  const getPatient = (id) => patients.find((p) => p.id === id);
  const getDoctor = (id) => doctors.find((d) => d.id === id);

  const sendStaffReply = (e) => {
    e.preventDefault();
    if (!txt.trim() || !active) return;
    const msg = {
      id: Date.now(),
      from: 'bot',
      text: txt,
      time: new Date().toTimeString().slice(0, 5),
    };
    setConversations((prev) =>
      prev.map((c) => (c.id === active.id ? { ...c, messages: [...c.messages, msg] } : c))
    );
    setTxt('');
  };

  const sendReminder = (appt) => {
    setAppts((prev) =>
      prev.map((a) => (a.id === appt.id ? { ...a, reminder24h: 'Sent' } : a))
    );
    logActivity(`WhatsApp 24h reminder sent for ${appt.code}`);
    notify(t('sendReminder'), 'ok');
  };

  const simulatePatientResponse = (appt, action) => {
    if (action === 'confirm') {
      setAppts((prev) =>
        prev.map((a) =>
          a.id === appt.id ? { ...a, status: 'Confirmed', reminder24h: 'Confirmed' } : a
        )
      );
      logActivity(`Patient confirmed ${appt.code} via WhatsApp reminder`);
      notify(t('Confirmed'), 'ok');
    } else if (action === 'cancel') {
      setAppts((prev) =>
        prev.map((a) =>
          a.id === appt.id ? { ...a, status: 'Cancelled', reminder24h: 'Cancelled' } : a
        )
      );
      logActivity(`Patient cancelled ${appt.code} via WhatsApp — slot released`);
      notify(t('Cancelled'), 'ok');
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{t('wa')}</h1>
          <p className="page-sub">
            {lang === 'ar'
              ? 'إدارة محادثات واتساب والتذكير التلقائي بالمواعيد'
              : 'WhatsApp patient messaging & automated 24h / 2h appointment reminders'}
          </p>
        </div>
        <div className="tabs">
          <button className={`tab ${tab === 'reminders' ? 'act' : ''}`} onClick={() => setTab('reminders')}>
            <BellIcon size={15} /> {t('remindersTitle')}
          </button>
          <button className={`tab ${tab === 'chats' ? 'act' : ''}`} onClick={() => setTab('chats')}>
            <MessageSquareIcon size={15} /> {t('conversations')}
          </button>
        </div>
      </div>

      {tab === 'reminders' ? (
        <div className="card">
          <div className="card-title">
            <span>{t('remindersTitle')}</span>
            <span className="badge b-blue">{t('reminder24h')} + {t('reminder2h')}</span>
          </div>

          <div className="appt-meta-box" style={{ marginBottom: 16 }}>
            <strong>{lang === 'ar' ? 'قالب التذكير التلقائي:' : 'Automated Reminder Template:'}</strong>
            <span>
              {lang === 'ar'
                ? '«مرحبًا أحمد! هذا تذكير بموعدك مع د. سارة غدًا الساعة 10:00 صباحًا. هل ستتمكن من الحضور؟ (تأكيد / إعادة جدولة / إلغاء)»'
                : '"Hello Ahmed! This is a reminder that your appointment with Dr. Sara is scheduled for tomorrow at 10:00 AM. Will you be able to attend?"'}
            </span>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('appointmentId')}</th>
                  <th>{t('patient')}</th>
                  <th>{t('doctorLabel')}</th>
                  <th>{t('date')}</th>
                  <th>{t('reminder24h')}</th>
                  <th>{t('reminder2h')}</th>
                  <th>{t('status')}</th>
                  <th>{t('actions')}</th>
                </tr>
              </thead>
              <tbody>
                {appts.map((a) => {
                  const pat = getPatient(a.patientId);
                  const doc = getDoctor(a.doctorId);
                  return (
                    <tr key={a.id}>
                      <td><span className="badge b-blue">{a.code}</span></td>
                      <td>{lang === 'ar' && pat?.nameAr ? pat.nameAr : pat?.name}</td>
                      <td>{lang === 'ar' && doc?.nameAr ? doc.nameAr : doc?.name}</td>
                      <td>{a.date} · {a.time}</td>
                      <td><StatusBadge status={a.reminder24h || 'Pending'} t={t} /></td>
                      <td><StatusBadge status={a.reminder2h || 'Pending'} t={t} /></td>
                      <td><StatusBadge status={a.status} t={t} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button className="btn btn-sm btn-soft" onClick={() => sendReminder(a)}>
                            <SendIcon size={13} /> {t('sendReminder')}
                          </button>
                          <button
                            className="btn btn-sm btn-ok"
                            onClick={() => simulatePatientResponse(a, 'confirm')}
                          >
                            <CheckCircleIcon size={13} /> {t('simulateConfirm')}
                          </button>
                          <button
                            className="btn btn-sm btn-danger-soft"
                            onClick={() => simulatePatientResponse(a, 'cancel')}
                          >
                            <XCircleIcon size={13} /> {t('simulateCancel')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="chat-split">
          <div className="card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                style={{
                  border: '1px solid',
                  borderColor: active?.id === c.id ? 'var(--pri)' : 'transparent',
                  background: active?.id === c.id ? 'var(--pri-light)' : 'transparent',
                  borderRadius: 12,
                  padding: 10,
                  textAlign: 'start',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Avatar name={c.contactName} />
                  <div>
                    <strong style={{ fontSize: '0.88rem', display: 'block' }}>{c.contactName}</strong>
                    <span style={{ fontSize: '0.73rem', color: 'var(--mut)' }}><bdi>{c.phone}</bdi></span>
                  </div>
                </div>
                <StatusBadge status={c.status} t={t} />
              </button>
            ))}
          </div>

          {active && (
            <div className="chat-panel">
              <div className="chat-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar name={active.contactName} />
                  <div>
                    <strong>{active.contactName}</strong>
                    <div style={{ fontSize: '0.76rem', color: 'var(--mut)' }}>WhatsApp · <bdi>{active.phone}</bdi></div>
                  </div>
                </div>
                <span className="badge b-blue"><BotIcon size={12} /> {t('AI')}</span>
              </div>
              <div className="chat-body">
                {active.messages.map((m) => (
                  <div key={m.id} className={`bubble ${m.from}`}>
                    {m.text}
                    <small>{m.time}</small>
                  </div>
                ))}
              </div>
              <form className="chat-input" onSubmit={sendStaffReply}>
                <input
                  className="input"
                  value={txt}
                  placeholder={t('type')}
                  onChange={(e) => setTxt(e.target.value)}
                />
                <button type="submit" className="btn btn-pri">
                  <SendIcon size={15} /> {t('send')}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
