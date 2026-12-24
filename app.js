let products = [];

const businessContacts = {email:'cardgraphicshisar@gmail.com',whatsapp:'919254965464'};
const storageKey = 'printerinneed-quote-v1';
const quantities = {};
const productById = new Map();
const money = amount => `₹${Number(amount).toLocaleString('en-IN')}`;
const grid = document.getElementById('productGrid');
const toast = document.getElementById('toast');
const quote = readQuote();
let activeCategory = 'All';
let toastTimer;
let pricingMode = 'retail';

window.getProductCatalog=()=>products.map(({id,name,pack,unit,basePrice})=>({id,name,pack,unit,retailPrice:basePrice}));
window.setProductCatalog=(items=[])=>{
  const previous=new Map(products.map(product=>[product.id,product]));
  products=items.filter(item=>item.active!==false).map(item=>({...item,basePrice:Number.isFinite(item.retailPrice)?item.retailPrice:null,price:Number.isFinite(item.retailPrice)?item.retailPrice:null,priceKind:'retail'})).sort((a,b)=>(Number(a.categoryOrder)||0)-(Number(b.categoryOrder)||0)||(Number(a.sortOrder)||0)-(Number(b.sortOrder)||0)||a.name.localeCompare(b.name));
  productById.clear();products.forEach(product=>{productById.set(product.id,product);quantities[product.id]??=1});
  for(const [id,item] of [...quote]){const fresh=productById.get(id)||previous.get(id);if(fresh)Object.assign(item,fresh);else quote.delete(id)}
  const categories=[...new Set(products.map(product=>product.category))];
  if(activeCategory!=='All'&&!categories.includes(activeCategory))activeCategory='All';
  const row=document.getElementById('categoryRow');
  row.innerHTML=`<button class="category ${activeCategory==='All'?'active':''}" data-category="All">All products <span>${String(products.length).padStart(2,'0')}</span></button>`+categories.map(category=>`<button class="category ${activeCategory===category?'active':''}" data-category="${escapeHtml(category)}">${escapeHtml(category)} <span>${String(products.filter(p=>p.category===category).length).padStart(2,'0')}</span></button>`).join('');
  renderProducts();renderQuote();
};
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))}
window.setCustomerPricing=({type='retail',prices={}}={})=>{
  pricingMode=type;
  const disclaimer=document.getElementById('rateDisclaimer');
  disclaimer.textContent=type==='wholesale'?'Wholesale rates are visible to approved distributors only.':'Rates shown are per minimum quantity. Ask us to confirm final pricing.';
  for(const product of products){
    const wholesale=prices[product.id];
    product.price=type==='wholesale'?(Number.isFinite(wholesale)?wholesale:null):product.basePrice;
    product.priceKind=type==='wholesale'?(Number.isFinite(wholesale)?'wholesale':'missing'):'retail';
    const saved=quote.get(product.id);
    if(saved)Object.assign(saved,product);
  }
  renderProducts();renderQuote();
};

function readQuote(){
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');
    return new Map(Object.entries(saved).flatMap(([id,qty])=>Number.isInteger(qty)&&qty>0?[[id,{id,name:'Loading product…',pack:1,unit:'pcs',price:null,qty}]]:[]));
  }catch{return new Map()}
}
function saveQuote(){
  try{localStorage.setItem(storageKey,JSON.stringify(Object.fromEntries([...quote].map(([id,item])=>[id,item.qty]))))}
  catch{document.getElementById('quoteMessage').textContent='Your browser could not save the quote. Copy or send it before closing this tab.'}
}
function showToast(message){
  toast.textContent=message;toast.classList.add('show');window.clearTimeout(toastTimer);
  toastTimer=window.setTimeout(()=>toast.classList.remove('show'),2200);
}
function productCard(product){
  const qty=quantities[product.id];
  const rateLabel=product.priceKind==='wholesale'?'Wholesale rate':product.priceKind==='missing'?'Wholesale rate needed':'Rate';
  return `<div class="product-row"><span class="product-serial">${String(products.indexOf(product)+1).padStart(2,'0')}</span><strong class="product-name">${escapeHtml(product.name)}</strong><span class="product-min">${Number(product.pack)||1} ${escapeHtml(product.unit||'pcs')} minimum</span><span class="product-rate"><small>${rateLabel}</small><strong>${product.price==null?'Ask for rate':money(product.price)}</strong></span><div class="product-qty"><label for="qty-${escapeHtml(product.id)}">Qty</label><input id="qty-${escapeHtml(product.id)}" type="number" min="1" step="1" value="${qty}" data-qty="${escapeHtml(product.id)}" aria-label="Quantity for ${escapeHtml(product.name)}"></div><button class="add-button" type="button" data-add="${escapeHtml(product.id)}">Add</button></div>`;
}
function renderProducts(){
  const query=document.getElementById('searchInput').value.trim().toLowerCase();
  const filtered=products.filter(product=>(activeCategory==='All'||product.category===activeCategory)&&`${product.name} ${product.category}`.toLowerCase().includes(query));
  grid.innerHTML=filtered.length?filtered.map(productCard).join(''):'<p class="no-results">No products match that search. Try another name or choose “All products”.</p>';
  document.getElementById('resultCount').textContent=String(filtered.length).padStart(2,'0');
}
function renderQuote(){
  const tbody=document.getElementById('quoteItems');
  const items=[...quote.values()];
  document.getElementById('cartCount').textContent=items.reduce((sum,item)=>sum+item.qty,0);
  document.getElementById('quoteCount').textContent=`${items.length} ITEM${items.length===1?'':'S'}`;
  const estimateNote=document.querySelector('#grandTotal')?.closest('tr')?.querySelector('small');
  if(estimateNote)estimateNote.textContent=pricingMode==='wholesale'?'Wholesale rate · delivery may vary':'Retail estimate · delivery may vary';
  if(!items.length){
    tbody.innerHTML='<tr class="empty-row"><td colspan="5">Your list is waiting for its first print idea.</td></tr>';
    document.getElementById('grandTotal').textContent='₹0';
    return;
  }
  tbody.innerHTML=items.map(item=>`<tr><td>${escapeHtml(item.name)}</td><td><div class="cart-qty"><button type="button" data-cart-change="-1" data-id="${escapeHtml(item.id)}" aria-label="Decrease ${escapeHtml(item.name)} quantity">−</button><span aria-live="polite">${item.qty}</span><button type="button" data-cart-change="1" data-id="${escapeHtml(item.id)}" aria-label="Increase ${escapeHtml(item.name)} quantity">+</button><small>${Number(item.pack)||1} ${escapeHtml(item.unit||'pcs')} / pack</small></div></td><td>${item.price==null?'Rate pending':`${money(item.price)} / pack`}</td><td>${item.price==null?'—':money(item.price*item.qty)}</td><td><button class="remove-item" type="button" data-remove="${escapeHtml(item.id)}" aria-label="Remove ${escapeHtml(item.name)}">×</button></td></tr>`).join('');
  const total=items.reduce((sum,item)=>sum+(item.price??0)*item.qty,0);
  document.getElementById('grandTotal').textContent=items.some(item=>item.price==null)?`${money(total)} + pending`:money(total);
}
function quoteText(){
  const items=[...quote.values()];
  const rows=items.map(item=>`• ${item.name}: ${item.qty} pack(s) of ${item.pack} ${item.unit} — ${item.price==null?'rate pending':money(item.price*item.qty)}`).join('\n');
  const missing=items.some(item=>item.price==null);
  const total=items.reduce((sum,item)=>sum+(item.price??0)*item.qty,0);
  const rateDescription=pricingMode==='wholesale'?'Wholesale estimate':'Retail estimate';
  return `Hello Printerinneed,\n\nI would like to enquire about these items:\n${rows}\n\n${rateDescription}: ${money(total)}${missing?' plus products with pending rates':''}\nPlease confirm the specifications, final pricing and delivery.\n`;
}
async function copyQuote(){
  if(!quote.size){showToast('Add a product to your quote first');return}
  try{
    await navigator.clipboard.writeText(quoteText());
    document.getElementById('quoteMessage').textContent='Enquiry copied. Paste it into a message or email.';
    showToast('Enquiry copied');
  }catch{
    const field=document.createElement('textarea');field.value=quoteText();field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();
    const copied=document.execCommand('copy');field.remove();
    document.getElementById('quoteMessage').textContent=copied?'Enquiry copied. Paste it into a message or email.':'Copy failed. Select and copy the enquiry manually.';
    showToast(copied?'Enquiry copied':'Could not copy enquiry');
  }
}

grid.addEventListener('input',event=>{const input=event.target.closest('[data-qty]');if(input)quantities[input.dataset.qty]=Math.max(1,Math.floor(Number(input.value)||1))});
grid.addEventListener('click',event=>{
  const add=event.target.closest('[data-add]');
  if(add){const product=productById.get(add.dataset.add);const current=quote.get(product.id);quote.set(product.id,{...product,qty:(current?.qty||0)+quantities[product.id]});saveQuote();renderQuote();showToast(`${product.name} added to your quote`)}
});
document.getElementById('quoteItems').addEventListener('click',event=>{
  const remove=event.target.closest('[data-remove]');
  const change=event.target.closest('[data-cart-change]');
  if(remove){quote.delete(remove.dataset.remove);saveQuote();renderQuote()}
  if(change){const item=quote.get(change.dataset.id);item.qty=Math.max(1,item.qty+Number(change.dataset.cartChange));saveQuote();renderQuote()}
});
document.getElementById('categoryRow').addEventListener('click',event=>{
  const button=event.target.closest('[data-category]');if(!button)return;
  activeCategory=button.dataset.category;
  document.querySelectorAll('.category').forEach(item=>item.classList.toggle('active',item===button));
  renderProducts();
});
document.getElementById('searchInput').addEventListener('input',renderProducts);
document.getElementById('searchForm').addEventListener('submit',event=>{event.preventDefault();document.getElementById('catalog').scrollIntoView({behavior:'smooth'})});
document.addEventListener('keydown',event=>{
  if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();document.getElementById('searchInput').focus()}
  if(event.key==='Escape'&&document.activeElement===document.getElementById('searchInput')){document.getElementById('searchInput').value='';renderProducts();document.getElementById('searchInput').blur()}
});
document.getElementById('quoteNav').addEventListener('click',()=>document.getElementById('quote').scrollIntoView({behavior:'smooth'}));
document.getElementById('copyQuote').addEventListener('click',copyQuote);
document.getElementById('sendEmail').addEventListener('click',()=>{
  if(!quote.size){showToast('Add a product to your quote first');return}
  const subject=encodeURIComponent('Print enquiry from Printerinneed');
  window.location.href=`mailto:${businessContacts.email}?subject=${subject}&body=${encodeURIComponent(quoteText())}`;
});
document.getElementById('sendWhatsApp').addEventListener('click',()=>{
  if(!quote.size){showToast('Add a product to your quote first');return}
  window.open(`https://wa.me/${businessContacts.whatsapp}?text=${encodeURIComponent(quoteText())}`,'_blank','noopener,noreferrer');
});
document.getElementById('sendEmail').disabled=!businessContacts.email;
document.getElementById('sendWhatsApp').disabled=!businessContacts.whatsapp;
window.setCustomerPricing({type:'retail'});
renderProducts();
renderQuote();
