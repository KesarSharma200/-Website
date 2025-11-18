/* ---------- STORAGE KEYS & SAMPLE DATA ---------- */
const PROD_KEY = 'sh_prod_v2';
const CUST_KEY = 'sh_cust_v2';
const INV_KEY  = 'sh_invoices_v2';
const NEXT_KEY = 'sh_next_v2';

const sampleProducts = {
  "Plastic Mudguard": { part:"PMG-101", hsn:"3926", rate:250 },
  "Rubber Grip Set": { part:"RGS-204", hsn:"4016", rate:150 },
  "Headlight Cover": { part:"HLC-305", hsn:"3926", rate:300 },
  "Footrest Rubber": { part:"FRB-402", hsn:"4016", rate:80 },
  "Number Plate Frame": { part:"NPF-550", hsn:"3926", rate:120 }
};
const sampleCustomers = {
  "A1 Motors": { addr:"Pune, Maharashtra", gst:"27A1M1234Z5" },
  "Hero Service Center": { addr:"Mumbai, Maharashtra", gst:"27HSC5678K9" },
  "Bajaj Auto Parts": { addr:"Nashik, Maharashtra", gst:"27BAJ9876L1" },
  "TVS Spares": { addr:"Aurangabad, Maharashtra", gst:"27TVS5432M7" },
  "Royal Motors": { addr:"Nagpur, Maharashtra", gst:"27ROY3211R5" }
};

function get(key, fallback){ try{ const v = localStorage.getItem(key); return v? JSON.parse(v): fallback;}catch(e){return fallback;} }
function set(key,val){ localStorage.setItem(key, JSON.stringify(val)); }

/* bootstrap defaults */
if(!get(PROD_KEY)) set(PROD_KEY, sampleProducts);
if(!get(CUST_KEY)) set(CUST_KEY, sampleCustomers);
if(!get(NEXT_KEY)) set(NEXT_KEY, 1);
if(!get(INV_KEY)) set(INV_KEY, []);

/* UI refs */
const itemsTbody = document.querySelector('#itemsTable tbody');
const billSelect = document.getElementById('billSelect');
const shipSelect = document.getElementById('shipSelect');
const invoiceNoField = document.getElementById('invoiceNoField');
const invoiceDate = document.getElementById('invoiceDate');

/* populate selects and lists */
function populateCustomerSelects(){
  const cust = get(CUST_KEY, {});
  billSelect.innerHTML = '<option value="">-- Choose Customer --</option>';
  shipSelect.innerHTML = '<option value="">-- Choose Customer --</option>';
  const clist = document.getElementById('customerList'); clist.innerHTML = '';
  Object.keys(cust).forEach(name=>{
    const o = document.createElement('option'); o.value=name; o.textContent=name; billSelect.appendChild(o);
    const s = document.createElement('option'); s.value=name; s.textContent=name; shipSelect.appendChild(s);

    // manage list item
    const div = document.createElement('div'); div.className='invoice-item';
    div.innerHTML = `<div><strong>${name}</strong><div class="small">${cust[name].addr}</div></div>
      <div style="display:flex;gap:6px">
        <button class="smallbtn" onclick="editCustomer('${escapeJs(name)}')">Edit</button>
        <button class="smallbtn" onclick="deleteCustomer('${escapeJs(name)}')">Del</button>
      </div>`;
    clist.appendChild(div);
  });
}

function populateProductListUI(){
  const prods = get(PROD_KEY, {});
  const plist = document.getElementById('productList'); plist.innerHTML = '';
  Object.keys(prods).forEach(name=>{
    const p = prods[name];
    const div = document.createElement('div'); div.className='invoice-item';
    div.innerHTML = `<div><strong>${name}</strong><div class="small">Part: ${p.part} • HSN: ${p.hsn} • ₹${p.rate}</div></div>
      <div style="display:flex;gap:6px">
        <button class="smallbtn" onclick="editProduct('${escapeJs(name)}')">Edit</button>
        <button class="smallbtn" onclick="deleteProduct('${escapeJs(name)}')">Del</button>
      </div>`;
    plist.appendChild(div);
  });
}

/* helper to populate options on a select row */
function populateProductOptions(select){
  const prods = get(PROD_KEY, {});
  select.innerHTML = '<option value="">-- Select Material --</option>';
  Object.keys(prods).forEach(k=>{
    const o = document.createElement('option'); o.value=k; o.textContent=k; select.appendChild(o);
  });
}

/* add an item row */
function addRow(){
  const rowIdx = itemsTbody.rows.length + 1;
  const tr = document.createElement('tr');
  tr.innerHTML = `<td>${rowIdx}</td>
    <td><select class="prodSel"></select></td>
    <td class="part"></td>
    <td class="hsn"></td>
    <td><input type="number" class="nos" value="0" min="0"></td>
    <td><input type="number" class="qty" value="1" min="0"></td>
    <td class="rate"></td>
    <td class="amount">0.00</td>
    <td class="row-actions"><button onclick="removeRow(this)">Del</button></td>`;
  itemsTbody.appendChild(tr);
  const sel = tr.querySelector('.prodSel');
  populateProductOptions(sel);
  sel.onchange = ()=> onProductSelect(sel);
  tr.querySelector('.qty').oninput = ()=> recalcRow(tr.querySelector('.qty'));
  tr.querySelector('.nos').oninput = ()=> recalcRow(tr.querySelector('.nos'));
}

/* when product selected */
function onProductSelect(sel){
  const name = sel.value;
  const prods = get(PROD_KEY, {});
  const p = prods[name];
  const tr = sel.closest('tr');
  if(p){
    tr.querySelector('.part').textContent = p.part;
    tr.querySelector('.hsn').textContent = p.hsn;
    tr.querySelector('.rate').textContent = Number(p.rate).toFixed(2);
    if(!tr.querySelector('.qty').value) tr.querySelector('.qty').value = 1;
    recalcRow(tr.querySelector('.qty'));
  } else {
    tr.querySelector('.part').textContent = ''; tr.querySelector('.hsn').textContent = ''; tr.querySelector('.rate').textContent = '';
    tr.querySelector('.amount').textContent = '0.00'; recalcTotals();
  }
}

/* row calculations */
function recalcRow(el){
  const tr = el.closest('tr');
  const rate = parseFloat(tr.querySelector('.rate').textContent) || 0;
  const qty = parseFloat(tr.querySelector('.qty').value) || 0;
  const amount = rate * qty;
  tr.querySelector('.amount').textContent = amount.toFixed(2);
  recalcTotals();
}
function removeRow(btn){ btn.closest('tr').remove(); Array.from(itemsTbody.rows).forEach((r,i)=> r.cells[0].textContent = i+1); recalcTotals(); }

/* totals */
function recalcTotals(){
  let subtotal = 0;
  Array.from(itemsTbody.rows).forEach(r=>{
    subtotal += parseFloat(r.querySelector('.amount').textContent) || 0;
  });
  const cgst = subtotal * 0.09;
  const sgst = subtotal * 0.09;
  const totalTax = cgst + sgst;
  const totalAfter = subtotal + totalTax;
  document.getElementById('totalBefore').textContent = '₹ ' + subtotal.toFixed(2);
  document.getElementById('cgst').textContent = '₹ ' + cgst.toFixed(2);
  document.getElementById('sgst').textContent = '₹ ' + sgst.toFixed(2);
  document.getElementById('totalTax').textContent = '₹ ' + totalTax.toFixed(2);
  document.getElementById('totalAfter').textContent = '₹ ' + totalAfter.toFixed(2);
  document.getElementById('wordsBox').textContent = numberToWords(Math.round(totalAfter));
}

/* number to words (Indian) */
function numberToWords(num){
  if(!num) return 'Zero Rupees Only';
  const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  function two(n){ if(n<20) return a[n]; const t=Math.floor(n/10); return b[t] + (n%10? ' ' + a[n%10] : ''); }
  function three(n){ let h=Math.floor(n/100); let rem=n%100; return (h? a[h] + ' Hundred' + (rem? ' and ' : '') : '') + (rem? two(rem):''); }
  let out=''; const crore=Math.floor(num/10000000); num%=10000000; const lakh=Math.floor(num/100000); num%=100000; const thousand=Math.floor(num/1000); num%=1000;
  if(crore) out += three(crore) + ' Crore ';
  if(lakh) out += three(lakh) + ' Lakh ';
  if(thousand) out += three(thousand) + ' Thousand ';
  if(num) out += three(num);
  return out.trim() + ' Rupees Only';
}

/* invoice number */
function nextInvoiceNo(){
  let n = parseInt(localStorage.getItem(NEXT_KEY) || '1',10);
  localStorage.setItem(NEXT_KEY, String(n+1));
  return 'INV' + String(n).padStart(3,'0');
}

/* save invoice */
function saveInvoice(){
  const id = invoiceNoField.textContent || nextInvoiceNo();
  invoiceNoField.textContent = id;
  const inv = {
    id,
    date: document.getElementById('invoiceDate').value || new Date().toISOString().slice(0,10),
    transport: document.getElementById('transportModeInput').value || '',
    vehicle: document.getElementById('vehicleNo').value || '',
    billTo: billSelect.value || '',
    shipTo: shipSelect.value || '',
    items: Array.from(itemsTbody.rows).map(r=>({
      desc: r.querySelector('.prodSel').value || '',
      part: r.querySelector('.part').textContent || '',
      hsn: r.querySelector('.hsn').textContent || '',
      nos: r.querySelector('.nos').value || 0,
      qty: r.querySelector('.qty').value || 0,
      rate: parseFloat(r.querySelector('.rate').textContent) || 0,
      amount: parseFloat(r.querySelector('.amount').textContent) || 0
    })),
    subtotal: parseFloat(document.getElementById('totalBefore').textContent.replace(/[^0-9.-]/g,'')) || 0,
    cgst: parseFloat(document.getElementById('cgst').textContent.replace(/[^0-9.-]/g,'')) || 0,
    sgst: parseFloat(document.getElementById('sgst').textContent.replace(/[^0-9.-]/g,'')) || 0,
    grandTotal: parseFloat(document.getElementById('totalAfter').textContent.replace(/[^0-9.-]/g,'')) || 0
  };
  const all = get(INV_KEY, []); all.unshift(inv); set(INV_KEY, all);
  alert('Invoice saved: ' + id);
  loadInvoiceList();
}

/* invoice history */
function loadInvoiceList(){
  const list = get(INV_KEY, []);
  const container = document.getElementById('invoiceList'); container.innerHTML = '';
  if(!list.length){ container.innerHTML = '<div class="small">No saved invoices</div>'; return; }
  list.forEach((inv, idx)=>{
    const row = document.createElement('div'); row.className='invoice-item';
    row.innerHTML = `<div><strong>${inv.id}</strong><div class="small">${inv.date} • ${inv.billTo}</div></div>
      <div style="display:flex;gap:6px">
        <button class="smallbtn" onclick="loadInvoice(${idx})">Load</button>
        <button class="smallbtn" onclick="downloadSaved(${idx})">PDF</button>
        <button class="smallbtn" onclick="deleteInvoice(${idx})">Del</button>
      </div>`;
    container.appendChild(row);
  });
}

/* load saved invoice */
function loadInvoice(idx){
  const list = get(INV_KEY, []); const inv = list[idx]; if(!inv) return alert('Not found');
  invoiceNoField.textContent = inv.id; document.getElementById('invoiceDate').value = inv.date;
  document.getElementById('transportModeInput').value = inv.transport || ''; document.getElementById('vehicleNo').value = inv.vehicle || '';
  billSelect.value = inv.billTo || ''; onBillChange();
  shipSelect.value = inv.shipTo || ''; onShipChange();
  itemsTbody.innerHTML = '';
  inv.items.forEach(it=>{
    addRow();
    const row = itemsTbody.rows[itemsTbody.rows.length-1];
    const sel = row.querySelector('.prodSel');
    // select product if exists
    for(let i=0;i<sel.options.length;i++){ if(sel.options[i].value === it.desc){ sel.selectedIndex = i; break; } }
    onProductSelect(sel);
    row.querySelector('.nos').value = it.nos; row.querySelector('.qty').value = it.qty; recalcRow(row.querySelector('.qty'));
  });
  recalcTotals();
}

/* delete saved invoice */
function deleteInvoice(idx){ if(!confirm('Delete invoice?')) return; const arr = get(INV_KEY, []); arr.splice(idx,1); set(INV_KEY, arr); loadInvoiceList(); }
function clearInvoices(){ if(!confirm('Clear all saved invoices?')) return; set(INV_KEY, []); loadInvoiceList(); }

/* download current invoice */
async function downloadPDF(){
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF('p','pt','a4');
  const el = document.getElementById('invoiceCard');
  await pdf.html(el, { callback: p=> p.save((invoiceNoField.textContent||'invoice') + '.pdf'), x:10,y:10, html2canvas:{scale:1.2} });
}

/* download saved invoice as PDF */
async function downloadSaved(idx){
  const list = get(INV_KEY, []); const inv = list[idx];
  if(!inv) return alert('Not found');
  const temp = document.createElement('div'); temp.style.width='800px'; temp.style.padding='14px';
  temp.innerHTML = printable(inv); document.body.appendChild(temp);
  const { jsPDF } = window.jspdf; const pdf = new jsPDF('p','pt','a4');
  await pdf.html(temp, { callback: p=> { p.save(inv.id + '.pdf'); temp.remove(); }, x:10,y:10, html2canvas:{scale:1.2} });
}

/* printable builder */
function printable(inv){
  const customers = get(CUST_KEY, {});
  const bill = customers[inv.billTo] || {addr:'', gst:''};
  const rows = inv.items.map((it,i)=>`<tr><td style="border:1px solid #ddd;padding:6px;text-align:center">${i+1}</td>
    <td style="border:1px solid #ddd;padding:6px">${it.desc}</td>
    <td style="border:1px solid #ddd;padding:6px;text-align:center">${it.part}</td>
    <td style="border:1px solid #ddd;padding:6px;text-align:center">${it.hsn}</td>
    <td style="border:1px solid #ddd;padding:6px;text-align:center">${it.nos}</td>
    <td style="border:1px solid #ddd;padding:6px;text-align:center">${it.qty}</td>
    <td style="border:1px solid #ddd;padding:6px;text-align:center">${Number(it.rate).toFixed(2)}</td>
    <td style="border:1px solid #ddd;padding:6px;text-align:center">${Number(it.amount).toFixed(2)}</td></tr>`).join('');
  return `<div style="font-family:Arial;">
    <div style="border-bottom:6px solid ${'#b30000'};padding-bottom:8px;margin-bottom:8px">
      <h2 style="color:${'#b30000'};margin:0">SHUBHAM ENTERPRISES</h2><div style="font-size:12px">Manufacturers of Plastic & Rubber Bike Parts</div>
    </div>
    <div style="display:flex;justify-content:space-between;margin-bottom:10px">
      <div><b>Invoice No:</b> ${inv.id}<br/><b>Date:</b> ${inv.date}</div>
      <div><b>Bill To:</b> ${inv.billTo}<br/><small>${bill.addr||''}</small></div>
    </div>
    <table style="width:100%;border-collapse:collapse"><thead><tr>
      <th style="border:1px solid #ddd;padding:6px">S.No</th><th style="border:1px solid #ddd;padding:6px">Description</th>
      <th style="border:1px solid #ddd;padding:6px">Part No</th><th style="border:1px solid #ddd;padding:6px">HSN</th>
      <th style="border:1px solid #ddd;padding:6px">Nos</th><th style="border:1px solid #ddd;padding:6px">Qty</th>
      <th style="border:1px solid #ddd;padding:6px">Rate</th><th style="border:1px solid #ddd;padding:6px">Amount</th></tr></thead><tbody>${rows}</tbody></table>
    <div style="text-align:right;margin-top:10px"><div><b>Subtotal:</b> ₹ ${inv.subtotal.toFixed(2)}</div>
    <div><b>CGST 9%:</b> ₹ ${inv.cgst.toFixed(2)}</div><div><b>SGST 9%:</b> ₹ ${inv.sgst.toFixed(2)}</div>
    <div style="font-size:18px"><b>Total:</b> ₹ ${inv.grandTotal.toFixed(2)}</div></div></div>`;
}

/* ---------- Manage Data (add/edit/delete) ---------- */
function escapeJs(s){ return (s+"").replace(/'/g,"\\'"); }

/* Customers */
function addOrUpdateCustomer(){
  const name = document.getElementById('custName').value.trim();
  const addr = document.getElementById('custAddr').value.trim();
  const gst = document.getElementById('custGst').value.trim();
  if(!name){ alert('Enter name'); return; }
  const customers = get(CUST_KEY, {});
  customers[name] = { addr, gst };
  set(CUST_KEY, customers); populateCustomerSelects(); clearCustomerForm(); alert('Customer saved');
}
function clearCustomerForm(){ document.getElementById('custName').value=''; document.getElementById('custAddr').value=''; document.getElementById('custGst').value=''; }
function editCustomer(name){
  const customers = get(CUST_KEY, {});
  if(!customers[name]) return;
  document.getElementById('custName').value = name;
  document.getElementById('custAddr').value = customers[name].addr;
  document.getElementById('custGst').value = customers[name].gst;
}
function deleteCustomer(name){
  if(!confirm('Delete customer?')) return;
  const customers = get(CUST_KEY, {}); delete customers[name]; set(CUST_KEY, customers);
  populateCustomerSelects(); populateProductListUI();
}

/* Products */
function addOrUpdateProduct(){
  const name = document.getElementById('prodName').value.trim();
  const part = document.getElementById('prodPart').value.trim();
  const hsn = document.getElementById('prodHsn').value.trim();
  const rate = parseFloat(document.getElementById('prodRate').value) || 0;
  if(!name){ alert('Enter product name'); return; }
  const prods = get(PROD_KEY, {});
  prods[name] = { part, hsn, rate };
  set(PROD_KEY, prods); populateProductListUI(); clearProductForm(); alert('Product saved');
}
function clearProductForm(){ document.getElementById('prodName').value=''; document.getElementById('prodPart').value=''; document.getElementById('prodHsn').value=''; document.getElementById('prodRate').value=''; }
function editProduct(name){
  const prods = get(PROD_KEY, {});
  if(!prods[name]) return;
  document.getElementById('prodName').value = name;
  document.getElementById('prodPart').value = prods[name].part;
  document.getElementById('prodHsn').value = prods[name].hsn;
  document.getElementById('prodRate').value = prods[name].rate;
}
function deleteProduct(name){
  if(!confirm('Delete product?')) return;
  const prods = get(PROD_KEY, {}); delete prods[name]; set(PROD_KEY, prods);
  populateProductListUI();
}

/* bill/ship handlers */
function onBillChange(){
  const c = get(CUST_KEY, {}); const name = billSelect.value;
  if(c[name]){ document.getElementById('billName').textContent=name; document.getElementById('billAddress').value=c[name].addr; document.getElementById('billGst').textContent=c[name].gst; document.getElementById('gstLeft').textContent=c[name].gst; } else { document.getElementById('billName').textContent=''; document.getElementById('billAddress').value=''; document.getElementById('billGst').textContent=''; document.getElementById('gstLeft').textContent=''; }
  shipSelect.value = name; onShipChange();
}
function onShipChange(){
  const c = get(CUST_KEY, {}); const name = shipSelect.value;
  if(c[name]){ document.getElementById('shipName').textContent=name; document.getElementById('shipAddress').value=c[name].addr; document.getElementById('gstRight').textContent=c[name].gst; } else { document.getElementById('shipName').textContent=''; document.getElementById('shipAddress').value=''; document.getElementById('gstRight').textContent=''; }
}

/* reset form */
function resetForm(){
  document.getElementById('invoiceNoField').textContent = '';
  document.getElementById('invoiceDate').value = new Date().toISOString().slice(0,10);
  document.getElementById('transportModeInput').value = ''; document.getElementById('vehicleNo').value=''; document.getElementById('billSelect').value=''; onBillChange();
  document.getElementById('shipSelect').value=''; onShipChange();
  itemsTbody.innerHTML = ''; addRow(); recalcTotals();
}

/* init */
function init(){
  populateCustomerSelects(); populateProductListUI(); loadInvoiceList();
  const next = parseInt(localStorage.getItem(NEXT_KEY) || '1',10);
  document.getElementById('invoiceNoField').textContent = 'INV' + String(next).padStart(3,'0');
  document.getElementById('invoiceDate').value = new Date().toISOString().slice(0,10);
  addRow(); recalcTotals();
}
init();
