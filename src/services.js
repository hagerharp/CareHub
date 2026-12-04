// Service layer. Replace each body with real HTTP calls when connecting to backend.

const delay = (v, ms = 650) => new Promise((r) => setTimeout(() => r(v), ms));

const BLOCKED_EN_TERMS = [
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'idiot', 'moron', 'stupid',
  'loser', 'scam', 'fraud', 'trash', 'garbage', 'jerk', 'dumb', 'whore', 'slut',
];
const BLOCKED_AR_TERMS = [
  'غبي', 'حمار', 'كلب', 'تافه', 'حقير', 'وسخ', 'سافل', 'نصاب', 'زبالة', 'ملعون', 'كس', 'شرموط',
];

const moderateText = (raw, { minLen = 5, maxLen = 500 } = {}) => {
  const clean = (raw || '').trim();
  if (!clean) return { ok: false, error: 'reviewEmpty' };
  if (clean.length < minLen) return { ok: false, error: minLen <= 2 ? 'replyTooShort' : 'reviewTooShort' };
  if (clean.length > maxLen) return { ok: false, error: 'reviewTooLong' };
  if (/(https?:\/\/|www\.)/i.test(clean)) return { ok: false, error: 'inappropriateContent' };
  if (/(.)\1{6,}/.test(clean)) return { ok: false, error: 'inappropriateContent' };
  if (!/[A-Za-z\u0600-\u06FF0-9]{2,}/.test(clean.replace(/\s+/g, ''))) {
    return { ok: false, error: minLen <= 2 ? 'replyTooShort' : 'reviewTooShort' };
  }

  const lower = clean.toLowerCase();
  const enWords = lower.split(/[^a-z]+/).filter(Boolean);
  if (BLOCKED_EN_TERMS.some((term) => enWords.includes(term))) {
    return { ok: false, error: 'inappropriateContent' };
  }
  const normalizedAr = clean.replace(/[\u064B-\u065F\u0670]/g, '');
  if (BLOCKED_AR_TERMS.some((term) => normalizedAr.includes(term))) {
    return { ok: false, error: 'inappropriateContent' };
  }
  return { ok: true, clean };
};

const makeInitials = (name, stripDr = false) =>
  (stripDr ? (name || '').replace(/^Dr\.\s*/i, '') : name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');

const isEmailRegistered = (users, doctors, patients, email) => {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return false;
  return (
    (users || []).some(
      (u) =>
        (u.username || '').toLowerCase() === cleanEmail ||
        (u.email || '').toLowerCase() === cleanEmail
    ) ||
    (doctors || []).some((d) => (d.email || '').toLowerCase() === cleanEmail) ||
    (patients || []).some((p) => (p.email || '').toLowerCase() === cleanEmail)
  );
};

export const api = {
  // POST /auth/login (Demo frontend auth — replace with real JWT/session endpoint)
  login: async (users, identifier, password, accountType = null) => {
    const clean = (identifier || '').trim().toLowerCase();
    const user = (users || []).find(
      (u) =>
        (u.username.toLowerCase() === clean ||
          (u.email || '').toLowerCase() === clean ||
          u.name.toLowerCase() === clean) &&
        u.password === password
    );
    if (!user) return delay({ ok: false, error: 'invalidCredentials' }, 350);
    if (accountType) {
      const roleMatches =
        accountType === 'admin'
          ? user.role === 'admin' || user.role === 'reception'
          : user.role === accountType;
      if (!roleMatches) return delay({ ok: false, error: 'wrongAccountType' }, 350);
    }
    if (user.approvalStatus === 'pending') {
      return delay({ ok: false, error: 'doctorPendingApproval' }, 350);
    }
    if (user.approvalStatus === 'rejected') {
      return delay({ ok: false, error: 'doctorRegistrationRejected' }, 350);
    }
    if (user.active === false) return delay({ ok: false, error: 'accountDisabled' }, 350);
    return delay({ ok: true, user }, 350);
  },

  // POST /auth/register (Admin)
  registerAdmin: async (users, doctors, patients, payload) => {
    const cleanEmail = (payload.email || '').trim().toLowerCase();
    const cleanName = (payload.name || '').trim();
    if (cleanName.length < 2) return delay({ ok: false, error: 'invalidName' }, 250);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return delay({ ok: false, error: 'invalidEmail' }, 250);
    }
    if ((payload.password || '').length < 6) {
      return delay({ ok: false, error: 'passwordShort' }, 250);
    }
    if (isEmailRegistered(users, doctors, patients, cleanEmail)) {
      return delay({ ok: false, error: 'emailTaken' }, 300);
    }

    const now = Date.now();
    const newUser = {
      id: `u-admin-${now}`,
      username: cleanEmail,
      email: cleanEmail,
      password: payload.password,
      role: 'admin',
      name: cleanName,
      title: 'Administrator',
      titleAr: 'مدير النظام',
      active: true,
      isDemo: false,
      initials: makeInitials(cleanName) || 'AD',
    };

    return delay({ ok: true, user: newUser }, 350);
  },

  // POST /auth/register (Doctor — created with pending approval status)
  registerDoctor: async (users, doctors, patients, payload) => {
    const cleanEmail = (payload.email || '').trim().toLowerCase();
    const cleanName = (payload.name || '').trim();
    const cleanPhone = (payload.phone || '').trim();
    const cleanSpec = (payload.spec || '').trim();
    const cleanClinicName = (payload.clinicName || '').trim();
    const cleanClinicAddress = (payload.clinicAddress || '').trim();
    const degrees = (payload.qualifications || '')
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (cleanName.length < 2) return delay({ ok: false, error: 'invalidName' }, 250);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return delay({ ok: false, error: 'invalidEmail' }, 250);
    }
    if (!/^[+\d\s()-]{8,20}$/.test(cleanPhone) || cleanPhone.replace(/\D/g, '').length < 8) {
      return delay({ ok: false, error: 'invalidPhone' }, 250);
    }
    if ((payload.password || '').length < 6) {
      return delay({ ok: false, error: 'passwordShort' }, 250);
    }
    if (cleanSpec.length < 2) return delay({ ok: false, error: 'invalidSpecialty' }, 250);
    if (cleanClinicName.length < 2) return delay({ ok: false, error: 'invalidClinicName' }, 250);
    if (cleanClinicAddress.length < 4) return delay({ ok: false, error: 'invalidClinicAddress' }, 250);
    if (!degrees.length) return delay({ ok: false, error: 'invalidQualifications' }, 250);

    if (isEmailRegistered(users, doctors, patients, cleanEmail)) {
      return delay({ ok: false, error: 'emailTaken' }, 300);
    }

    const now = Date.now();
    const doctorId = now;
    const initials = makeInitials(cleanName, true) || 'DR';
    const defaultSlots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];

    const newDoctor = {
      id: doctorId,
      name: cleanName,
      spec: cleanSpec,
      phone: cleanPhone,
      email: cleanEmail,
      workingDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'],
      workingHours: '09:00 - 17:00',
      consultationDuration: 30,
      available: false,
      approvalStatus: 'pending',
      slots: defaultSlots,
      initials,
      photo: (payload.photo || '').trim(),
      experienceYears: 0,
      bio: '',
      clinicName: cleanClinicName,
      clinicAddress: cleanClinicAddress,
      clinicPhotos: [],
      degrees,
      certificates: [],
    };

    const newUser = {
      id: `u-doc-${now}`,
      username: cleanEmail,
      email: cleanEmail,
      password: payload.password,
      role: 'doctor',
      doctorId,
      name: cleanName,
      title: cleanSpec,
      phone: cleanPhone,
      active: true,
      approvalStatus: 'pending',
      isDemo: false,
      initials,
    };

    return delay({ ok: true, user: newUser, doctor: newDoctor }, 350);
  },

  // POST /auth/register (Patient)
  registerPatient: async (users, patients, payload, doctors = []) => {
    const cleanEmail = (payload.email || '').trim().toLowerCase();
    const cleanName = (payload.fullName || '').trim();
    const cleanPhone = (payload.phone || '').trim();

    if (isEmailRegistered(users, doctors, patients, cleanEmail)) {
      return delay({ ok: false, error: 'emailTaken' }, 300);
    }

    const now = Date.now();
    const patientId = now;
    const initials = makeInitials(cleanName);

    const newPatient = {
      id: patientId,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      dob: payload.dob,
      gender: payload.gender,
      whatsappContactName: cleanName,
      whatsappPhone: cleanPhone,
      isBookingForSelf: true,
      relationship: 'Self',
      regDate: new Date().toISOString().slice(0, 10),
      status: 'Active',
    };

    const newUser = {
      id: `u-pat-${now}`,
      username: cleanEmail,
      email: cleanEmail,
      password: payload.password,
      role: 'patient',
      patientId,
      name: cleanName,
      title: 'Patient',
      titleAr: 'مريض',
      phone: cleanPhone,
      dob: payload.dob,
      gender: payload.gender,
      active: true,
      isDemo: false,
      initials: initials || 'PT',
    };

    return delay({ ok: true, user: newUser, patient: newPatient }, 350);
  },

  // POST /admin/doctors/:id/review (Only Admin can approve or reject doctor registrations)
  reviewDoctorRegistration: async (users, doctors, actingUser, targetUserId, decision) => {
    if (!actingUser || actingUser.role !== 'admin') {
      return delay({ ok: false, error: 'unauthorizedAction' }, 200);
    }
    if (!['approved', 'rejected'].includes(decision)) {
      return delay({ ok: false, error: 'unauthorizedAction' }, 200);
    }
    const targetUser = (users || []).find((u) => u.id === targetUserId && u.role === 'doctor');
    if (!targetUser) {
      return delay({ ok: false, error: 'none' }, 200);
    }

    const approved = decision === 'approved';
    const updatedUser = {
      ...targetUser,
      approvalStatus: decision,
      active: approved,
    };

    const targetDoctor = (doctors || []).find((d) => d.id === targetUser.doctorId) || null;
    const updatedDoctor = targetDoctor
      ? {
          ...targetDoctor,
          approvalStatus: decision,
          available: approved,
        }
      : null;

    return delay({ ok: true, user: updatedUser, doctor: updatedDoctor }, 250);
  },

  // POST /ai/chat
  reply: (text, lang) => {
    const s = text.toLowerCase();
    const ar = lang === 'ar';
    if (/book|appointment|موعد|حجز/.test(s)) {
      return delay(
        ar
          ? 'بالتأكيد! هل تود الحجز باستخدام بيانات المريض المسجلة مسبقًا أم لشخص آخر؟ المواعيد المتاحة غدًا: 10:00، 11:00، 14:00.'
          : 'Sure! Would you like to continue using the previous patient information, or are you booking for someone else? Available tomorrow: 10:00, 11:00, 14:00.'
      );
    }
    if (/cancel|إلغاء|الغاء/.test(s)) {
      return delay(
        ar
          ? 'تم إلغاء موعدك وإتاحة الوقت لمريض آخر. هل ترغب في إعادة الجدولة؟'
          : 'Your appointment was cancelled and the slot has been released. Would you like to reschedule?'
      );
    }
    if (/follow|متابعة/.test(s)) {
      return delay(
        ar
          ? 'يمكنك حجز موعد متابعة مع طبيبك المختص خلال ساعات العمل المتاحة.'
          : 'You can schedule a follow-up visit with your specialist during available clinic hours.'
      );
    }
    if (text.includes('🎤') || /voice|صوتية/.test(s)) {
      return delay(
        ar
          ? 'وصلتني رسالتك الصوتية، سأتحقق من المواعيد المتاحة وأرتب لك الحجز.'
          : 'Got your voice note — I will check available slots and arrange that for you.'
      );
    }
    return delay(
      ar
        ? 'أنا مساعد العيادة الذكي. يمكنني مساعدتك في الحجز أو الإلغاء أو الاستفسار عن المواعيد المتاحة.'
        : 'I am the CareHub AI assistant. I can help you book, reschedule, cancel, or check available slots.'
    );
  },

  // Slot availability helper (mirrors backend double-booking check)
  getAvailableSlots: (doctor, date, appts) => {
    if (!doctor || !doctor.available) return [];
    const booked = appts
      .filter((a) => a.doctorId === doctor.id && a.date === date && a.status !== 'Cancelled')
      .map((a) => a.time);
    return (doctor.slots || []).filter((s) => !booked.includes(s));
  },

  // Genuine reviews verification (only completed appointments from valid patients)
  getVerifiedDoctorReviews: (doctorId, reviews, appts, patients) => {
    const validPatientIds = new Set((patients || []).map((p) => p.id));
    return (reviews || [])
      .filter(
        (r) =>
          r.doctorId === doctorId &&
          validPatientIds.has(r.patientId) &&
          (appts || []).some(
            (a) =>
              a.id === r.appointmentId &&
              a.patientId === r.patientId &&
              a.doctorId === doctorId &&
              a.status === 'Completed'
          )
      )
      .sort((a, b) => ((b.updatedAt || b.date || '') + (b.id || '')).localeCompare((a.updatedAt || a.date || '') + (a.id || '')));
  },

  getDoctorRatingStats: (doctorId, reviews, appts, patients) => {
    const verified = api.getVerifiedDoctorReviews(doctorId, reviews, appts, patients);
    if (!verified.length) return { average: 0, count: 0 };
    const sum = verified.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return { average: Number((sum / verified.length).toFixed(1)), count: verified.length };
  },

  moderateContent: moderateText,

  // PUT /doctors/:id (Doctor self-management only)
  updateDoctorProfile: async (doctors, actingUser, doctorId, updates) => {
    if (!actingUser || actingUser.role !== 'doctor' || actingUser.doctorId !== doctorId) {
      return delay({ ok: false, error: 'unauthorizedAction' }, 200);
    }
    const current = (doctors || []).find((d) => d.id === doctorId);
    if (!current) return delay({ ok: false, error: 'none' }, 200);

    const cleanName = (updates.name || '').trim();
    const cleanSpec = (updates.spec || '').trim();
    if (!cleanName || !cleanSpec) {
      return delay({ ok: false, error: 'invalidDoctorProfile' }, 200);
    }

    const updated = {
      ...current,
      name: cleanName,
      nameAr: (updates.nameAr || current.nameAr || '').trim() || undefined,
      spec: cleanSpec,
      specAr: (updates.specAr || current.specAr || '').trim() || undefined,
      phone: (updates.phone || current.phone || '').trim(),
      photo: updates.photo || '',
      experienceYears: Math.max(0, Number(updates.experienceYears) || 0),
      bio: (updates.bio || '').trim(),
      bioAr: (updates.bioAr || '').trim() || undefined,
      clinicName: (updates.clinicName || '').trim(),
      clinicNameAr: (updates.clinicNameAr || '').trim() || undefined,
      clinicAddress: (updates.clinicAddress || '').trim(),
      clinicAddressAr: (updates.clinicAddressAr || '').trim() || undefined,
      clinicPhotos: Array.isArray(updates.clinicPhotos) ? updates.clinicPhotos.filter(Boolean) : [],
      degrees: Array.isArray(updates.degrees) ? updates.degrees.map((x) => x.trim()).filter(Boolean) : current.degrees || [],
      degreesAr: Array.isArray(updates.degreesAr) ? updates.degreesAr.map((x) => x.trim()).filter(Boolean) : current.degreesAr,
      certificates: Array.isArray(updates.certificates) ? updates.certificates.map((x) => x.trim()).filter(Boolean) : current.certificates || [],
      certificatesAr: Array.isArray(updates.certificatesAr) ? updates.certificatesAr.map((x) => x.trim()).filter(Boolean) : current.certificatesAr,
      workingHours: (updates.workingHours || current.workingHours || '').trim(),
      workingDays: Array.isArray(updates.workingDays) ? updates.workingDays : current.workingDays,
      consultationDuration: Math.max(5, Number(updates.consultationDuration) || current.consultationDuration || 30),
      available: typeof updates.available === 'boolean' ? updates.available : current.available,
      slots: Array.isArray(updates.slots) ? updates.slots : current.slots,
    };

    return delay({ ok: true, doctor: updated }, 250);
  },

  // POST /appointments (Reuses existing double-booking prevention)
  bookAppointment: async (appts, doctors, actingUser, payload) => {
    if (!actingUser || (actingUser.role === 'patient' && actingUser.patientId !== payload.patientId)) {
      return delay({ ok: false, error: 'unauthorizedAction' }, 200);
    }
    const doctor = (doctors || []).find((d) => d.id === payload.doctorId);
    if (!doctor || !doctor.available) {
      return delay({ ok: false, error: 'doctorUnavailable' }, 200);
    }
    const today = new Date().toISOString().slice(0, 10);
    if (!payload.date || payload.date < today) {
      return delay({ ok: false, error: 'invalidBookingDate' }, 200);
    }
    const freeSlots = api.getAvailableSlots(doctor, payload.date, appts || []);
    if (!payload.time || !freeSlots.includes(payload.time)) {
      return delay({ ok: false, error: 'slotTaken' }, 200);
    }

    const maxCodeNum = (appts || []).reduce((max, a) => {
      const n = Number(String(a.code || '').replace(/\D/g, ''));
      return Number.isFinite(n) && n > max ? n : max;
    }, 1000);
    const code = `APT-${maxCodeNum + 1}`;

    const appointment = {
      id: Date.now(),
      code,
      patientId: payload.patientId,
      doctorId: doctor.id,
      date: payload.date,
      time: payload.time,
      type: payload.type || 'New Consultation',
      source: 'Manual',
      status: 'Confirmed',
      notes: (payload.notes || '').trim(),
      reminder24h: 'Pending',
      reminder2h: 'Pending',
    };

    return delay({ ok: true, appointment }, 300);
  },

  // POST /reviews
  submitReview: async (reviews, appts, actingUser, payload) => {
    if (!actingUser || actingUser.role !== 'patient' || actingUser.patientId == null) {
      return delay({ ok: false, error: 'unauthorizedAction' }, 200);
    }
    const appt = (appts || []).find(
      (a) =>
        a.id === payload.appointmentId &&
        a.patientId === actingUser.patientId &&
        a.doctorId === payload.doctorId &&
        a.status === 'Completed'
    );
    if (!appt) {
      return delay({ ok: false, error: 'reviewRequiresCompleted' }, 200);
    }
    if ((reviews || []).some((r) => r.appointmentId === appt.id)) {
      return delay({ ok: false, error: 'duplicateReview' }, 200);
    }
    const rating = Number(payload.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return delay({ ok: false, error: 'invalidRating' }, 200);
    }
    const mod = moderateText(payload.comment, { minLen: 5, maxLen: 500 });
    if (!mod.ok) return delay({ ok: false, error: mod.error }, 200);

    const review = {
      id: `rev-${Date.now()}`,
      appointmentId: appt.id,
      patientId: actingUser.patientId,
      doctorId: appt.doctorId,
      rating,
      comment: mod.clean,
      date: new Date().toISOString().slice(0, 10),
      updatedAt: null,
      doctorReply: '',
      doctorReplyAt: null,
    };

    return delay({ ok: true, review }, 250);
  },

  // PUT /reviews/:id
  updateReview: async (reviews, actingUser, reviewId, payload) => {
    const existing = (reviews || []).find((r) => r.id === reviewId);
    if (!existing || !actingUser || actingUser.role !== 'patient' || existing.patientId !== actingUser.patientId) {
      return delay({ ok: false, error: 'unauthorizedAction' }, 200);
    }
    const rating = Number(payload.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return delay({ ok: false, error: 'invalidRating' }, 200);
    }
    const mod = moderateText(payload.comment, { minLen: 5, maxLen: 500 });
    if (!mod.ok) return delay({ ok: false, error: mod.error }, 200);

    const updated = {
      ...existing,
      rating,
      comment: mod.clean,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    return delay({ ok: true, review: updated }, 250);
  },

  // DELETE /reviews/:id
  deleteReview: async (reviews, actingUser, reviewId) => {
    const existing = (reviews || []).find((r) => r.id === reviewId);
    if (!existing || !actingUser || actingUser.role !== 'patient' || existing.patientId !== actingUser.patientId) {
      return delay({ ok: false, error: 'unauthorizedAction' }, 200);
    }
    return delay({ ok: true, reviewId }, 200);
  },

  // POST /reviews/:id/reply
  replyToReview: async (reviews, actingUser, reviewId, replyText) => {
    const existing = (reviews || []).find((r) => r.id === reviewId);
    if (!existing || !actingUser || actingUser.role !== 'doctor' || existing.doctorId !== actingUser.doctorId) {
      return delay({ ok: false, error: 'unauthorizedAction' }, 200);
    }
    const mod = moderateText(replyText, { minLen: 2, maxLen: 500 });
    if (!mod.ok) return delay({ ok: false, error: mod.error }, 200);

    const updated = {
      ...existing,
      doctorReply: mod.clean,
      doctorReplyAt: new Date().toISOString().slice(0, 10),
    };
    return delay({ ok: true, review: updated }, 250);
  },
};
