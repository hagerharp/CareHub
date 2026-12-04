import React from 'react';
import { ClockIcon } from './Icons';
import { EmptyState } from './UI';
import { fmtTime } from '../time';

export default function ActivityLog({ t, lang, activity }) {
  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{t('activityLog')}</h1>
          <p className="page-sub">{t('activitySub')}</p>
        </div>
      </div>
      <div className="card">
        {activity.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('logTime')}</th>
                  <th>{t('logAction')}</th>
                  <th>{t('logBy')}</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((a) => (
                  <tr key={a.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <strong>{fmtTime(a, lang)}</strong>
                      {a.ts && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--mut)' }}>
                          {new Date(a.ts).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB')}
                        </div>
                      )}
                    </td>
                    <td>{a.text}</td>
                    <td>{a.by || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={<ClockIcon size={28} />} title={t('none')} />
        )}
      </div>
    </div>
  );
}
