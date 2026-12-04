import React, { useEffect, useState } from 'react';
import { api } from '../services';
import { AlertCircleIcon, BotIcon, MicIcon, SendIcon, UsersIcon } from './Icons';
import { Avatar, StatusBadge } from './UI';

export default function AIAgent({
  t,
  lang,
  doctors,
  conversations,
  setConversations,
  notify,
}) {
  const [selectedId, setSelectedId] = useState(conversations[0]?.id || 'conv-1');
  const [statusFilter, setStatusFilter] = useState('all');
  const [txt, setTxt] = useState('');
  const [typing, setTyping] = useState(false);
  const [recording, setRecording] = useState(false);
  const [sec, setSec] = useState(0);

  useEffect(() => {
    if (!recording) return;
    const i = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(i);
  }, [recording]);

  const filtered = conversations.filter(
    (c) => statusFilter === 'all' || c.status === statusFilter
  );
  const active = conversations.find((c) => c.id === selectedId) || conversations[0];
  const getDoc = (id) => doctors.find((d) => d.id === id);

  const nowT = () => new Date().toTimeString().slice(0, 5);

  const send = (text) => {
    if (!text.trim() || !active) return;
    const msg = { id: Date.now(), from: 'me', text, time: nowT() };
    setConversations((prev) =>
      prev.map((c) =>
        c.id === active.id ? { ...c, lastTime: msg.time, messages: [...c.messages, msg] } : c
      )
    );
    setTxt('');
    if (!active.needsHuman) {
      setTyping(true);
      api.reply(text, lang).then((reply) => {
        setTyping(false);
        const botMsg = { id: Date.now() + 1, from: 'bot', text: reply, time: nowT() };
        setConversations((prev) =>
          prev.map((c) =>
            c.id === active.id ? { ...c, lastTime: botMsg.time, messages: [...c.messages, botMsg] } : c
          )
        );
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

  const toggleHuman = () => {
    if (!active) return;
    const nextNeedsHuman = !active.needsHuman;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === active.id
          ? {
              ...c,
              needsHuman: nextNeedsHuman,
              status: nextNeedsHuman ? 'Needs Human Assistance' : 'AI Handling',
            }
          : c
      )
    );
    notify(nextNeedsHuman ? t('takeOver') : t('resumeAi'), 'ok');
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{t('ai')}</h1>
          <p className="page-sub">
            {conversations.length} {t('conversations')}
          </p>
        </div>
        <select
          className="select"
          style={{ width: 'auto' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">{t('status')}: {t('all')}</option>
          <option value="AI Handling">{t('aiHandling')}</option>
          <option value="Appointment Booked">{t('apptBooked')}</option>
          <option value="Waiting for Patient">{t('waitingPatient')}</option>
          <option value="Needs Human Assistance">{t('needsHuman')}</option>
          <option value="Closed">{t('closed')}</option>
        </select>
      </div>

      <div className="chat-split">
        <div className="card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {filtered.map((c) => {
            const lastMsg = c.messages[c.messages.length - 1];
            const doc = getDoc(c.doctorId);
            return (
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
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Avatar name={c.contactName} />
                    <div>
                      <strong style={{ fontSize: '0.88rem', display: 'block' }}>{c.contactName}</strong>
                      <span style={{ fontSize: '0.73rem', color: 'var(--mut)' }}><bdi>{c.phone}</bdi></span>
                    </div>
                  </div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--mut)' }}>{c.lastTime}</span>
                </div>
                <div
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--mut)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    width: '100%',
                  }}
                >
                  {lastMsg?.text}
                </div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  <StatusBadge status={c.status} t={t} />
                  {doc && <span className="badge b-mut">{doc.name}</span>}
                  {c.aiBooked && <span className="badge b-blue">AI</span>}
                </div>
              </button>
            );
          })}
        </div>

        {active && (
          <div className="chat-panel">
            <div className="chat-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Avatar name={active.contactName} />
                <div>
                  <strong>{active.contactName}</strong>
                  <div style={{ fontSize: '0.76rem', color: 'var(--mut)' }}>
                    <bdi>{active.phone}</bdi> · {getDoc(active.doctorId)?.name || '-'}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <StatusBadge status={active.status} t={t} />
                <button className="btn btn-sm btn-soft" onClick={toggleHuman}>
                  {active.needsHuman ? <BotIcon size={14} /> : <UsersIcon size={14} />}
                  {active.needsHuman ? t('resumeAi') : t('takeOver')}
                </button>
              </div>
            </div>

            {active.needsHuman && (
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
              {active.messages.map((m) => (
                <div key={m.id} className={`bubble ${m.from}`}>
                  {m.text}
                  <small>{m.time}</small>
                </div>
              ))}
              {typing && <div className="bubble bot" style={{ color: 'var(--mut)' }}>{t('typing')}</div>}
            </div>

            <div style={{ padding: '8px 14px', display: 'flex', gap: 6, flexWrap: 'wrap', borderTop: '1px solid var(--bd)' }}>
              {['sug1', 'sug2', 'sug3'].map((k) => (
                <button key={k} className="btn btn-sm" onClick={() => send(t(k))}>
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
              <button className={`btn btn-icon ${recording ? 'btn-danger' : ''}`} onClick={toggleMic}>
                <MicIcon size={16} />
              </button>
              {!recording && (
                <button className="btn btn-pri" onClick={() => send(txt)}>
                  <SendIcon size={15} />
                  {t('send')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
