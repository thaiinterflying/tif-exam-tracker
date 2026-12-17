function catalogueGrid(student, records, catalogue) {
 if (!student) return [];
 const types = [...new Set(student.examTypes?.length ? student.examTypes : [student.path])].filter(c => catalogue[c]);
 return types.map(category => {
  const own = records.filter(r => r.student === student.id && r.category === category && catalogue[category].some(s => s[0] === r.subject));
  const attempts = [1, 2, 3, 4];
  return {category, attempts, rows: catalogue[category].map(([code,name]) => ({code,name,cells:attempts.map(n => own.filter(r => r.subject === code && Number(r.attempt) === n)), passed:own.some(r => r.subject === code && r.result === 'Pass' && r.status === 'Verified')}))};
 });
}
if(typeof module !== 'undefined') module.exports = {catalogueGrid};
if(typeof document !== 'undefined') {
 const beforeCatalogueRender = render;
 render = function() {
  beforeCatalogueRender();
  if(!['catalogue','overview'].includes(page) || !studentMode()) return;
  const student = activePreviewStudent();
  if(!student) return;
  const groups = catalogueGrid(student,state.records,cats);
  const gridMarkup = title(page==='overview'?'Subject attempt progress':'My exam catalogue',`${esc(student.name)} · ${esc(student.id)} · Assigned knowledge exams`)+
   '<p class="hint">✓ Pass · ✕ Fail · — Not recorded. Each column is the recorded attempt number. Only staff-verified passes count towards progress; this grid does not determine result validity.</p>'+
   (groups.length ? groups.map(g => `<section class="panel"><h2>${esc(g.category)}</h2><p class="hint">${g.rows.filter(r=>r.passed).length} / ${g.rows.length} subjects with a verified pass</p><div class="attempt-scroll" role="region" tabindex="0" aria-label="${esc(g.category)} attempt grid"><table class="attempt-grid"><caption class="sr-only">${esc(g.category)} subjects and exam attempts</caption><thead><tr><th scope="col">Subject</th>${g.attempts.map(n=>`<th scope="col">Attempt ${n}</th>`).join('')}</tr></thead><tbody>${g.rows.map(row=>`<tr><th scope="row">${esc(row.code)}<br>${esc(row.name)}</th>${row.cells.map(cell=>`<td>${cell.length?cell.map(r=>`<button class="attempt-result ${r.status==='Verified'?(r.result==='Pass'?'attempt-pass':'attempt-fail'):'attempt-unconfirmed'}" data-detail="${esc(r.id)}"><strong class="${r.result==='Pass'?'result-pass':'result-fail'}">${r.result==='Pass'?'✓ Pass':r.result==='Fail'?'✕ Fail':esc(r.result)}</strong><span>${esc(r.date)}</span><small>${esc(r.status)}</small></button>`).join(''):'<span class="hint">—<br><small>Not recorded</small></span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${g.category==='MER'?'<p class="hint">Duration: 60 minutes. Question count and pass requirement: not published.</p>':''}</section>`).join('') : '<div class="panel">No knowledge exam types assigned yet. Please contact TIF staff.</div>')+
   '<p class="hint">Select an attempt to view its result details and Result Slip. This grid shows attempts 1–4; any later recorded attempts remain available in the overview history and timeline. Catalogue source: ASPEQ R08, November 2024; MER details supplied by TIF.</p>';
  if(page==='catalogue') app.innerHTML=gridMarkup;
  else app.querySelector('.cards').insertAdjacentHTML('afterend','<div class="overview-attempts">'+gridMarkup+'</div>');
 };
 document.querySelector('#role').onchange = render;
 render();
}
