function examWindow(records, category, today) {
  const attempts = records.filter(r => r.category === category && /^\d{4}-\d{2}-\d{2}$/.test(r.date)).sort((a,b)=>a.date.localeCompare(b.date));
  if (!attempts.length) return null;
  const first = attempts[0].date;
  const [year, month] = first.split('-').map(Number);
  const end = new Date(Date.UTC(year, month - 1 + 19, 0));
  const deadline = end.toISOString().slice(0,10);
  return { first, deadline, days: Math.round((end - new Date(today+'T00:00:00Z'))/86400000), provisional: attempts[0].status !== 'Verified', attempts };
}
if (typeof module !== 'undefined') module.exports = { examWindow };
