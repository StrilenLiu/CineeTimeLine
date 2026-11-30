import { dateToX, isWeekend, todayISO } from '@cinee/core';
import type { HeaderModel } from '@cinee/core';

interface Props {
  header: HeaderModel;
  width: number;
  pxPerDay: number;
  originISO: string;
  height?: number;
}

export default function TimeHeader({ header, width, pxPerDay, originISO, height = 52 }: Props) {
  const today = todayISO();
  const todayX = dateToX(today, originISO, pxPerDay);
  return (
    <div className="time-header" style={{ width, height }}>
      <div className="tier major">
        {header.major.map((s) => (
          <div key={s.start} className="seg" style={{ left: s.x, width: s.width }}>
            <span className="seg-sticky">{s.label}</span>
          </div>
        ))}
      </div>
      <div className="tier minor" style={{ height: height - 22 }}>
        {header.minor.map((s) => {
          const wide = header.tier !== 'day';
          const cls =
            'seg' +
            (wide ? ' wide' : '') +
            (header.tier === 'day' && isWeekend(s.start) ? ' weekend' : '') +
            (header.tier === 'day' && s.start === today ? ' today' : '');
          const label = (
            <>
              <span className="seg-label">{s.label}</span>
              {s.sub && <span className="seg-sub">{s.sub}</span>}
            </>
          );
          return (
            <div key={s.start} className={cls} style={{ left: s.x, width: s.width }}>
              {wide ? <div className="seg-sticky seg-col">{label}</div> : label}
            </div>
          );
        })}
      </div>
      {todayX >= 0 && todayX <= width && (
        <div className="today-tick" style={{ left: todayX + pxPerDay / 2 }} />
      )}
    </div>
  );
}