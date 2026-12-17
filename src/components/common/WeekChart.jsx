import React, { useEffect, useState } from "react";
import { formatTime } from "../../utils/dateUtils";

// The dark edge keeps restriction stripes distinct on both blue and orange open bars.
export function barStyle(fill, striped) {
  return {
    background: striped
      ? `repeating-linear-gradient(135deg, ${fill} 0 4px, #1a1a1a 4px 5px, ${striped} 5px 10px)`
      : fill,
  };
}

function shortHour(h) {
  return `${h % 12 || 12}${h < 12 ? "a" : "p"}`;
}

const COLUMNS = "grid grid-cols-[3.5rem_1fr_3.5rem] gap-2";

/**
 * One row per day on a shared hour axis. `days[0]` is today and gets the now marker.
 * Each day: { key, label, summary, segments: [{ key, title, start, end, fill, striped }] }.
 * The day picker and session buttons are siblings so each has its own keyboard target.
 */
function WeekChart({ title = "This week", controls, days, now, selected, onSelect, summaryLabel, legend, footer }) {
  // One scale for every row so the same hour lines up down the chart.
  const segments = days.flatMap((d) => d.segments);
  const firstHour = segments.length ? Math.min(...segments.map((s) => s.start.getHours())) : 6;
  const lastHour = segments.length
    ? Math.max(...segments.map((s) => s.end.getHours() + (s.end.getMinutes() > 0 ? 1 : 0)))
    : 22;

  const span = (lastHour - firstHour) * 60;
  const pct = (date) => {
    const minutes = (date.getHours() - firstHour) * 60 + date.getMinutes();
    return Math.min(100, Math.max(0, (minutes / span) * 100));
  };
  const ticks = [];
  for (let h = Math.ceil(firstHour / 3) * 3; h < lastHour; h += 3) ticks.push(h);
  const tickLeft = (h) => `${((h - firstHour) / (lastHour - firstHour)) * 100}%`;

  const [active, setActive] = useState(null);
  useEffect(() => {
    if (!active) return;
    const dismiss = (event) => {
      if (event.key === "Escape" || event.type === "pointerdown") setActive(null);
    };
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", dismiss);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, [active]);

  return (
    <section>
      <div className="flex items-center justify-between gap-3 mb-2 min-h-[2.25rem]">
        <h2 className="font-display font-bold text-sm uppercase tracking-wider">{title}</h2>
        {controls}
      </div>

      <div className="border-2 border-brutal-black shadow-brutal bg-white">
        <div className={`${COLUMNS} pl-3 pr-3 pt-2`} aria-hidden="true">
          <span />
          <div className="relative h-4">
            {ticks.map((h) => (
              <span
                key={h}
                className="absolute -translate-x-1/2 font-display text-[10px] font-bold text-brutal-muted"
                style={{ left: tickLeft(h) }}
              >
                {shortHour(h)}
              </span>
            ))}
          </div>
          <span className="font-display text-[10px] font-bold uppercase text-right text-brutal-muted">
            {summaryLabel}
          </span>
        </div>

        <ul className="divide-y divide-black/15">
          {days.map((day, i) => {
            const isSelected = selected === i;
            return (
              <li
                key={day.key}
                className={`relative w-full ${COLUMNS} items-center pl-2 pr-3 py-2.5 text-left border-l-4 ${
                  onSelect ? "hover:bg-brutal-cream" : ""
                } ${isSelected ? "bg-brutal-cream border-l-brutal-black" : "border-l-transparent"}`}
              >
                {onSelect && (
                  <button
                    type="button"
                    aria-label={`${day.label} ${day.summary}`}
                    aria-pressed={isSelected}
                    onClick={() => onSelect(i)}
                    className="absolute inset-0 w-full"
                  />
                )}
                <span className="font-display font-bold text-xs uppercase tracking-wider">{day.label}</span>
                <span className="pointer-events-none relative h-5 border border-brutal-black bg-white">
                  {ticks.map((h) => (
                    <span key={h} className="absolute inset-y-0 w-px bg-black/15" style={{ left: tickLeft(h) }} />
                  ))}
                  {day.segments.map((s) => {
                    const id = `${day.key}-${s.key}`;
                    const left = pct(s.start);
                    const width = pct(s.end) - left;
                    const time = `${formatTime(s.start)} – ${formatTime(s.end)}`;
                    const show = () => setActive(id);
                    return (
                      <React.Fragment key={s.key}>
                        <button
                          type="button"
                          aria-label={`${day.label}, ${s.title}, ${time}`}
                          className="pointer-events-auto absolute inset-y-0"
                          style={{ ...barStyle(s.fill, s.striped), left: `${left}%`, width: `${width}%` }}
                          onMouseEnter={show}
                          onMouseLeave={() => setActive(null)}
                          onFocus={show}
                          onBlur={() => setActive(null)}
                          onClick={() => {
                            show();
                            onSelect?.(i);
                          }}
                        />
                        {active === id && (
                          <span
                            role="tooltip"
                            className="absolute bottom-full mb-1 z-10 w-60 max-w-[calc(100%+6rem)] -translate-x-1/2 border-2 border-brutal-black bg-white shadow-brutal-sm px-3 py-2 text-center text-xs break-words"
                            style={{ left: `clamp(min(4.5rem, 50%), ${left + width / 2}%, max(50%, 100% - 4.5rem))` }}
                          >
                            <span className="block tabular-nums">{time}</span>
                            <strong>{s.title}</strong>
                          </span>
                        )}
                      </React.Fragment>
                    );
                  })}
                  {i === 0 && (
                    <>
                      <span className="absolute inset-y-0 left-0 bg-white/70" style={{ width: `${pct(now)}%` }} />
                      <span className="absolute -inset-y-px w-0.5 bg-black" style={{ left: `${pct(now)}%` }} />
                    </>
                  )}
                </span>
                <span className="font-display font-bold text-xs tabular-nums text-right whitespace-nowrap">
                  {day.summary}
                </span>
              </li>
            );
          })}
        </ul>
        {footer}
      </div>

      {legend && legend.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 mt-3 font-display text-xs uppercase tracking-wide text-brutal-muted">
          {legend.map((item) => (
            <li key={item.label} className="flex items-center gap-1.5">
              <span className="w-3 h-3 border border-brutal-black" style={barStyle(item.fill, item.striped)} />
              {item.label}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default WeekChart;
