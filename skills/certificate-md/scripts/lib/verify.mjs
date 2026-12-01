// Static verify page: a list of check IDs with name, event and date.
// Organisers host it (for example on GitHub Pages). It holds no emails.

import { esc, dirAttr, fillText } from './text.mjs';
import { checkId } from './ids.mjs';
import { formatDate } from './parts.mjs';

export function verifyEntries(doc, recipients) {
  const date = formatDate(doc);
  return recipients.map((r) => {
    const name = String(r.name).normalize('NFC').trim();
    return { id: checkId(doc, r), name, event: fillText(doc.event, { ...r, name }), date };
  });
}

export function renderVerifyPage(doc, recipients) {
  const entries = verifyEntries(doc, recipients).sort((a, b) => a.id.localeCompare(b.id));
  const rows = entries
    .map((e) => `<tr id="c-${e.id}" data-id="${e.id}"><td class="id">${e.id}</td><td dir="${dirAttr(e.name)}">${esc(e.name)}</td><td dir="${dirAttr(e.event)}">${esc(e.event)}</td><td>${esc(e.date)}</td></tr>`)
    .join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Check a certificate · ${esc(doc.issuer)}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#f5f0e3;color:#22313a;font:16px/1.5 "Iowan Old Style",Palatino,Georgia,serif;padding:48px 20px}
main{max-width:820px;margin:0 auto;background:#fffdf7;border:1px solid #d9cfb5;box-shadow:0 0 0 6px #f5f0e3,0 0 0 7px #d9cfb5;padding:40px clamp(18px,5vw,48px)}
.k{font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#7e2f26}
h1{font-size:clamp(26px,4vw,34px);font-weight:600;line-height:1.15;margin:6px 0 8px}
p{color:#4c5a61}
label{display:block;margin-top:28px;font-size:13px;letter-spacing:.12em;text-transform:uppercase}
input{width:100%;margin-top:6px;padding:12px 14px;font:500 18px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;border:1px solid #b9ab88;background:#fff;color:#22313a;border-radius:2px}
input:focus{outline:2px solid #22404a;outline-offset:1px}
#result{margin-top:14px;min-height:28px;font-size:17px}
#result.ok{color:#1d5b36}#result.no{color:#7e2f26}
table{width:100%;border-collapse:collapse;margin-top:28px;font-size:15px}
th{text-align:left;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#6b6450;border-bottom:1px solid #22313a;padding:6px 8px}
td{border-bottom:1px solid #e6dcc4;padding:8px;vertical-align:top}
td:last-child{white-space:nowrap}
td.id{font-family:ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;white-space:nowrap}
tr.hit td{background:#fff3c4}
@media (max-width:600px){th:nth-child(3),td:nth-child(3){display:none}}
</style>
</head>
<body>
<main>
<div class="k">${esc(doc.issuer)}</div>
<h1>Check a certificate</h1>
<p>Each certificate shows a check ID. Type it here to see who received it. The list holds ${entries.length} certificate${entries.length === 1 ? '' : 's'}.</p>
<label for="q">Check ID</label>
<input id="q" autocomplete="off" spellcheck="false" maxlength="10" placeholder="e.g. ${entries[0] ? entries[0].id : 'A1B2C3D4E5'}">
<div id="result" role="status" aria-live="polite"></div>
<table><thead><tr><th>Check ID</th><th>Name</th><th>Event</th><th>Date</th></tr></thead><tbody>
${rows}
</tbody></table>
</main>
<script>
(function(){var q=document.getElementById('q'),out=document.getElementById('result');
function check(v){v=(v||'').trim().toUpperCase().replace(/[^0-9A-F]/g,'');q.value=v;var rows=document.querySelectorAll('tbody tr');for(var i=0;i<rows.length;i++)rows[i].className='';
if(v.length<10){out.textContent='';out.className='';return;}
var row=document.getElementById('c-'+v);if(row){row.className='hit';var c=row.children;out.className='ok';out.textContent='Valid. Issued to '+c[1].textContent+' for '+c[2].textContent+', '+c[3].textContent+'.';row.scrollIntoView({block:'nearest'});}
else{out.className='no';out.textContent='No certificate has this ID. Check each character again.';}}
q.addEventListener('input',function(){check(q.value)});
if(location.hash.length>1)check(decodeURIComponent(location.hash.slice(1)));})();
</script>
</body>
</html>
`;
}
