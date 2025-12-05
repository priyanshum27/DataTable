
const data = [
  {name:'Kia', id:'QT-0013', sub:200, tax:10, total:210, date:'10/10/2025', expiry:'17/10/2025', tags:['Invoiced - INV-0008','Accepted'], zone:'North'},
  {name:'Kia', id:'QT-0012', sub:1000, tax:0, total:1000, date:'09/10/2025', expiry:'16/10/2025', tags:[], zone:'South'},
  {name:'Gennie', id:'QT-0011', sub:2000, tax:95, total:2100, date:'12/09/2025', expiry:'19/09/2025', tags:['Joy','Invoiced - INV-0009','Accepted'], zone:'East'},
  {name:'Loyal', id:'QT-0010', sub:20, tax:0, total:20, date:'11/09/2025', expiry:'18/09/2025', tags:['Havy','Invoiced - INV-0010','Accepted'], zone:'West'},
  {name:'Unlimited', id:'QT-0009', sub:10, tax:0, total:10, date:'11/09/2025', expiry:'18/09/2025', tags:[], zone:'North'}
];

function parseDateStr(s){
  if(!s) return null;
  if(s.includes('/')){
    const p = s.split('/');
    return new Date(p[2], p[1]-1, p[0]);
  }
  return new Date(s);
}
function rowDate(row){ return parseDateStr(row.date); }
function renderTags(tags){
  if(!tags || tags.length===0) return '';
  return tags.map(t=>{
    if(t.toLowerCase().includes('invoiced')) return `<span class="tag inv">${t}</span>`;
    if(t.toLowerCase().includes('accepted')) return `<span class="tag accepted">${t}</span>`;
    return `<span class="tag">${t}</span>`;
  }).join(' ');
}

function renderTable(list){
  const tbody = document.getElementById('tableBody');
  tbody.innerHTML = '';
  for(const r of list){
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${r.name}</td>
      <td>${r.id}</td>
      <td>${r.sub}</td>
      <td>${r.tax}</td>
      <td>${r.total}</td>
      <td>${r.date}</td>
      <td style="color:#ef4444">${r.expiry}</td>
      <td>${renderTags(r.tags)}</td>
    `;
    tr.addEventListener('click', ()=> openModal(r));
    tbody.appendChild(tr);
  }
}

function openModal(row){
  const mb = document.getElementById('modalBody');
  mb.innerHTML = `<p><strong>${row.name} - ${row.id}</strong></p>
                  <p>Subtotal: ₹${row.sub}</p>
                  <p>Tax: ₹${row.tax}</p>
                  <p>Total: ₹${row.total}</p>
                  <p>Date: ${row.date}</p>
                  <p>Expiry: ${row.expiry}</p>
                  <p>Zone: ${row.zone || ''}</p>
                  <p>Tags: ${row.tags.join(', ')}</p>`;
  const modal = new bootstrap.Modal(document.getElementById('rowModal'));
  modal.show();
}

function applyFilters(list){
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const startVal = document.getElementById('startDate').value;
  const endVal = document.getElementById('endDate').value;
  const zone = document.getElementById('zone').value;
  const multi = document.getElementById('multiFilter').value;

  return list.filter(r=>{
   
    if(q){
      const match = (r.name||'').toLowerCase().includes(q) || (r.id||'').toLowerCase().includes(q);
      if(!match) return false;
    }
   
    if(zone){
      if(!r.zone || r.zone.toLowerCase() !== zone.toLowerCase()) return false;
    }
    
    if(multi){
      if(multi === 'converted'){
        if(!r.tags.some(t=>t.toLowerCase().includes('invoiced'))) return false;
      } else if(multi === 'quotation'){
        if(r.tags && r.tags.length > 0) return false;
      } else if(multi === 'tax'){
        if(!r.tax || r.tax === 0) return false;
      }
    }
   
    if(startVal){
      const sd = new Date(startVal);
      if(rowDate(r) < sd) return false;
    }
    if(endVal){
      const ed = new Date(endVal); ed.setHours(23,59,59,999);
      if(rowDate(r) > ed) return false;
    }
    return true;
  });
}

let currentPage = 1;
function renderPagination(totalItems){
  const per = parseInt(document.getElementById('rowsPerPage').value,10);
  const pages = Math.max(1, Math.ceil(totalItems / per));
  const ul = document.getElementById('pagination');
  ul.innerHTML = '';

  function pageLi(i, label){
    const li = document.createElement('li');
    li.className = 'page-item' + (i===currentPage ? ' active' : '');
    li.innerHTML = `<a class="page-link" href="#">${label}</a>`;
    li.addEventListener('click', (e)=>{ e.preventDefault(); currentPage = i; refreshTable(); });
    ul.appendChild(li);
  }

  const prev = document.createElement('li');
  prev.className = 'page-item' + (currentPage===1 ? ' disabled' : '');
  prev.innerHTML = `<a class="page-link" href="#">Prev</a>`;
  prev.addEventListener('click', (e)=>{ e.preventDefault(); if(currentPage>1){ currentPage--; refreshTable(); }});
  ul.appendChild(prev);

  const start = Math.max(1, currentPage-2);
  const end = Math.min(pages, start+4);
  for(let i=start;i<=end;i++) pageLi(i,i);

  const next = document.createElement('li');
  next.className = 'page-item' + (currentPage===pages ? ' disabled' : '');
  next.innerHTML = `<a class="page-link" href="#">Next</a>`;
  next.addEventListener('click', (e)=>{ e.preventDefault(); if(currentPage<pages){ currentPage++; refreshTable(); }});
  ul.appendChild(next);
}

function refreshTable(){
  const filtered = applyFilters(data);
  const per = parseInt(document.getElementById('rowsPerPage').value,10);
  renderPagination(filtered.length);
  const start = (currentPage-1) * per;
  const slice = filtered.slice(start, start+per);
  renderTable(slice);
}

function exportCSV(){
  const filtered = applyFilters(data);
  let csv = '\uFEFF' + 'Customer Name,Quotation ID,Sub Total,Tax Total,Total,Date,Expiry,Zone,Tags\r\n';
  for(const r of filtered){
    const safeName = (''+r.name).replace(/"/g,'""');
    const safeId = (''+r.id).replace(/"/g,'""');
    const tags = (r.tags||[]).join(';').replace(/"/g,'""');
    const zone = (r.zone||'').replace(/"/g,'""');
    csv += `"${safeName}","${safeId}",${r.sub},${r.tax},${r.total},"${r.date}","${r.expiry}","${zone}","${tags}"\r\n`;
  }
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'quotations.csv'; document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

document.addEventListener('DOMContentLoaded', function(){

  
  const dateRangeInput = document.getElementById('dateRange');
  const datePopover = document.getElementById('datePopover');
  const startElem = document.getElementById('startDate');
  const endElem = document.getElementById('endDate');
  const dateApply = document.getElementById('dateApply');
  const dateCancel = document.getElementById('dateCancel');

  if(startElem && endElem){
    startElem.value = '2025-04-01';
    endElem.value   = '2026-03-31';
    updateDateText();
  }

  function updateDateText(){
    const s = startElem.value ? new Date(startElem.value) : null;
    const e = endElem.value ? new Date(endElem.value) : null;
    if(!s || !e){ dateRangeInput.value = ''; return; }
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    dateRangeInput.value = `${s.getDate()} ${months[s.getMonth()]} ${s.getFullYear()} - ${e.getDate()} ${months[e.getMonth()]} ${e.getFullYear()}`;
  }

  dateRangeInput.addEventListener('click', (ev)=>{ ev.stopPropagation(); datePopover.style.display = datePopover.style.display==='block' ? 'none' : 'block'; });
  document.addEventListener('click', ()=>{ datePopover.style.display = 'none'; });

  dateApply.addEventListener('click', ()=>{
    updateDateText();
    currentPage = 1;
    refreshTable();
    datePopover.style.display = 'none';
  });
  dateCancel.addEventListener('click', ()=>{ datePopover.style.display = 'none'; });

  document.getElementById('multiFilter').addEventListener('change', ()=>{ currentPage=1; refreshTable(); });
  document.getElementById('zone').addEventListener('change', ()=>{ currentPage=1; refreshTable(); });
  document.getElementById('searchInput').addEventListener('input', ()=>{ currentPage=1; refreshTable(); });
  document.getElementById('rowsPerPage').addEventListener('change', ()=>{ currentPage=1; refreshTable(); });
  document.getElementById('excelBtn').addEventListener('click', exportCSV);

  document.getElementById('newQuote').addEventListener('click', ()=>{
    const modal = new bootstrap.Modal(document.getElementById('newQuoteModal'));
    modal.show();
  });

  
  document.getElementById('newQuoteForm').addEventListener('submit', function(e){
    e.preventDefault();
    const fd = new FormData(this);
    const name = (fd.get('name')||'').trim();
    const qid  = (fd.get('qid')||'').trim();
    const sub  = parseFloat(fd.get('sub')) || 0;
    const tax  = parseFloat(fd.get('tax')) || 0;
    const dateRaw = fd.get('date');
    const expiryRaw = fd.get('expiry');
    const date = dateRaw ? formatInputDate(dateRaw) : '';
    const expiry = expiryRaw ? formatInputDate(expiryRaw) : '';
    const zone = fd.get('zone') || '';
    const tags = (fd.get('tags') || '').split(',').map(s=>s.trim()).filter(Boolean);
    const total = sub + tax;

    
    const idx = data.findIndex(r => (''+r.id).toLowerCase() === qid.toLowerCase() && (''+r.name).toLowerCase() === name.toLowerCase());
    if(idx >= 0){
      data[idx].sub = sub;
      data[idx].tax = tax;
      data[idx].total = total;
      data[idx].date = date;
      data[idx].expiry = expiry;
      data[idx].zone = zone;
      data[idx].tags = tags;
    } else {
     
      const newRow = { name, id: qid, sub, tax, total, date, expiry, tags, zone };
      data.unshift(newRow);
    }
    const modalEl = document.getElementById('newQuoteModal');
    const modalObj = bootstrap.Modal.getInstance(modalEl);
    if(modalObj) modalObj.hide();
    this.reset();
    currentPage = 1;
    refreshTable();
  });
  refreshTable();
});

function formatInputDate(s){
  if(!s) return '';
  const d = new Date(s);
  const dd = String(d.getDate()).padStart(2,'0');
  const mm = String(d.getMonth()+1).padStart(2,'0');
  const yyyy = d.getFullYear();
  return dd + '/' + mm + '/' + yyyy;
}
