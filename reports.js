function reportRecords(records,month){return records.filter(r=>!month||r.date.startsWith(month)).slice().sort((a,b)=>a.date.localeCompare(b.date)||a.student.localeCompare(b.student));}
function csvCell(value){let s=String(value??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
function monthlyCsv(records,students,categories,month){
 const header=['Report period','Student ID','Student name','Registered course','Exam category','Subject code','Subject name','Exam date','Attempt','Result','Score (%)','Verification status','Result Slip filename','Reviewer','Notes'];
 const rows=reportRecords(records,month).map(r=>{let s=students.find(s=>s.id===r.student);return [month||'All months',r.student,s?.name||'',s?.course||'',r.category,r.subject,categories[r.category]?.find(x=>x[0]===r.subject)?.[1]||r.subject,r.date,r.attempt,r.result,r.score,r.status,r.evidence,r.reviewer||'',r.note||'']});
 return '\ufeff'+[header,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n');
}
function downloadMonthlyReport(){if(studentMode())return;const content=monthlyCsv(state.records,students,cats,overviewMonth);const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download=`TIF-exam-report-${overviewMonth||'all-months'}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
if(typeof module!=='undefined')module.exports={reportRecords,csvCell,monthlyCsv};
