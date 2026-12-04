import React, { useEffect, useState } from 'react';
import { DAYS } from '../data';
import { api } from '../services';
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  EyeIcon,
  PhoneIcon,
  SearchIcon,
  StethoscopeIcon,
} from './Icons';
import { ConfirmDialog, DoctorAvatar, EmptyState, StarRating, StatusBadge } from './UI';

const DAY_AR = {
  Sat: 'السبت',
  Sun: 'الأحد',
  Mon: 'الاثنين',
  Tue: 'الثلاثاء',
  Wed: 'الأربعاء',
  Thu: 'الخميس',
  Fri: 'الجمعة',
};

export default function DoctorDirectory({
  user,
  doctors,
  patients,
  appts,
  setAppts,
  reviews,
  setReviews,
  t,
  lang,
  notify,
  logActivity,
  initialDoctorId = null,
  onClearInitialDoctor,
}) {
  const ar = lang === 'ar';
  const [search, setSearch] = useState('');
  const [specFilter, setSpecFilter] = useState('all');
  const [availFilter, setAvailFilter] = useState('all');
  const [selectedDoctorId, setSelectedDoctorId] = useState(initialDoctorId);

  // Appointment booking state
  const [bookDate, setBookDate] = useState(DAYS[0]);
  const [bookTime, setBookTime] = useState('');
  const [bookType, setBookType] = useState('New Consultation');
  const [bookNotes, setBookNotes] = useState('');
  const [bookError, setBookError] = useState('');
  const [booking, setBooking] = useState(false);

  // Review state
  const [selectedApptId, setSelectedApptId] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Edit / delete review state
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');
  const [editError, setEditError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (initialDoctorId != null) {
      setSelectedDoctorId(initialDoctorId);
      onClearInitialDoctor && onClearInitialDoctor();
    }
  }, [initialDoctorId]);

  const selectedDoctor =
    selectedDoctorId != null ? doctors.find((d) => d.id === selectedDoctorId) || null : null;

  useEffect(() => {
    setBookTime('');
    setBookError('');
    setReviewError('');
    setEditingReviewId(null);
    setEditError('');
  }, [selectedDoctorId]);

  const approvedDoctors = doctors.filter((d) => !d.approvalStatus || d.approvalStatus === 'approved');
  const specialties = [...new Set(approvedDoctors.map((d) => d.spec))];

  const filteredDoctors = approvedDoctors.filter((d) => {
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      (d.name || '').toLowerCase().includes(q) ||
      (d.nameAr || '').toLowerCase().includes(q) ||
      (d.spec || '').toLowerCase().includes(q) ||
      (d.specAr || '').toLowerCase().includes(q) ||
      (d.clinicName || '').toLowerCase().includes(q) ||
      (d.clinicNameAr || '').toLowerCase().includes(q);
    const matchSpec = specFilter === 'all' || d.spec === specFilter;
    const matchAvail =
      availFilter === 'all' || (availFilter === 'available' ? d.available : !d.available);
    return matchQuery && matchSpec && matchAvail;
  });

  const getPatientName = (patientId) => {
    const p = patients.find((x) => x.id === patientId);
    if (!p) return t('patient');
    return ar && p.nameAr ? p.nameAr : p.name;
  };

  if (selectedDoctor) {
    const docName = ar && selectedDoctor.nameAr ? selectedDoctor.nameAr : selectedDoctor.name;
    const docSpec = ar && selectedDoctor.specAr ? selectedDoctor.specAr : selectedDoctor.spec;
    const docBio = ar
      ? selectedDoctor.bioAr || selectedDoctor.bio
      : selectedDoctor.bio || selectedDoctor.bioAr;
    const clinicName = ar
      ? selectedDoctor.clinicNameAr || selectedDoctor.clinicName
      : selectedDoctor.clinicName || selectedDoctor.clinicNameAr;
    const clinicAddress = ar
      ? selectedDoctor.clinicAddressAr || selectedDoctor.clinicAddress
      : selectedDoctor.clinicAddress || selectedDoctor.clinicAddressAr;
    const degrees =
      ar && selectedDoctor.degreesAr?.length
        ? selectedDoctor.degreesAr
        : selectedDoctor.degrees || [];
    const certificates =
      ar && selectedDoctor.certificatesAr?.length
        ? selectedDoctor.certificatesAr
        : selectedDoctor.certificates || [];
    const clinicPhotos = selectedDoctor.clinicPhotos || [];

    const freeSlots = api.getAvailableSlots(selectedDoctor, bookDate, appts);
    const verifiedReviews = api.getVerifiedDoctorReviews(
      selectedDoctor.id,
      reviews,
      appts,
      patients
    );
    const ratingStats = api.getDoctorRatingStats(
      selectedDoctor.id,
      reviews,
      appts,
      patients
    );

    const reviewedApptIds = new Set((reviews || []).map((r) => r.appointmentId));
    const eligibleCompletedAppts = appts.filter(
      (a) =>
        a.patientId === user.patientId &&
        a.doctorId === selectedDoctor.id &&
        a.status === 'Completed' &&
        !reviewedApptIds.has(a.id)
    );
    const activeApptId =
      eligibleCompletedAppts.find((a) => a.id === Number(selectedApptId))?.id ||
      eligibleCompletedAppts[0]?.id ||
      '';

    const handleBook = async (e) => {
      e.preventDefault();
      setBookError('');
      setBooking(true);
      const res = await api.bookAppointment(appts, doctors, user, {
        patientId: user.patientId,
        doctorId: selectedDoctor.id,
        date: bookDate,
        time: bookTime,
        type: bookType,
        notes: bookNotes,
      });
      setBooking(false);
      if (!res.ok) {
        setBookError(t(res.error));
        return;
      }
      setAppts((prev) => [...prev, res.appointment]);
      logActivity &&
        logActivity(`${res.appointment.code} booked with ${selectedDoctor.name} (${bookDate} ${bookTime})`, {
          patientId: user.patientId,
          type: 'reschedule',
        });
      notify(t('bookingConfirmed'), 'ok');
      setBookTime('');
      setBookNotes('');
    };

    const handleReviewSubmit = async (e) => {
      e.preventDefault();
      setReviewError('');
      setSubmittingReview(true);
      const res = await api.submitReview(reviews, appts, user, {
        appointmentId: Number(activeApptId),
        doctorId: selectedDoctor.id,
        rating: reviewRating,
        comment: reviewComment,
      });
      setSubmittingReview(false);
      if (!res.ok) {
        setReviewError(t(res.error));
        return;
      }
      setReviews((prev) => [res.review, ...prev]);
      setReviewComment('');
      setReviewRating(5);
      notify(t('reviewSubmitted'), 'ok');
    };

    const startEdit = (rev) => {
      setEditingReviewId(rev.id);
      setEditRating(rev.rating);
      setEditComment(rev.comment);
      setEditError('');
    };

    const handleUpdateReview = async (e) => {
      e.preventDefault();
      setEditError('');
      const res = await api.updateReview(reviews, user, editingReviewId, {
        rating: editRating,
        comment: editComment,
      });
      if (!res.ok) {
        setEditError(t(res.error));
        return;
      }
      setReviews((prev) => prev.map((r) => (r.id === editingReviewId ? res.review : r)));
      setEditingReviewId(null);
      notify(t('reviewUpdated'), 'ok');
    };

    const confirmDelete = async () => {
      if (!deleteTarget) return;
      const res = await api.deleteReview(reviews, user, deleteTarget.id);
      if (!res.ok) {
        notify(t(res.error), 'err');
        setDeleteTarget(null);
        return;
      }
      setReviews((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      notify(t('reviewDeleted'), 'ok');
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setSelectedDoctorId(null)}
          >
            ← {t('backToDoctors')}
          </button>
        </div>

        {/* Doctor Profile Header */}
        <div
          className="card"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <DoctorAvatar doctor={selectedDoctor} size={76} />
            <div>
              <h2 style={{ margin: '0 0 4px', fontSize: '1.3rem' }}>{docName}</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                <span className="badge b-blue">{docSpec}</span>
                <StatusBadge status={selectedDoctor.available ? 'Available' : 'Unavailable'} t={t} />
                {selectedDoctor.experienceYears > 0 && (
                  <span className="badge b-mut">
                    {selectedDoctor.experienceYears} {t('yearsShort')}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', fontSize: '0.84rem', color: 'var(--mut)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <StarRating value={ratingStats.average} size={15} />
                  <strong>{ratingStats.count ? ratingStats.average : '-'}</strong>
                  <span>({ratingStats.count} {t('reviewsCount')})</span>
                </span>
                {selectedDoctor.phone && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <PhoneIcon size={13} />
                    <bdi>{selectedDoctor.phone}</bdi>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid-2-wide">
          {/* Left: Bio, Clinic, Qualifications, Certificates, Reviews */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div className="card-title">{t('biography')}</div>
              <p style={{ margin: '0 0 12px', fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--tx)' }}>
                {docBio || t('none')}
              </p>
              <div className="appt-meta-box">
                <div>
                  <strong>{t('workingHours')}:</strong> <bdi>{selectedDoctor.workingHours}</bdi> ({selectedDoctor.consultationDuration} {t('minutes')})
                </div>
                <div>
                  <strong>{t('workingDays')}:</strong>{' '}
                  {(selectedDoctor.workingDays || []).map((d) => (ar ? DAY_AR[d] || d : d)).join(', ')}
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-title">{t('clinicDetails')}</div>
              <div className="appt-meta-box" style={{ marginBottom: clinicPhotos.length ? 12 : 0 }}>
                <div>
                  <strong>{t('clinicName')}:</strong> {clinicName || '-'}
                </div>
                <div>
                  <strong>{t('clinicAddress')}:</strong> {clinicAddress || '-'}
                </div>
              </div>
              {clinicPhotos.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--mut)', marginBottom: 8 }}>
                    {t('clinicPhotos')}
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
                      gap: 10,
                    }}
                  >
                    {clinicPhotos.map((src, i) => (
                      <img
                        key={i}
                        src={src}
                        alt={`${clinicName || docName} ${i + 1}`}
                        style={{
                          width: '100%',
                          height: 112,
                          objectFit: 'cover',
                          borderRadius: 12,
                          border: '1px solid var(--bd)',
                          background: 'var(--soft)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-title">{t('degreesQualifications')}</div>
                {degrees.length ? (
                  <ul style={{ margin: 0, paddingInlineStart: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem' }}>
                    {degrees.map((deg, idx) => (
                      <li key={idx}>{deg}</li>
                    ))}
                  </ul>
                ) : (
                  <div style={{ fontSize: '0.85rem', color: 'var(--mut)' }}>{t('none')}</div>
                )}
              </div>

              <div className="card">
                <div className="card-title">{t('certificatesAchievements')}</div>
                {certificates.length ? (
                  <ul style={{ margin: 0, paddingInlineStart: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem' }}>
                    {certificates.map((cert, idx) => (
                      <li key={idx}>{cert}</li>
                    ))}
                  </ul>
                ) : (
                  <div style={{ fontSize: '0.85rem', color: 'var(--mut)' }}>{t('none')}</div>
                )}
              </div>
            </div>

            {/* Ratings & Reviews */}
            <div className="card">
              <div className="card-title">
                <span>{t('reviewsAndRatings')}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
                  <StarRating value={ratingStats.average} size={15} />
                  <strong>{ratingStats.count ? ratingStats.average : '-'}</strong>
                  <span style={{ color: 'var(--mut)' }}>({ratingStats.count})</span>
                </span>
              </div>

              {/* Submit new review (only for eligible completed appointments) */}
              {eligibleCompletedAppts.length > 0 ? (
                <form
                  onSubmit={handleReviewSubmit}
                  className="appt-meta-box"
                  style={{ marginBottom: 16, gap: 10 }}
                >
                  <strong style={{ fontSize: '0.9rem' }}>{t('rateDoctor')}</strong>

                  {eligibleCompletedAppts.length > 1 ? (
                    <label className="field">
                      <span>{t('selectCompletedAppt')}</span>
                      <select
                        className="select"
                        value={activeApptId}
                        onChange={(e) => setSelectedApptId(e.target.value)}
                      >
                        {eligibleCompletedAppts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.code} · {a.date} {a.time}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <div style={{ fontSize: '0.8rem', color: 'var(--mut)' }}>
                      {t('selectCompletedAppt')}: <strong>{eligibleCompletedAppts[0].code}</strong> ({eligibleCompletedAppts[0].date})
                    </div>
                  )}

                  <div className="field">
                    <span>{t('yourRating')}</span>
                    <StarRating
                      value={reviewRating}
                      onChange={setReviewRating}
                      readOnly={false}
                      size={22}
                    />
                  </div>

                  <label className="field">
                    <span>{t('reviewComment')}</span>
                    <textarea
                      className="textarea"
                      rows={3}
                      value={reviewComment}
                      placeholder={t('reviewPlaceholder')}
                      onChange={(e) => setReviewComment(e.target.value)}
                    />
                  </label>

                  {reviewError && (
                    <div className="badge b-err" style={{ padding: '7px 10px', borderRadius: 8, whiteSpace: 'normal' }}>
                      {reviewError}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn btn-pri btn-sm" disabled={submittingReview}>
                      {submittingReview ? '...' : t('submitReview')}
                    </button>
                  </div>
                </form>
              ) : (
                <div
                  className="appt-meta-box"
                  style={{ marginBottom: 14, color: 'var(--mut)', fontSize: '0.82rem' }}
                >
                  {t('reviewRequiresCompleted')}
                </div>
              )}

              {/* Verified Reviews List */}
              {verifiedReviews.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {verifiedReviews.map((rev) => {
                    const isMine = rev.patientId === user.patientId;
                    const isEditing = editingReviewId === rev.id;
                    return (
                      <div key={rev.id} className="appt-meta-box" style={{ gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong>{getPatientName(rev.patientId)}</strong>
                            <StarRating value={rev.rating} size={14} />
                            <span className="badge b-ok">{t('verifiedVisit')}</span>
                          </div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--mut)' }}>
                            <bdi>{rev.updatedAt || rev.date}</bdi>
                            {rev.updatedAt ? ` · ${t('editedLabel')}` : ''}
                          </span>
                        </div>

                        {isEditing ? (
                          <form onSubmit={handleUpdateReview} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <StarRating
                              value={editRating}
                              onChange={setEditRating}
                              readOnly={false}
                              size={20}
                            />
                            <textarea
                              className="textarea"
                              rows={2}
                              value={editComment}
                              onChange={(e) => setEditComment(e.target.value)}
                            />
                            {editError && (
                              <div className="badge b-err" style={{ whiteSpace: 'normal' }}>{editError}</div>
                            )}
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                              <button type="button" className="btn btn-sm" onClick={() => setEditingReviewId(null)}>
                                {t('cancel')}
                              </button>
                              <button type="submit" className="btn btn-sm btn-pri">
                                {t('updateReview')}
                              </button>
                            </div>
                          </form>
                        ) : (
                          <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.5 }}>{rev.comment}</p>
                        )}

                        {rev.doctorReply && (
                          <div
                            style={{
                              padding: '8px 10px',
                              borderRadius: 8,
                              background: 'var(--pri-light)',
                              fontSize: '0.83rem',
                            }}
                          >
                            <strong style={{ color: 'var(--pri-dark)' }}>{t('doctorReply')}:</strong>{' '}
                            {rev.doctorReply}
                            {rev.doctorReplyAt && (
                              <span style={{ fontSize: '0.72rem', color: 'var(--mut)', marginInlineStart: 8 }}>
                                <bdi>{rev.doctorReplyAt}</bdi>
                              </span>
                            )}
                          </div>
                        )}

                        {isMine && !isEditing && (
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button type="button" className="btn btn-sm" onClick={() => startEdit(rev)}>
                              {t('edit')}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger-soft"
                              onClick={() => setDeleteTarget(rev)}
                            >
                              {t('delete')}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState icon={<StethoscopeIcon size={24} />} title={t('noReviewsYet')} />
              )}
            </div>
          </div>

          {/* Right: Available Slots & Book Appointment */}
          <div>
            <div className="card">
              <div className="card-title">
                <span>{t('bookWithDoctor')}</span>
                <CalendarIcon size={18} />
              </div>

              {!selectedDoctor.available ? (
                <div className="badge b-err" style={{ whiteSpace: 'normal', padding: '10px 12px', width: '100%' }}>
                  {t('doctorUnavailable')}
                </div>
              ) : (
                <form onSubmit={handleBook} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <label className="field">
                    <span>{t('selectDateForSlots')}</span>
                    <input
                      type="date"
                      className="input"
                      min={DAYS[0]}
                      value={bookDate}
                      onChange={(e) => {
                        setBookDate(e.target.value);
                        setBookTime('');
                        setBookError('');
                      }}
                      required
                    />
                  </label>

                  <div className="field">
                    <span>{t('availableSlots')}</span>
                    {freeSlots.length ? (
                      <div className="chip-grid">
                        {freeSlots.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            className={`slot-chip ${bookTime === slot ? 'on' : ''}`}
                            onClick={() => {
                              setBookTime(slot);
                              setBookError('');
                            }}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="badge b-mut" style={{ whiteSpace: 'normal', padding: '8px 10px' }}>
                        {t('noSlotsDate')}
                      </div>
                    )}
                  </div>

                  <label className="field">
                    <span>{t('appointmentType')}</span>
                    <select
                      className="select"
                      value={bookType}
                      onChange={(e) => setBookType(e.target.value)}
                    >
                      <option value="New Consultation">{t('New Consultation')}</option>
                      <option value="Follow-up">{t('Follow-up')}</option>
                    </select>
                  </label>

                  <label className="field">
                    <span>{t('notes')}</span>
                    <input
                      className="input"
                      value={bookNotes}
                      onChange={(e) => setBookNotes(e.target.value)}
                    />
                  </label>

                  {bookError && (
                    <div className="badge b-err" style={{ whiteSpace: 'normal', padding: '8px 10px' }}>
                      {bookError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-pri"
                    disabled={booking || !bookTime}
                  >
                    <CheckCircleIcon size={15} />
                    {booking ? '...' : t('bookWithDoctor')}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
          title={t('delete')}
          message={t('confirmDeleteReview')}
          confirmLabel={t('delete')}
          cancelLabel={t('cancel')}
        />
      </div>
    );
  }

  // Doctors Directory Grid
  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{t('doctorsDirectory')}</h1>
          <p className="page-sub">{t('doctorsDirectorySub')}</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <SearchIcon
              size={15}
              style={{
                position: 'absolute',
                insetInlineStart: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--mut)',
              }}
            />
            <input
              className="input"
              style={{ paddingInlineStart: 34 }}
              placeholder={t('searchDoctorsPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: 'auto', minWidth: 160 }}
            value={specFilter}
            onChange={(e) => setSpecFilter(e.target.value)}
          >
            <option value="all">{t('allSpecialties')}</option>
            {specialties.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: 'auto', minWidth: 145 }}
            value={availFilter}
            onChange={(e) => setAvailFilter(e.target.value)}
          >
            <option value="all">{t('status')}: {t('all')}</option>
            <option value="available">{t('available')}</option>
            <option value="unavailable">{t('unavailable')}</option>
          </select>
        </div>
      </div>

      {filteredDoctors.length ? (
        <div className="grid-3">
          {filteredDoctors.map((d) => {
            const stats = api.getDoctorRatingStats(d.id, reviews, appts, patients);
            const dName = ar && d.nameAr ? d.nameAr : d.name;
            const dSpec = ar && d.specAr ? d.specAr : d.spec;
            const cName = ar ? d.clinicNameAr || d.clinicName : d.clinicName || d.clinicNameAr;
            return (
              <div className="card" key={d.id} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <DoctorAvatar doctor={d} large />
                    <div>
                      <strong style={{ fontSize: '1rem', display: 'block' }}>{dName}</strong>
                      <span className="badge b-blue" style={{ marginTop: 4 }}>{dSpec}</span>
                    </div>
                  </div>
                  <StatusBadge status={d.available ? 'Available' : 'Unavailable'} t={t} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem' }}>
                  <StarRating value={stats.average} size={15} />
                  <strong>{stats.count ? stats.average : '-'}</strong>
                  <span style={{ color: 'var(--mut)' }}>
                    {stats.count ? `(${stats.count} ${t('reviewsCount')})` : t('noReviewsYet')}
                  </span>
                </div>

                <div className="appt-meta-box">
                  {cName && <div style={{ fontWeight: 600 }}>{cName}</div>}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--mut)' }}>
                    <ClockIcon size={14} /> <bdi>{d.workingHours}</bdi>
                    {d.experienceYears > 0 && ` · ${d.experienceYears} ${t('yearsShort')}`}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                  <button
                    type="button"
                    className="btn btn-pri btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => setSelectedDoctorId(d.id)}
                  >
                    <EyeIcon size={14} />
                    {t('viewDetails')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <EmptyState icon={<StethoscopeIcon size={28} />} title={t('none')} />
        </div>
      )}
    </div>
  );
}
