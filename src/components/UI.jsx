import React, { useEffect, useState } from 'react';
import { XIcon, AlertCircleIcon, StarIcon } from './Icons';

export function Avatar({ name = '?', initials, large = false }) {
  const txt =
    initials ||
    name
      .replace(/^Dr\.\s*/i, '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');
  return <div className={`avatar ${large ? 'avatar-lg' : ''}`}>{txt}</div>;
}

export function DoctorAvatar({ doctor, large = false, size }) {
  const [imgErr, setImgErr] = useState(false);
  useEffect(() => {
    setImgErr(false);
  }, [doctor?.photo]);
  const dim = size || (large ? 56 : 34);
  const radius = size ? Math.round(size * 0.28) : large ? 16 : 10;

  if (doctor?.photo && !imgErr) {
    return (
      <img
        src={doctor.photo}
        alt={doctor.name || 'Doctor'}
        onError={() => setImgErr(true)}
        style={{
          width: dim,
          height: dim,
          borderRadius: radius,
          objectFit: 'cover',
          flexShrink: 0,
          border: '1px solid var(--bd)',
          background: 'var(--soft)',
        }}
      />
    );
  }
  return <Avatar name={doctor?.name || '?'} initials={doctor?.initials} large={large} />;
}

export function StarRating({ value = 0, onChange, size = 16, readOnly = true }) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
      {stars.map((n) => {
        const filled = n <= Math.round(value);
        if (readOnly || !onChange) {
          return (
            <span
              key={n}
              style={{
                color: filled ? '#F59E0B' : 'var(--bd)',
                display: 'inline-flex',
              }}
            >
              <StarIcon filled={filled} size={size} />
            </span>
          );
        }
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={`${n} stars`}
            style={{
              border: 0,
              background: 'transparent',
              padding: 2,
              color: n <= value ? '#F59E0B' : 'var(--mut)',
              display: 'inline-flex',
            }}
          >
            <StarIcon filled={n <= value} size={size} />
          </button>
        );
      })}
    </span>
  );
}

export function StatCard({ title, value, icon, tone = 'blue', sub }) {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-lbl">{title}</div>
        <div className="stat-val">{value}</div>
        {sub && <div style={{ fontSize: '0.76rem', color: 'var(--mut)' }}>{sub}</div>}
      </div>
      <div className={`stat-icon tone-${tone}`}>{icon}</div>
    </div>
  );
}

export function StatusBadge({ status, t }) {
  const map = {
    Confirmed: 'b-ok',
    Completed: 'b-blue',
    Pending: 'b-warn',
    Cancelled: 'b-err',
    Rescheduled: 'b-mut',
    Scheduled: 'b-blue',
    Available: 'b-ok',
    Unavailable: 'b-err',
    'Appointment Booked': 'b-ok',
    'AI Handling': 'b-blue',
    'Waiting for Patient': 'b-warn',
    'Needs Human Assistance': 'b-err',
    Closed: 'b-mut',
  };
  return <span className={`badge ${map[status] || 'b-mut'}`}>{t ? t(status) : status}</span>;
}

export function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn btn-icon btn-sm" onClick={onClose} aria-label="Close">
            <XIcon size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel, cancelLabel }) {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 18 }}>
        <div className="stat-icon tone-err">
          <AlertCircleIcon size={20} />
        </div>
        <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.5, color: 'var(--mut)' }}>{message}</p>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button className="btn" onClick={onClose}>{cancelLabel}</button>
        <button className="btn btn-danger" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}

export function EmptyState({ icon, title, subtitle }) {
  return (
    <div className="empty-state">
      <div style={{ marginBottom: 8, opacity: 0.6 }}>{icon}</div>
      <div style={{ fontWeight: 600, color: 'var(--tx)', marginBottom: 4 }}>{title}</div>
      {subtitle && <div style={{ fontSize: '0.84rem' }}>{subtitle}</div>}
    </div>
  );
}
