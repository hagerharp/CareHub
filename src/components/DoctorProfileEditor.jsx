import React, { useEffect, useState } from 'react';
import { SLOTS } from '../data';
import { api } from '../services';
import { MessageSquareIcon, PlusIcon, SendIcon, StethoscopeIcon, XIcon } from './Icons';
import { DoctorAvatar, EmptyState, StarRating, StatusBadge } from './UI';

const ALL_DAYS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const DAY_AR = {
  Sat: 'السبت',
  Sun: 'الأحد',
  Mon: 'الاثنين',
  Tue: 'الثلاثاء',
  Wed: 'الأربعاء',
  Thu: 'الخميس',
  Fri: 'الجمعة',
};

export default function DoctorProfileEditor({
  user,
  doctor,
  doctors,
  setDoctors,
  patients,
  appts,
  reviews,
  setReviews,
  t,
  lang,
  notify,
}) {
  const ar = lang === 'ar';
  const isOwner = user?.role === 'doctor' && user?.doctorId === doctor?.id;

  const buildForm = (doc) => ({
    name: doc?.name || '',
    nameAr: doc?.nameAr || '',
    spec: doc?.spec || '',
    specAr: doc?.specAr || '',
    phone: doc?.phone || '',
    photo: doc?.photo || '',
    experienceYears: doc?.experienceYears ?? 0,
    bio: doc?.bio || '',
    bioAr: doc?.bioAr || '',
    clinicName: doc?.clinicName || '',
    clinicNameAr: doc?.clinicNameAr || '',
    clinicAddress: doc?.clinicAddress || '',
    clinicAddressAr: doc?.clinicAddressAr || '',
    clinicPhotos: [...(doc?.clinicPhotos || [])],
    degrees: [...(doc?.degrees || [])],
    degreesAr: [...(doc?.degreesAr || [])],
    certificates: [...(doc?.certificates || [])],
    certificatesAr: [...(doc?.certificatesAr || [])],
    workingDays: [...(doc?.workingDays || [])],
    workingHours: doc?.workingHours || '',
    consultationDuration: doc?.consultationDuration || 30,
    available: doc?.available !== false,
    slots: [...(doc?.slots || [])],
  });

  const [form, setForm] = useState(() => buildForm(doctor));
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [clinicPhotoUrl, setClinicPhotoUrl] = useState('');
  const [newDegree, setNewDegree] = useState('');
  const [newCert, setNewCert] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyErrors, setReplyErrors] = useState({});

  useEffect(() => {
    setForm(buildForm(doctor));
  }, [doctor?.id]);

  if (!isOwner) {
    return (
      <div className="card">
        <div className="badge b-err">{t('unauthorizedAction')}</div>
      </div>
    );
  }

  const handleImageFile = (file, onLoaded) => {
    if (!file) return;
    if (file.size > 350 * 1024) {
      notify(t('imageTooLarge'), 'err');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onLoaded(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const toggleDay = (d) => {
    setForm((prev) => ({
      ...prev,
      workingDays: prev.workingDays.includes(d)
        ? prev.workingDays.filter((x) => x !== d)
        : [...prev.workingDays, d],
    }));
  };

  const toggleSlot = (s) => {
    setForm((prev) => ({
      ...prev,
      slots: prev.slots.includes(s)
        ? prev.slots.filter((x) => x !== s)
        : [...prev.slots, s].sort(),
    }));
  };

  const degreeKey = ar ? 'degreesAr' : 'degrees';
  const certKey = ar ? 'certificatesAr' : 'certificates';
  const activeDegrees =
    ar && form.degreesAr?.length ? form.degreesAr : form.degrees || [];
  const activeCerts =
    ar && form.certificatesAr?.length ? form.certificatesAr : form.certificates || [];

  const addListItem = (key, value, clearFn) => {
    const clean = value.trim();
    if (!clean) return;
    setForm((prev) => {
      const base =
        key === 'degreesAr' && !prev.degreesAr?.length
          ? prev.degrees || []
          : key === 'certificatesAr' && !prev.certificatesAr?.length
            ? prev.certificates || []
            : prev[key] || [];
      return { ...prev, [key]: [...base, clean] };
    });
    clearFn('');
  };

  const removeListItem = (key, idx) => {
    setForm((prev) => {
      const base =
        key === 'degreesAr' && !prev.degreesAr?.length
          ? prev.degrees || []
          : key === 'certificatesAr' && !prev.certificatesAr?.length
            ? prev.certificates || []
            : prev[key] || [];
      return { ...prev, [key]: base.filter((_, i) => i !== idx) };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    const res = await api.updateDoctorProfile(doctors, user, doctor.id, form);
    setSaving(false);
    if (!res.ok) {
      setError(t(res.error));
      return;
    }
    setDoctors((prev) => prev.map((d) => (d.id === doctor.id ? res.doctor : d)));
    notify(t('editProfileSuccess'), 'ok');
  };

  const verifiedReviews = api.getVerifiedDoctorReviews(doctor.id, reviews, appts, patients);
  const ratingStats = api.getDoctorRatingStats(doctor.id, reviews, appts, patients);
  const getPatientName = (patientId) => {
    const p = patients.find((x) => x.id === patientId);
    if (!p) return t('patient');
    return ar && p.nameAr ? p.nameAr : p.name;
  };

  const handleReplySubmit = async (reviewId) => {
    const draft = replyDrafts[reviewId] ?? '';
    setReplyErrors((prev) => ({ ...prev, [reviewId]: '' }));
    const res = await api.replyToReview(reviews, user, reviewId, draft);
    if (!res.ok) {
      setReplyErrors((prev) => ({ ...prev, [reviewId]: t(res.error) }));
      return;
    }
    setReviews((prev) => prev.map((r) => (r.id === reviewId ? res.review : r)));
    notify(t('replySaved'), 'ok');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="card-title">
          <span>{t('manageProfile')}</span>
          <StatusBadge status={form.available ? 'Available' : 'Unavailable'} t={t} />
        </div>

        <form onSubmit={handleSave} className="form-grid">
          {/* Profile Photo */}
          <div className="field field-full">
            <span>{t('profilePhoto')}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <DoctorAvatar doctor={{ ...doctor, photo: form.photo, name: form.name }} size={68} />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', flex: 1 }}>
                <label className="btn btn-sm btn-soft" style={{ cursor: 'pointer' }}>
                  {t('uploadPhoto')}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleImageFile(e.target.files?.[0], (url) => setForm({ ...form, photo: url }))}
                  />
                </label>
                <input
                  className="input"
                  style={{ flex: '1 1 200px' }}
                  placeholder={t('photoUrlPlaceholder')}
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    if (photoUrlInput.trim()) {
                      setForm({ ...form, photo: photoUrlInput.trim() });
                      setPhotoUrlInput('');
                    }
                  }}
                >
                  {t('addItem')}
                </button>
                {form.photo && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger-soft"
                    onClick={() => setForm({ ...form, photo: '' })}
                  >
                    {t('removePhoto')}
                  </button>
                )}
              </div>
            </div>
          </div>

          <label className="field">
            <span>{t('fullName')} (EN)</span>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label className="field">
            <span>{t('fullName')} (AR)</span>
            <input
              className="input"
              value={form.nameAr}
              onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
            />
          </label>

          <label className="field">
            <span>{t('specialty')} (EN)</span>
            <input
              className="input"
              value={form.spec}
              onChange={(e) => setForm({ ...form, spec: e.target.value })}
              required
            />
          </label>
          <label className="field">
            <span>{t('specialty')} (AR)</span>
            <input
              className="input"
              value={form.specAr}
              onChange={(e) => setForm({ ...form, specAr: e.target.value })}
            />
          </label>

          <label className="field">
            <span>{t('phone')}</span>
            <input
              className="input"
              dir="ltr"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>
          <label className="field">
            <span>{t('yearsExp')}</span>
            <input
              className="input"
              type="number"
              min={0}
              max={60}
              value={form.experienceYears}
              onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })}
            />
          </label>

          <label className="field field-full">
            <span>{t('biography')}</span>
            <textarea
              className="textarea"
              rows={3}
              value={ar ? form.bioAr : form.bio}
              onChange={(e) =>
                setForm({ ...form, [ar ? 'bioAr' : 'bio']: e.target.value })
              }
            />
          </label>

          <label className="field">
            <span>{t('clinicName')}</span>
            <input
              className="input"
              value={ar ? form.clinicNameAr : form.clinicName}
              onChange={(e) =>
                setForm({ ...form, [ar ? 'clinicNameAr' : 'clinicName']: e.target.value })
              }
            />
          </label>
          <label className="field">
            <span>{t('clinicAddress')}</span>
            <input
              className="input"
              value={ar ? form.clinicAddressAr : form.clinicAddress}
              onChange={(e) =>
                setForm({ ...form, [ar ? 'clinicAddressAr' : 'clinicAddress']: e.target.value })
              }
            />
          </label>

          {/* Clinic Photos */}
          <div className="field field-full">
            <span>{t('clinicPhotos')}</span>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
              {form.clinicPhotos.map((src, idx) => (
                <div key={idx} style={{ position: 'relative', width: 140, height: 86 }}>
                  <img
                    src={src}
                    alt={`${t('clinicPhotos')} ${idx + 1}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: 10,
                      border: '1px solid var(--bd)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => removeListItem('clinicPhotos', idx)}
                    aria-label={t('removePhoto')}
                    style={{
                      position: 'absolute',
                      top: 4,
                      insetInlineEnd: 4,
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      border: 0,
                      background: 'var(--err)',
                      color: '#fff',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <XIcon size={12} />
                  </button>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <label className="btn btn-sm btn-soft" style={{ cursor: 'pointer' }}>
                <PlusIcon size={14} /> {t('addClinicPhoto')}
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) =>
                    handleImageFile(e.target.files?.[0], (url) =>
                      setForm((prev) => ({ ...prev, clinicPhotos: [...prev.clinicPhotos, url] }))
                    )
                  }
                />
              </label>
              <input
                className="input"
                style={{ flex: '1 1 200px' }}
                placeholder={t('photoUrlPlaceholder')}
                value={clinicPhotoUrl}
                onChange={(e) => setClinicPhotoUrl(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => addListItem('clinicPhotos', clinicPhotoUrl, setClinicPhotoUrl)}
              >
                {t('addItem')}
              </button>
            </div>
          </div>

          {/* Degrees & Qualifications */}
          <div className="field">
            <span>{t('degreesQualifications')}</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {activeDegrees.map((deg, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '6px 10px',
                    borderRadius: 8,
                    background: 'var(--soft)',
                    border: '1px solid var(--bd)',
                    color: 'var(--tx)',
                  }}
                >
                  <span style={{ fontSize: '0.82rem' }}>{deg}</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger-soft"
                    style={{ padding: '2px 7px' }}
                    onClick={() => removeListItem(degreeKey, idx)}
                  >
                    ×
                  </button>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="input"
                  placeholder={t('newItemPlaceholder')}
                  value={newDegree}
                  onChange={(e) => setNewDegree(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => addListItem(degreeKey, newDegree, setNewDegree)}
                >
                  {t('addItem')}
                </button>
              </div>
            </div>
          </div>

          {/* Certificates & Achievements */}
          <div className="field">
            <span>{t('certificatesAchievements')}</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {activeCerts.map((cert, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '6px 10px',
                    borderRadius: 8,
                    background: 'var(--soft)',
                    border: '1px solid var(--bd)',
                    color: 'var(--tx)',
                  }}
                >
                  <span style={{ fontSize: '0.82rem' }}>{cert}</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger-soft"
                    style={{ padding: '2px 7px' }}
                    onClick={() => removeListItem(certKey, idx)}
                  >
                    ×
                  </button>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="input"
                  placeholder={t('newItemPlaceholder')}
                  value={newCert}
                  onChange={(e) => setNewCert(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => addListItem(certKey, newCert, setNewCert)}
                >
                  {t('addItem')}
                </button>
              </div>
            </div>
          </div>

          {/* Schedule & Slots */}
          <label className="field">
            <span>{t('workingHours')}</span>
            <input
              className="input"
              dir="ltr"
              value={form.workingHours}
              onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
            />
          </label>
          <label className="field">
            <span>{t('consultDuration')} ({t('minutes')})</span>
            <input
              className="input"
              type="number"
              min={10}
              max={120}
              value={form.consultationDuration}
              onChange={(e) => setForm({ ...form, consultationDuration: Number(e.target.value) })}
            />
          </label>

          <div className="field field-full">
            <span>{t('workingDays')}</span>
            <div className="chip-grid">
              {ALL_DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`slot-chip ${form.workingDays.includes(d) ? 'on' : ''}`}
                  onClick={() => toggleDay(d)}
                >
                  {ar ? DAY_AR[d] : d}
                </button>
              ))}
            </div>
          </div>

          <div className="field field-full">
            <span>{t('availableSlots')}</span>
            <div className="chip-grid">
              {SLOTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`slot-chip ${form.slots.includes(s) ? 'on' : ''}`}
                  onClick={() => toggleSlot(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="badge b-err field-full" style={{ padding: '8px 12px', borderRadius: 10 }}>
              {error}
            </div>
          )}

          <div className="field-full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="submit" className="btn btn-pri" disabled={saving}>
              {saving ? '...' : t('save')}
            </button>
          </div>
        </form>
      </div>

      {/* Doctor Review Replies */}
      <div className="card">
        <div className="card-title">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <MessageSquareIcon size={18} />
            {t('reviewsAndRatings')}
          </span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <StarRating value={ratingStats.average} />
            <span style={{ fontSize: '0.85rem', color: 'var(--mut)' }}>
              {ratingStats.count ? `${ratingStats.average} (${ratingStats.count})` : t('noReviewsYet')}
            </span>
          </div>
        </div>

        {verifiedReviews.length ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {verifiedReviews.map((rev) => {
              const draft = replyDrafts[rev.id] ?? rev.doctorReply ?? '';
              return (
                <div key={rev.id} className="appt-meta-box" style={{ gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong>{getPatientName(rev.patientId)}</strong>
                      <StarRating value={rev.rating} size={14} />
                      <span className="badge b-ok">{t('verifiedVisit')}</span>
                    </div>
                    <span style={{ fontSize: '0.76rem', color: 'var(--mut)' }}>
                      <bdi>{rev.updatedAt || rev.date}</bdi>
                    </span>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.5 }}>{rev.comment}</p>

                  {rev.doctorReply && (
                    <div
                      style={{
                        padding: '8px 10px',
                        borderRadius: 8,
                        background: 'var(--pri-light)',
                        fontSize: '0.83rem',
                      }}
                    >
                      <strong style={{ color: 'var(--pri-dark)' }}>{t('doctorReply')}:</strong> {rev.doctorReply}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    <input
                      className="input"
                      style={{ flex: '1 1 220px' }}
                      placeholder={t('replyPlaceholder')}
                      value={draft}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-sm btn-pri"
                      onClick={() => handleReplySubmit(rev.id)}
                    >
                      <SendIcon size={13} />
                      {rev.doctorReply ? t('editReply') : t('sendReply')}
                    </button>
                  </div>
                  {replyErrors[rev.id] && (
                    <span style={{ color: 'var(--err)', fontSize: '0.78rem', fontWeight: 500 }}>
                      {replyErrors[rev.id]}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState icon={<StethoscopeIcon size={26} />} title={t('noReviewsYet')} />
        )}
      </div>
    </div>
  );
}
