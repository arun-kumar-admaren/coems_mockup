/*
 * Demo data for the "Try with sample data" button and the tests. All names are made up.
 * The gaps are deliberate, so every kind of message and warning shows up.
 */
import { addDays, dow, eachDay } from './logic.js';

/**
 * @returns { coemsCsv, tbPdfs, from, to, days, expect }
 * `tbPdfs` has the same shape as readTimebutlerPdf() returns, one entry per month covered.
 * `expect` lists what a correct check should find (used by the tests).
 */
export function makeSample(today) {
  const to = addDays(today, -1);
  let from = addDays(to, -28); // always at least 17 working days
  while (dow(from) !== 1) from = addDays(from, 1);
  const days = eachDay(from, to).filter((d) => dow(d) !== 0 && dow(d) !== 6);
  const at = (i) => days[Math.min(i, days.length - 1)];
  const last3 = days.slice(-3);

  // people in Timebutler: log every working day unless listed in `skip`; `leave` = [date, code]
  const tbPeople = [
    { name: 'Hans Müller', tb: 'Müller, Hans', skip: last3 },
    { name: 'Anna Schmidt', tb: 'Schmidt, Anna', skip: [at(3), at(8)] },
    { name: 'Jonas Weber', tb: 'Weber, Jonas', skip: [] },
    { name: 'Lena Fischer', tb: 'Fischer, Lena', skip: days.slice(6, 11), leave: days.slice(6, 11).map((d) => [d, 'V']) },
    { name: 'Felix Wagner', tb: 'Wagner, Felix', skip: [at(10), at(12), ...days.slice(-2)], leave: [[at(10), 'I']] },
    { name: 'Marie Becker', tb: 'Becker, Marie', skip: [at(15)], leave: [[at(5), 'V', 1], [at(15), 'BT'], [at(1), 'HO'], [at(2), 'HO']], halfLogged: [at(5)] },
    { name: 'Tom Klein', tb: 'Klein, Tom', skip: days.filter((d) => dow(d) === 4 || dow(d) === 5) }, // works Mon-Wed
    { name: 'Eva Roth', tb: 'Roth, Eva', skip: [at(7)], leave: [[at(7), 'V?']] }, // pending request counts as leave
  ];
  // people with no Timebutler entry: several of them log nothing on the same day (a local holiday)
  const holiday = at(9);
  const others = ['Sam Rivera', 'Kim Lee', 'Alex Novak', 'Pat Morgan', 'Robin Hayes'].map((name, i) => ({
    name,
    skip: [holiday, ...(i === 0 ? [at(2)] : []), ...(i === 1 ? days.slice(-4) : [])],
  }));

  const rows = ['User;Date;Task;Hours'];
  for (const p of [...tbPeople, ...others]) {
    for (const d of days) {
      if ((p.skip || []).includes(d)) continue;
      const half = (p.halfLogged || []).includes(d);
      rows.push(`${p.name};${d};Testing;${half ? 2 : 6}`, `${p.name};${d};Meetings;2`);
    }
  }

  const months = [...new Set(eachDay(from, to).map((d) => d.slice(0, 7)))];
  const tbPdfs = months.map((ym) => {
    const [y, m] = ym.split('-').map(Number);
    return {
      month: m, year: y, daysInMonth: new Date(Date.UTC(y, m, 0)).getUTCDate(), warnings: [], pages: 1,
      people: tbPeople.map((p) => ({
        name: p.tb,
        entries: (p.leave || []).filter(([d]) => d.startsWith(ym)).map(([d, code, line]) => ({ day: +d.slice(8), code, line: line || 0 })),
      })),
    };
  });

  return {
    coemsCsv: rows.join('\n'), tbPdfs, from, to, days,
    expect: {
      onwards: { name: 'Hans Müller', from: last3[0] },
      scattered: { name: 'Anna Schmidt', dates: [at(3), at(8)] },
      clean: ['Jonas Weber', 'Lena Fischer', 'Eva Roth'],
      mixed: { name: 'Felix Wagner', dates: [at(12)], onwardsFrom: days[days.length - 2] },
      businessTrip: { name: 'Marie Becker', date: at(15) },
      partTimer: 'Tom Klein',
      holiday,
    },
  };
}
