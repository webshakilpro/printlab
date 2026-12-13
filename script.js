/* PrintLab — static demo build. Cart, designs and orders are stored in this browser only (localStorage). No real payment or accounts. */
const DEFAULT_CONFIG = {
  printing: 3, large: 2, back: 3,
  products: [
    { id:'tee', name:'Custom T-Shirt', cat:'apparel', price:10, type:'tee', colors:['#111827','#ffffff','#2563eb','#dc2626','#f59e0b'], sizes:['S','M','L','XL','XXL'], tag:'Best seller' },
    { id:'mug', name:'Custom Mug', cat:'drinkware', price:8, type:'mug', colors:['#ffffff','#111827','#2563eb','#dc2626'], sizes:['One Size'], tag:'Gift favourite' },
    { id:'hoodie', name:'Custom Hoodie', cat:'apparel', price:25, type:'hoodie', colors:['#111827','#6b7280','#2563eb','#7c3aed'], sizes:['S','M','L','XL','XXL'], tag:'Cozy print' },
    { id:'jersey', name:'Custom Jersey', cat:'apparel', price:18, type:'jersey', colors:['#dc2626','#2563eb','#16a34a','#111827','#ffffff'], sizes:['S','M','L','XL','XXL'], tag:'Team ready' },
    { id:'plate', name:'Custom Plate', cat:'home', price:12, type:'plate', colors:['#ffffff','#fde68a','#dbeafe'], sizes:['One Size'], tag:'New' },
    { id:'sweatshirt', name:'Custom Sweatshirt', cat:'apparel', price:22, type:'sweatshirt', colors:['#111827','#6b7280','#f59e0b','#ffffff'], sizes:['S','M','L','XL','XXL'], tag:'' },
    { id:'tote', name:'Custom Tote Bag', cat:'accessories', price:9, type:'tote', colors:['#f5f5f4','#111827','#2563eb'], sizes:['One Size'], tag:'' }
  ]
};
const store = {
  get(k, fb){ try{ const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; }catch(e){ return fb; } },
  set(k, v){ localStorage.setItem(k, JSON.stringify(v)); }
};
let config = store.get('printlab_config', DEFAULT_CONFIG);
if (!config || !config.products) config = DEFAULT_CONFIG;
let cart = store.get('printlab_cart', []);
let coupon = null;
let currentCat = 'all', currentSearch = '';
let currentProduct = config.products[0], currentColor = currentProduct.colors[0], currentView = 'front';
const sideData = { front: null, back: null };
let canvas = null, editingCartId = null;

const $ = s => document.querySelector(s);
const money = n => '$' + (Math.round(n*100)/100).toFixed(2);

function productSVG(type, color, view){
  const back = view === 'back';
  const shapes = {
    tee: `<path d="M70 30 L40 45 L20 85 L45 98 L52 82 L52 175 L148 175 L148 82 L155 98 L180 85 L160 45 L130 30 Q100 52 70 30Z" fill="${color}" stroke="#cbd5e1"/>${back?'':`<path d="M88 32 Q100 46 112 32" fill="none" stroke="#cbd5e1"/>`}`,
    mug: `<rect x="62" y="55" width="76" height="110" rx="10" fill="${color}" stroke="#cbd5e1"/><path d="M138 75 q26 6 0 50" fill="none" stroke="${color}" stroke-width="12"/><path d="M138 75 q26 6 0 50" fill="none" stroke="#cbd5e1" stroke-width="12" stroke-dasharray="0" opacity=".35"/>${back?'':`<ellipse cx="100" cy="60" rx="38" ry="8" fill="#e5e7eb"/>`}`,
    hoodie: `<path d="M72 38 Q100 18 128 38 L158 55 L178 92 L152 104 L148 88 L148 178 L52 178 L52 88 L48 104 L22 92 L42 55Z" fill="${color}" stroke="#cbd5e1"/>${back?'':`<path d="M74 44 Q100 64 126 44" fill="none" stroke="#cbd5e1"/><rect x="72" y="140" width="56" height="26" rx="8" fill="none" stroke="#cbd5e1"/>`}`,
    jersey: `<path d="M70 30 L40 45 L20 85 L45 98 L52 82 L52 175 L148 175 L148 82 L155 98 L180 85 L160 45 L130 30 Q100 58 70 30Z" fill="${color}" stroke="#cbd5e1"/><path d="M52 82 L148 82" stroke="#ffffff" stroke-width="6" opacity=".7"/>${back?'':`<text x="100" y="120" text-anchor="middle" font-size="26" font-weight="800" fill="#ffffff" opacity=".85">10</text>`}`,
    plate: `<circle cx="100" cy="105" r="72" fill="${color}" stroke="#cbd5e1" stroke-width="3"/><circle cx="100" cy="105" r="48" fill="none" stroke="#cbd5e1"/>`,
    sweatshirt: `<path d="M66 34 L34 52 L18 118 L44 126 L50 104 L50 176 L150 176 L150 104 L156 126 L182 118 L166 52 L134 34 Q100 54 66 34Z" fill="${color}" stroke="#cbd5e1"/>${back?'':`<path d="M86 36 Q100 48 114 36" fill="none" stroke="#cbd5e1"/>`}`,
    tote: `<path d="M62 70 L138 70 L150 178 L50 178Z" fill="${color}" stroke="#cbd5e1"/><path d="M78 70 Q78 34 100 34 Q122 34 122 70" fill="none" stroke="#94a3b8" stroke-width="7"/>`
  };
  return `<svg class="product" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${shapes[type]||shapes.tee}</svg>`;
}
function renderMock(){ $('#productSvg').innerHTML = productSVG(currentProduct.type, currentColor, currentView); }

/* ---------- Shop ---------- */
function productCard(p){
  const badge = p.tag ? `<span class="badge">${p.tag}</span>` : '';
  return `<article class="card" data-name="${p.name.toLowerCase()}">
    <div class="thumb">${productSVG(p.type, p.colors[0], 'front')}</div>
    <div class="body"><h3>${p.name}</h3><div>${badge}</div>
    <p class="price">${money(p.price)} <small>from · + printing from ${money(config.printing)}</small></p>
    <div class="swatches">${p.colors.map(c=>`<span class="sw" style="background:${c}" title="${c}"></span>`).join('')}</div>
    <div class="row"><button class="btn small" data-customize="${p.id}">Customize</button><button class="btn ghost small" data-quickadd="${p.id}">Add to Cart</button></div></div></article>`;
}
function renderShop(){
  const list = config.products.filter(p => (currentCat==='all'||p.cat===currentCat) && p.name.toLowerCase().includes(currentSearch));
  $('#productGrid').innerHTML = list.map(productCard).join('') || '<p>No products match your search.</p>';
  $('#featuredGrid').innerHTML = config.products.slice(0,4).map(productCard).join('');
}
document.addEventListener('click', e=>{
  const c = e.target.closest('[data-customize]'), q = e.target.closest('[data-quickadd]');
  if (c){ selectProduct(c.dataset.customize); document.getElementById('designer').scrollIntoView({behavior:'smooth'}); }
  if (q){ const p = config.products.find(x=>x.id===q.dataset.quickadd); addToCart({product:p, color:p.colors[0], size:p.sizes[0], qty:1, front:null, back:null, preview:'', breakdown: priceFor(null, null, p, 1)}); openCart(); }
});
$('#catChips').addEventListener('click', e=>{ const b=e.target.closest('.chip'); if(!b) return; document.querySelectorAll('#catChips .chip').forEach(x=>x.classList.remove('active')); b.classList.add('active'); currentCat=b.dataset.cat; renderShop(); });
$('#searchBox').addEventListener('input', e=>{ currentSearch=e.target.value.toLowerCase(); renderShop(); });

/* ---------- Designer ---------- */
function selectProduct(id){
  currentProduct = config.products.find(p=>p.id===id) || config.products[0];
  currentColor = currentProduct.colors[0];
  sideData.front = null; sideData.back = null;
  if (canvas){ canvas.clear(); }
  buildDesignerControls(); renderMock(); updatePrice();
}
function buildDesignerControls(){
  $('#dProduct').innerHTML = config.products.map(p=>`<option value="${p.id}" ${p.id===currentProduct.id?'selected':''}>${p.name} — ${money(p.price)}</option>`).join('');
  $('#dColors').innerHTML = currentProduct.colors.map(c=>`<span class="sw ${c===currentColor?'active':''}" data-color="${c}" style="background:${c}"></span>`).join('');
  $('#dSize').innerHTML = currentProduct.sizes.map(s=>`<option>${s}</option>`).join('');
}
$('#dProduct').addEventListener('change', e=> selectProduct(e.target.value));
$('#dColors').addEventListener('click', e=>{ const s=e.target.closest('.sw'); if(!s) return; currentColor=s.dataset.color; document.querySelectorAll('#dColors .sw').forEach(x=>x.classList.toggle('active', x===s)); renderMock(); });
document.querySelectorAll('.viewtabs button').forEach(b=> b.addEventListener('click', ()=>{
  document.querySelectorAll('.viewtabs button').forEach(x=>x.classList.remove('active')); b.classList.add('active');
  saveSide(currentView); currentView = b.dataset.view; renderMock();
  if (canvas){ canvas.clear(); const saved = sideData[currentView]; if (saved) canvas.loadFromJSON(saved, ()=>canvas.renderAll()); }
  updatePrice();
}));
function saveSide(view){ if (canvas) sideData[view] = JSON.stringify(canvas.toJSON()); }
function selectedObj(){ return canvas ? canvas.getActiveObject() : null; }

function initCanvas(){
  if (typeof fabric === 'undefined'){ $('#fabricStatus').textContent = 'Designer library failed to load — please check your connection and refresh.'; return; }
  canvas = new fabric.Canvas('designCanvas', { preserveObjectStacking:true });
  canvas.on('object:added', updatePrice); canvas.on('object:removed', updatePrice);
  canvas.on('object:modified', updatePrice); canvas.on('selection:created', syncSelection); canvas.on('selection:updated', syncSelection); canvas.on('selection:cleared', ()=>{ $('#rotRange').value=0; });
  $('#fabricStatus').textContent = '';
}
function syncSelection(){
  const o = selectedObj(); if (!o) return;
  $('#rotRange').value = Math.round(o.angle||0);
  $('#scaleRange').value = Math.round((o.scaleX||1)*100);
}
$('#scaleRange').addEventListener('input', e=>{ const o=selectedObj(); if(!o) return; const s=e.target.value/100; o.scale(s); canvas.renderAll(); updatePrice(); });
$('#rotRange').addEventListener('input', e=>{ const o=selectedObj(); if(!o) return; o.rotate(+e.target.value); canvas.renderAll(); });
$('#dupBtn').addEventListener('click', ()=>{ const o=selectedObj(); if(!o) return; o.clone(c=>{ c.set({left:c.left+20, top:c.top+20}); canvas.add(c); canvas.setActiveObject(c); canvas.renderAll(); updatePrice(); }); });
$('#fwdBtn').addEventListener('click', ()=>{ const o=selectedObj(); if(o){ o.bringForward(); canvas.renderAll(); } });
$('#delBtn').addEventListener('click', ()=>{ const o=selectedObj(); if(o){ canvas.remove(o); canvas.renderAll(); updatePrice(); } });
$('#clearBtn').addEventListener('click', ()=>{ if(canvas){ canvas.clear(); updatePrice(); } });

/* Templates */
const TEMPLATES = [
  { label:'“Dream Big”', run(){ addText('Dream Big', 40, '#111827', 'Impact'); } },
  { label:'“Stay Wild”', run(){ addText('Stay Wild', 38, '#dc2626', 'Georgia'); } },
  { label:'PrintLab logo text', run(){ addText('PrintLab', 42, '#ff5a1f', 'Arial'); } },
  { label:'★ Star sticker', run(){ addStar(); } },
  { label:'♥ Heart sticker', run(){ addHeart(); } },
  { label:'● Badge circle', run(){ const c=new fabric.Circle({radius:46, fill:'#2563eb', left:130, top:95}); canvas.add(c); canvas.setActiveObject(c); canvas.renderAll(); updatePrice(); } },
  { label:'“Hello, 2026”', run(){ addText('Hello, 2026', 34, '#16a34a', 'Courier New'); } },
  { label:'Smiley', run(){ addSmiley(); } }
];
$('#tplBtns').innerHTML = TEMPLATES.map((t,i)=>`<button data-tpl="${i}">${t.label}</button>`).join('');
$('#tplBtns').addEventListener('click', e=>{ const b=e.target.closest('[data-tpl]'); if(b && canvas) TEMPLATES[+b.dataset.tpl].run(); });
function addText(text, size, color, font){
  if(!canvas) return;
  const t = new fabric.Text(text, { left:70, top:110, fontSize:size||36, fill:color||'#111827', fontFamily:font||'Arial', fontWeight:'bold' });
  canvas.add(t); canvas.setActiveObject(t); canvas.renderAll(); updatePrice();
}
function addStar(){
  const pts=[]; for(let i=0;i<10;i++){ const r=i%2?22:50, a=-Math.PI/2 + i*Math.PI/5; pts.push({x:180+ r*Math.cos(a), y:150 + r*Math.sin(a)}); }
  const s = new fabric.Polygon(pts, { fill:'#f59e0b', left:130, top:100 }); canvas.add(s); canvas.setActiveObject(s); canvas.renderAll(); updatePrice();
}
function addHeart(){
  const p = new fabric.Path('M 180 230 C 120 170 90 120 120 85 C 140 62 168 68 180 92 C 192 68 220 62 240 85 C 270 120 240 170 180 230 Z', { fill:'#dc2626', left:110, top:80, scaleX:.55, scaleY:.55 });
  canvas.add(p); canvas.setActiveObject(p); canvas.renderAll(); updatePrice();
}
function addSmiley(){
  const g = new fabric.Group([
    new fabric.Circle({radius:48, fill:'#facc15'}),
    new fabric.Circle({radius:7, fill:'#111827', left:-22, top:-16}),
    new fabric.Circle({radius:7, fill:'#111827', left:8, top:-16}),
    new fabric.Path('M -24 12 Q 0 34 24 12', {stroke:'#111827', strokeWidth:5, fill:''})
  ], {left:130, top:100});
  canvas.add(g); canvas.setActiveObject(g); canvas.renderAll(); updatePrice();
}
$('#addTextBtn').addEventListener('click', ()=> addText($('#textInput').value.trim()||'Your Text', +$('#textSize').value||36, $('#textColor').value, $('#fontSelect').value));
$('#uploadInput').addEventListener('change', e=>{
  const f = e.target.files[0]; if(!f || !canvas) return;
  if (!/^(image\/png|image\/jpeg|image\/svg\+xml)$/.test(f.type)){ alert('Please upload a PNG, JPG or SVG file.'); return; }
  if (f.size > 5*1024*1024){ alert('File is too large — max 5 MB.'); return; }
  const reader = new FileReader();
  reader.onload = ()=>{
    if (f.type === 'image/svg+xml'){
      fabric.loadSVGFromString(reader.result, (objects, options)=>{ const g = fabric.util.groupSVGElements(objects, options); g.scaleToWidth(200); g.set({left:80, top:60}); canvas.add(g); canvas.setActiveObject(g); canvas.renderAll(); updatePrice(); });
    } else {
      fabric.Image.fromURL(reader.result, img=>{ img.scaleToWidth(200); img.set({left:80, top:60}); canvas.add(img); canvas.setActiveObject(img); canvas.renderAll(); updatePrice(); });
    }
  };
  reader.readAsDataURL(f); e.target.value='';
});

/* ---------- Pricing ---------- */
function sideHasDesign(json){ if(!json) return false; try{ return (JSON.parse(json).objects||[]).length>0; }catch(e){ return false; } }
function sideIsLarge(json){
  if(!json) return false;
  try{ const objs = JSON.parse(json).objects||[]; return objs.some(o=>{ const w=(o.width||0)*(o.scaleX||1), h=(o.height||0)*(o.scaleY||1); return (w*h) > (360*300*0.45); }); }catch(e){ return false; }
}
function priceFor(frontJSON, backJSON, product, qty){
  const front = sideHasDesign(frontJSON), back = sideHasDesign(backJSON);
  const printing = (front||back) ? config.printing : 0;
  const large = (sideIsLarge(frontJSON)||sideIsLarge(backJSON)) ? config.large : 0;
  const backCharge = back ? config.back : 0;
  const unit = product.price + printing + large + backCharge;
  const discRate = qty>=5 ? .10 : qty>=3 ? .05 : 0;
  return { qty, unit, printing, large, backCharge, discRate, total: unit*qty*(1-discRate) };
}
function calcPrice(){
  saveSide(currentView);
  const qty = Math.max(1, +$('#qtyInput').value||1);
  return priceFor(sideData.front, sideData.back, currentProduct, qty);
}
function updatePrice(){
  const p = calcPrice();
  $('#priceBox').innerHTML = `
    <div class="line"><span>Base — ${currentProduct.name}</span><span>${money(currentProduct.price)}</span></div>
    <div class="line"><span>Printing ${p.printing? '': '(no design yet)'}</span><span>${money(p.printing)}</span></div>
    <div class="line"><span>Large design</span><span>${money(p.large)}</span></div>
    <div class="line"><span>Back-side printing</span><span>${money(p.backCharge)}</span></div>
    ${p.discRate? `<div class="line"><span>Quantity discount (${p.discRate*100}%)</span><span>−${money(p.unit*p.qty*p.discRate)}</span></div>`:''}
    <div class="line total"><span>Total × ${p.qty}</span><span>${money(p.total)}</span></div>`;
}

/* ---------- Cart ---------- */
function cartPreview(){
  if (!canvas) return '';
  try{ return canvas.toDataURL({format:'png'}); }catch(e){ return ''; }
}
function addToCart(item){
  const p = item.product;
  const breakdown = item.breakdown || calcPrice();
  cart.push({ id: 'item_'+Date.now(), productId:p.id, name:p.name, type:p.type, color:item.color, size:item.size, qty:item.qty||1,
    unit: breakdown.unit, total: breakdown.total, printing:breakdown.printing, large:breakdown.large, backCharge:breakdown.backCharge,
    front:item.front, back:item.back, preview:item.preview||'', editingId: item.editingId||null });
  store.set('printlab_cart', cart); renderCartCount();
}
$('#addToCartBtn').addEventListener('click', ()=>{
  saveSide(currentView);
  const p = calcPrice();
  const item = { product: currentProduct, color: currentColor, size: $('#dSize').value, qty: p.qty, front: sideData.front, back: sideData.back, preview: cartPreview(), breakdown: p };
  if (editingCartId){ item.editingId = editingCartId; cart = cart.filter(x=>x.id!==editingCartId); editingCartId=null; $('#addToCartBtn').textContent='Add to Cart'; }
  addToCart(item); openCart();
});
function renderCartCount(){ $('#cartCount').textContent = cart.reduce((a,i)=>a+i.qty,0); }
function cartTotals(){
  const sub = cart.reduce((a,i)=>a+i.total,0);
  const disc = coupon==='PRINT10' ? sub*.10 : 0;
  return { sub, disc, total: sub-disc };
}
function renderCart(){
  const box = $('#cartItems');
  if (!cart.length){ box.innerHTML = '<p>Your cart is empty. Design something wonderful!</p>'; }
  else box.innerHTML = cart.map(i=>`<div class="cartitem">
    ${i.preview? `<img src="${i.preview}" alt="Design preview">` : `<div style="width:84px;height:84px;background:#f3f4f6;border-radius:8px;display:grid;place-items:center">No design</div>`}
    <div style="flex:1"><b>${i.name}</b><br><span class="note">${i.color} · Size ${i.size} · Qty ${i.qty}</span><br>
    <span class="note">Base + printing ${money(i.printing)} + large ${money(i.large)} + back ${money(i.backCharge)} = ${money(i.unit)} each</span><br><b>${money(i.total)}</b>
    <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
      <button class="btn ghost small" data-edit="${i.id}">Edit design</button>
      <button class="btn ghost small" data-qty="${i.id}" data-d="-1">−</button>
      <button class="btn ghost small" data-qty="${i.id}" data-d="1">+</button>
      <button class="btn ghost small" data-remove="${i.id}">Remove</button>
    </div></div></div>`).join('');
  const t = cartTotals();
  $('#cartTotals').innerHTML = `<div class="line"><span>Subtotal</span><span>${money(t.sub)}</span></div>
    ${t.disc? `<div class="line"><span>Coupon PRINT10 (−10%)</span><span>−${money(t.disc)}</span></div>`:''}
    <div class="line total"><span>Total</span><span>${money(t.total)}</span></div>`;
}
function openCart(){ renderCart(); $('#cartDrawer').classList.add('open'); }
function closeCart(){ $('#cartDrawer').classList.remove('open'); }
$('#cartBtn').addEventListener('click', openCart);
$('#closeCartBtn').addEventListener('click', closeCart);
$('#cartScrim').addEventListener('click', closeCart);
$('#cartItems').addEventListener('click', e=>{
  const rm = e.target.closest('[data-remove]'), q = e.target.closest('[data-qty]'), ed = e.target.closest('[data-edit]');
  if (rm){ cart = cart.filter(i=>i.id!==rm.dataset.remove); store.set('printlab_cart', cart); renderCartCount(); renderCart(); }
  if (q){ const it = cart.find(i=>i.id===q.dataset.qty); if(it){ it.qty = Math.max(1, it.qty + (+q.dataset.d)); const disc = it.qty>=5?.10: it.qty>=3?.05:0; it.total = it.unit*it.qty*(1-disc); store.set('printlab_cart', cart); renderCartCount(); renderCart(); } }
  if (ed){
    const it = cart.find(i=>i.id===ed.dataset.edit); if(!it) return;
    selectProduct(it.productId); currentColor = it.color; $('#dSize').value = it.size; $('#qtyInput').value = it.qty;
    sideData.front = it.front; sideData.back = it.back; editingCartId = it.id; $('#addToCartBtn').textContent = 'Save Changes to Cart';
    currentView='front'; document.querySelectorAll('.viewtabs button').forEach(x=>x.classList.toggle('active', x.dataset.view==='front'));
    renderMock(); buildDesignerControls();
    if (canvas){ canvas.clear(); if (it.front) canvas.loadFromJSON(it.front, ()=>canvas.renderAll()); }
    updatePrice(); closeCart(); document.getElementById('designer').scrollIntoView({behavior:'smooth'});
  }
});
$('#couponBtn').addEventListener('click', ()=>{
  const v = $('#couponInput').value.trim().toUpperCase();
  if (v==='PRINT10'){ coupon='PRINT10'; $('#couponMsg').textContent='Coupon applied: 10% off.'; }
  else { coupon=null; $('#couponMsg').textContent='That coupon code is not valid in this demo. Try PRINT10.'; }
  renderCart();
});

/* ---------- Checkout & orders ---------- */
$('#checkoutBtn').addEventListener('click', ()=>{
  if (!cart.length){ alert('Your cart is empty.'); return; }
  const t = cartTotals();
  $('#checkoutSummary').innerHTML = `<div class="pricebox"><div class="line"><span>Items</span><span>${cart.reduce((a,i)=>a+i.qty,0)}</span></div><div class="line total"><span>Order total</span><span>${money(t.total)}</span></div></div>`;
  $('#checkoutForm').style.display='block'; $('#orderDone').style.display='none';
  $('#checkoutModal').classList.add('open');
});
$('#cancelCheckout').addEventListener('click', ()=> $('#checkoutModal').classList.remove('open'));
$('#checkoutForm').addEventListener('submit', e=>{
  e.preventDefault();
  const t = cartTotals();
  const order = { id:'PL-'+Date.now().toString().slice(-6), date:new Date().toLocaleString(), name:$('#coName').value, email:$('#coEmail').value, address:$('#coAddress').value, pay:$('#coPay').value, items:cart, total:t.total, status:'Received — in production queue' };
  const orders = store.get('printlab_orders', []); orders.unshift(order); store.set('printlab_orders', orders);
  cart = []; coupon=null; store.set('printlab_cart', cart); renderCartCount(); renderCart();
  $('#checkoutForm').style.display='none';
  $('#orderDone').style.display='block';
  $('#orderDone').innerHTML = `<h3>Order confirmed — thank you!</h3><p>Your order number is <b>${order.id}</b>. A confirmation would be emailed to <b>${order.email}</b> on a live store. Your designs are saved with this order and can be downloaded as print-ready PNGs from My Orders.</p><button class="btn" id="doneClose">Done</button>`;
  $('#doneClose').addEventListener('click', ()=>{ $('#checkoutModal').classList.remove('open'); renderDashboard(); renderAdmin(); });
  renderDashboard(); renderAdmin();
});

/* ---------- Saved designs, dashboard, admin ---------- */
function exportArtwork(json, filename){
  if (typeof fabric==='undefined' || !json) return;
  const el = document.createElement('canvas'); el.width=720; el.height=600; el.style.display='none'; document.body.appendChild(el);
  const c = new fabric.Canvas(el);
  c.loadFromJSON(json, ()=>{ c.renderAll(); const a=document.createElement('a'); a.href=c.toDataURL({format:'png'}); a.download=filename; a.click(); c.dispose(); el.remove(); });
}
$('#saveDesignBtn').addEventListener('click', ()=>{
  saveSide(currentView);
  const name = prompt('Name this design:', currentProduct.name + ' design'); if (name===null) return;
  const designs = store.get('printlab_designs', []);
  designs.unshift({ id:'d_'+Date.now(), name:name||'Untitled design', productId:currentProduct.id, color:currentColor, size:$('#dSize').value, front:sideData.front, back:sideData.back, preview:cartPreview(), date:new Date().toLocaleString() });
  store.set('printlab_designs', designs); renderDashboard(); alert('Design saved. Find it under My Designs & Orders.');
});
function renderDashboard(){
  const designs = store.get('printlab_designs', []);
  $('#designsTab').innerHTML = designs.length ? designs.map(d=>{ const p=config.products.find(x=>x.id===d.productId)||config.products[0]; return `<div class="cartitem">${d.preview?`<img src="${d.preview}" alt="">`:''}<div style="flex:1"><b>${d.name}</b><br><span class="note">${p.name} · ${d.color} · Size ${d.size} · ${d.date}</span><div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn ghost small" data-load-design="${d.id}">Load in Designer</button><button class="btn ghost small" data-order-design="${d.id}">Order This Design</button><button class="btn ghost small" data-del-design="${d.id}">Delete</button></div></div></div>`; }).join('') : '<p>No saved designs yet. Create one in the Live Designer and press Save Design.</p>';
  const orders = store.get('printlab_orders', []);
  $('#ordersTab').innerHTML = orders.length ? orders.map(o=>`<div class="card" style="padding:16px;margin-bottom:12px"><b>Order ${o.id}</b> · ${o.date} · <span class="badge">${o.status}</span><br><span class="note">${o.name} · ${o.email} · ${o.pay}</span><table style="margin-top:10px"><tr><th>Item</th><th>Qty</th><th>Total</th><th>Artwork</th></tr>${o.items.map((it,ix)=>`<tr><td>${it.name} (${it.color}, ${it.size})</td><td>${it.qty}</td><td>${money(it.total)}</td><td><button class="btn ghost small" data-dl="${o.id}:${ix}:front">Front PNG</button> <button class="btn ghost small" data-dl="${o.id}:${ix}:back">Back PNG</button></td></tr>`).join('')}</table><p><b>Order total: ${money(o.total)}</b></p></div>`).join('') : '<p>No orders yet in this browser.</p>';
}
document.querySelectorAll('#dashboard .tabs button').forEach(b=> b.addEventListener('click', ()=>{
  document.querySelectorAll('#dashboard .tabs button').forEach(x=>x.classList.remove('active')); b.classList.add('active');
  $('#designsTab').style.display = b.dataset.tab==='designs'?'block':'none';
  $('#ordersTab').style.display = b.dataset.tab==='orders'?'block':'none';
}));
$('#dashboard').addEventListener('click', e=>{
  const ld=e.target.closest('[data-load-design]'), od=e.target.closest('[data-order-design]'), del=e.target.closest('[data-del-design]'), dl=e.target.closest('[data-dl]');
  const designs = store.get('printlab_designs', []);
  if (ld){ const d=designs.find(x=>x.id===ld.dataset.loadDesign); if(!d) return; selectProduct(d.productId); currentColor=d.color; $('#dSize').value=d.size; sideData.front=d.front; sideData.back=d.back; currentView='front'; renderMock(); buildDesignerControls(); if(canvas){ canvas.clear(); if(d.front) canvas.loadFromJSON(d.front, ()=>canvas.renderAll()); } updatePrice(); document.getElementById('designer').scrollIntoView({behavior:'smooth'}); }
  if (od){ const d=designs.find(x=>x.id===od.dataset.orderDesign); if(!d) return; const p=config.products.find(x=>x.id===d.productId); const pr=priceFor(d.front, d.back, p, 1); addToCart({product:p, color:d.color, size:d.size, qty:1, front:d.front, back:d.back, preview:d.preview, breakdown:pr}); openCart(); }
  if (del){ store.set('printlab_designs', designs.filter(x=>x.id!==del.dataset.delDesign)); renderDashboard(); }
  if (dl){ const [oid, ix, side]=dl.dataset.dl.split(':'); const o=store.get('printlab_orders', []).find(x=>x.id===oid); if(o && o.items[+ix]){ const json = side==='front'? o.items[+ix].front : o.items[+ix].back; if(json) exportArtwork(json, `${oid}-${side}.png`); else alert('No design on the '+side+' side for this item.'); } }
});
$('#accountBtn').addEventListener('click', ()=> document.getElementById('dashboard').scrollIntoView({behavior:'smooth'}));
$('#newsForm').addEventListener('submit', e=>{ e.preventDefault(); $('#newsMsg').textContent='Thanks! Your 10% code is PRINT10 — use it at checkout in this demo.'; e.target.reset(); });

/* Admin */
function renderAdmin(){
  $('#adminPrices').innerHTML = config.products.map(p=>`<div><label>${p.name} base price ($)</label><input type="number" step="0.5" min="0" data-price="${p.id}" value="${p.price}"></div>`).join('')
    + `<div><label>Printing charge ($)</label><input type="number" step="0.5" min="0" id="cfgPrinting" value="${config.printing}"></div>
       <div><label>Large design charge ($)</label><input type="number" step="0.5" min="0" id="cfgLarge" value="${config.large}"></div>
       <div><label>Back-side charge ($)</label><input type="number" step="0.5" min="0" id="cfgBack" value="${config.back}"></div>`;
  const orders = store.get('printlab_orders', []);
  $('#adminOrders').innerHTML = orders.length ? orders.map(o=>`<p><b>${o.id}</b> · ${o.date} · ${o.name} · ${money(o.total)} · <span class="badge">${o.status}</span> — ${o.items.length} item(s). Artwork downloads are in the order table under My Designs &amp; Orders.</p>`).join('') : '<p>No orders yet.</p>';
}
$('#saveConfigBtn').addEventListener('click', ()=>{
  document.querySelectorAll('[data-price]').forEach(inp=>{ const p=config.products.find(x=>x.id===inp.dataset.price); if(p) p.price=+inp.value||p.price; });
  config.printing=+$('#cfgPrinting').value||0; config.large=+$('#cfgLarge').value||0; config.back=+$('#cfgBack').value||0;
  store.set('printlab_config', config); renderShop(); buildDesignerControls(); updatePrice(); alert('Prices saved. The shop and designer now use the new prices.');
});
$('#resetConfigBtn').addEventListener('click', ()=>{ config = JSON.parse(JSON.stringify(DEFAULT_CONFIG)); store.set('printlab_config', config); renderShop(); renderAdmin(); buildDesignerControls(); updatePrice(); });

/* Init */
document.addEventListener('DOMContentLoaded', ()=>{
  renderShop(); buildDesignerControls(); renderMock(); initCanvas(); updatePrice(); renderCartCount(); renderCart(); renderDashboard(); renderAdmin();
  if (typeof fabric==='undefined') $('#fabricStatus').textContent='Designer library is still loading…';
});
