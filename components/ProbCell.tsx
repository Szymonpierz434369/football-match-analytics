'use client';

import { GAP_WARN } from '@/lib/betclic';
import { useT } from './LangProvider';

const pct = (x: number) => `${Math.round(x * 100)}%`;

/**
 * Komórka „Szansa”: realna szansa (model + kurs Betclic), pod nią model i Betclic osobno.
 * Gdy model daje dużo więcej niż kurs, ostrzeżenie – test na 54 meczach pokazał, że wtedy zwykle rację ma Betclic.
 */
export default function ProbCell({ p, pModel, q }: { p: number; pModel: number; q: number }) {
  const t = useT();
  const gap = pModel - q;
  return (
    <td>
      <div style={{ fontWeight: 700 }}>{pct(p)}</div>
      <div className="tiny muted" style={{ whiteSpace: 'nowrap' }}>
        {t('model {m} · Betclic {b}', { m: pct(pModel), b: pct(q) })}
      </div>
      {gap > GAP_WARN && (
        <div className="tiny" style={{ color: 'var(--warn, #e0a23a)', whiteSpace: 'nowrap' }} title={t('Model daje o {n} pp więcej niż kurs. W teście w takich przypadkach zwykle rację miał Betclic.', { n: Math.round(gap * 100) })}>
          ⚠ {t('model +{n} pp nad kursem', { n: Math.round(gap * 100) })}
        </div>
      )}
    </td>
  );
}
