import React from 'react';
import { BarChartIcon, BotIcon, CalendarIcon, CheckCircleIcon, HeartPulseIcon, UsersIcon } from './Icons';
import { StatCard } from './UI';

function BarRow({ label, count, max }) {
  const pct = max ? Math.round((count / max) * 100) : 0;
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: 4 }}>
        <span style={{ fontWeight: 500 }}>{label}</span>
        <strong>{count}</strong>
      </div>
      <div style={{ height: 9, borderRadius: 999, background: 'var(--soft)', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: 'var(--pri)', borderRadius: 999 }} />
      </div>
    </div>
  );
}

export default function Reports({ t, lang, doctors, patients, appts, ops }) {
  const aiCount = appts.filter((a) => a.source === 'AI').length;
  const manualCount = appts.length - aiCount;
  const completedCount = appts.filter((a) => a.status === 'Completed').length;
  const cancelledCount = appts.filter((a) => a.status === 'Cancelled').length;

  const byDoctor = doctors.map((d) => ({
    label: lang === 'ar' && d.nameAr ? d.nameAr : d.name,
    count: appts.filter((a) => a.doctorId === d.id).length,
  }));
  const maxDoc = Math.max(1, ...byDoctor.map((x) => x.count));

  const specs = [...new Set(doctors.map((d) => d.spec))];
  const bySpec = specs.map((spec) => {
    const docIds = doctors.filter((d) => d.spec === spec).map((d) => d.id);
    return {
      label: spec,
      count: appts.filter((a) => docIds.includes(a.doctorId)).length,
    };
  });
  const maxSpec = Math.max(1, ...bySpec.map((x) => x.count));

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{t('reports')}</h1>
          <p className="page-sub">
            {lang === 'ar'
              ? 'إحصائيات حية مبنية على البيانات الحالية في النظام'
              : 'Live analytics computed directly from clinic records'}
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard title={t('appointments')} value={appts.length} icon={<CalendarIcon size={20} />} tone="blue" />
        <StatCard title={t('aiBooked')} value={aiCount} icon={<BotIcon size={20} />} tone="blue" sub={`${manualCount} ${t('Manual')}`} />
        <StatCard title={t('completedAppts')} value={completedCount} icon={<CheckCircleIcon size={20} />} tone="ok" />
        <StatCard title={t('cancelledAppts')} value={cancelledCount} icon={<BarChartIcon size={20} />} tone="err" />
        <StatCard title={t('patientGrowth')} value={patients.length} icon={<UsersIcon size={20} />} tone="ok" />
        <StatCard title={t('opStats')} value={ops.length} icon={<HeartPulseIcon size={20} />} tone="warn" />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">{t('apptsPerDoctor')}</div>
          {byDoctor.map((row) => (
            <BarRow key={row.label} label={row.label} count={row.count} max={maxDoc} />
          ))}
        </div>

        <div className="card">
          <div className="card-title">{t('apptsPerSpecialty')}</div>
          {bySpec.map((row) => (
            <BarRow key={row.label} label={row.label} count={row.count} max={maxSpec} />
          ))}
        </div>
      </div>
    </div>
  );
}
