// Central role/permission rules. Backend must enforce the same rules server-side.
const PAGES = {
  admin: ['dash', 'doctors', 'patients', 'appointments', 'operations', 'ai', 'wa', 'reports', 'users', 'activity', 'profile'],
  reception: ['dash', 'doctors', 'patients', 'appointments', 'operations', 'ai', 'wa', 'profile'],
  doctor: ['doc-dash', 'doc-schedule', 'doc-patients', 'doc-availability', 'doc-profile', 'profile'],
  patient: ['pat-dash', 'pat-doctors', 'pat-ai', 'pat-profile', 'profile'],
};

const ACTIONS = {
  admin: ['doctor.manage', 'doctor.delete', 'user.manage', 'reports.view'],
  reception: [],
  doctor: [],
  patient: [],
};

export const homePage = (role) => {
  if (role === 'doctor') return 'doc-dash';
  if (role === 'patient') return 'pat-dash';
  return 'dash';
};
export const allowedPages = (role) => PAGES[role] || [];
export const canAccess = (role, page) => allowedPages(role).includes(page);
export const can = (role, action) => (ACTIONS[role] || []).includes(action);
