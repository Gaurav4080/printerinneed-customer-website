// Storefront preview. Product rates are examples and must be confirmed before an order.
const products = [
  {id:'cards',name:'Standard visiting cards',category:'Business cards',tag:'BESTSELLER',blurb:'350 GSM · a classic first impression',pack:100,unit:'cards',price:260,visual:'business',tint:'#dce5d5'},
  {id:'flyer',name:'Flyer printing',category:'Marketing',tag:'GET NOTICED',blurb:'Bright, bold print for your next big idea',pack:25,unit:'pieces',price:300,visual:'flyer',tint:'#ead9c2'},
  {id:'stickers',name:'Custom stickers',category:'Stickers',tag:'SMALL BUT MIGHTY',blurb:'Make your packaging unmistakably yours',pack:50,unit:'stickers',price:86,visual:'sticker',tint:'#efd6c8'},
  {id:'letterhead',name:'Printed letterheads',category:'Stationery',tag:'DESK ESSENTIAL',blurb:'The details that make your brand feel real',pack:10,unit:'pieces',price:175,visual:'letterhead',tint:'#e4e8da'},
  {id:'banner',name:'Flex banner',category:'Marketing',tag:'GO BIG',blurb:'A little extra space to say something',pack:1,unit:'banner',price:240,visual:'banner',tint:'#d9d7c4'},
  {id:'invitation',name:'Wedding invitations',category:'Stationery',tag:'MADE TO KEEP',blurb:'A thoughtful beginning to your big day',pack:10,unit:'cards',price:240,visual:'invitation',tint:'#edddd2'}
];
products.forEach(product=>{product.basePrice=product.price;product.priceKind='retail'});

const businessContacts = {email:'cardgraphicshisar@gmail.com',whatsapp:'919254965464'};
const storageKey = 'printerinneed-quote-v1';
const quantities = Object.fromEntries(products.map(product=>[product.id,1]));
const productById = new Map(products.map(product=>[product.id,product]));
const money = amount => `₹${Number(amount).toLocaleString('en-IN')}`;
const grid = document.getElementById('productGrid');
const toast = document.getElementById('toast');
const quote = readQuote();
let activeCategory = 'All';
let toastTimer;
let pricingMode = 'retail';

window.getProductCatalog=()=>products.map(({id,name,pack,unit,basePrice})=>({id,name,pack,unit,retailPrice:basePrice}));
window.setCustomerPricing=({type='retail',prices={}}={})=>{
  pricingMode=type;
  const disclaimer=document.getElementById('rateDisclaimer');
  disclaimer.textContent=type==='wholesale'?'Wholesale rates are visible to approved distributors only.':'Preview rates only · confirm final Printerinneed pricing before ordering.';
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
    return new Map(Object.entries(saved).flatMap(([id,qty])=>{
      const product=productById?.get(id);
      return product&&Number.isInteger(qty)&&qty>0?[[id,{...product,qty}]]:[];
    }));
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
function artwork(product){
  const designs={
    business:'<b>YOUR NAME<br>YOUR THING</b><small>GOOD TO MEET YOU · PN</small>',
    flyer:'<span>COME ON IN</span><b>MAKE<br>ROOM FOR<br>GOOD IDEAS</b><i></i>',
    stickers:'GOOD<br>STUFF<br><span>INSIDE</span>',
    letterhead:'<b>PN Studio</b><span>✳</span><i></i><small>PRINT · MAKE · SHARE<br><br>For all the important things<br>you have to say.</small>',
    banner:'<span>HELLO, NEIGHBOUR</span><b>MADE WITH<br>GOOD INTENTIONS</b>',
    invitation:'<span>TOGETHER WITH OUR FAMILIES</span><b>Aanya<br>& Arjun</b><i>joyfully invite you</i><span>TO CELEBRATE WITH US</span>'
  };
  return designs[product.visual];
}
function productCard(product){
  const qty=quantities[product.id];
  const rateLabel=product.priceKind==='wholesale'?'wholesale rate':product.priceKind==='missing'?'wholesale rate needed':'retail rate';
  const rateValue=product.price==null?'Set rate':money(product.price);
  return `<article class="product-card">
    <div class="product-visual" style="--tint:${product.tint}"><span class="visual-tag">${product.tag}</span><div class="product-art art-${product.visual}">${artwork(product)}</div><span class="visual-index">${String(products.indexOf(product)+1).padStart(2,'0')} / 06</span></div>
    <div class="product-info"><div class="product-info-top"><div><h3>${product.name}</h3><p class="blurb">${product.blurb}</p></div><div class="product-rate"><small>${rateLabel} · ${product.pack} ${product.unit}</small><strong>${rateValue}</strong></div></div>
      <div class="product-controls"><div class="qty-control" aria-label="Quantity of packs"><button type="button" data-change="-1" data-id="${product.id}" aria-label="Decrease ${product.name} quantity">−</button><span aria-live="polite">${qty}</span><button type="button" data-change="1" data-id="${product.id}" aria-label="Increase ${product.name} quantity">+</button></div><button class="add-button" type="button" data-add="${product.id}" ${product.price==null?'disabled':''}>${product.price==null?'Wholesale rate needed':'Add to quote ↗'}</button></div>
    </div></article>`;
}
function renderProducts(){
  const query=document.getElementById('searchInput').value.trim().toLowerCase();
  const filtered=products.filter(product=>(activeCategory==='All'||product.category===activeCategory)&&`${product.name} ${product.category} ${product.blurb}`.toLowerCase().includes(query));
  grid.innerHTML=filtered.length?filtered.map(productCard).join(''):'<p class="no-results">No products match that search. Try another name or choose “All products”.</p>';
  document.getElementById('resultCount').textContent=String(filtered.length).padStart(2,'0');
}
function renderQuote(){
  const tbody=document.getElementById('quoteItems');
  const items=[...quote.values()];
  document.getElementById('cartCount').textContent=items.reduce((sum,item)=>sum+item.qty,0);
  document.getElementById('quoteCount').textContent=`${items.length} ITEM${items.length===1?'':'S'}`;
  const estimateNote=document.querySelector('#grandTotal')?.closest('tr')?.querySelector('small');
  if(estimateNote)estimateNote.textContent=pricingMode==='wholesale'?'Wholesale rate · delivery may vary':'Preview retail estimate · delivery may vary';
  if(!items.length){
    tbody.innerHTML='<tr class="empty-row"><td colspan="5">Your list is waiting for its first print idea.</td></tr>';
    document.getElementById('grandTotal').textContent='₹0';
    return;
  }
  tbody.innerHTML=items.map(item=>`<tr><td>${item.name}</td><td><div class="cart-qty"><button type="button" data-cart-change="-1" data-id="${item.id}" aria-label="Decrease ${item.name} quantity">−</button><span aria-live="polite">${item.qty}</span><button type="button" data-cart-change="1" data-id="${item.id}" aria-label="Increase ${item.name} quantity">+</button><small>${item.pack} ${item.unit} / pack</small></div></td><td>${item.price==null?'Rate pending':`${money(item.price)} / pack`}</td><td>${item.price==null?'—':money(item.price*item.qty)}</td><td><button class="remove-item" type="button" data-remove="${item.id}" aria-label="Remove ${item.name}">×</button></td></tr>`).join('');
  const total=items.reduce((sum,item)=>sum+(item.price??0)*item.qty,0);
  document.getElementById('grandTotal').textContent=items.some(item=>item.price==null)?`${money(total)} + pending`:money(total);
}
function quoteText(){
  const items=[...quote.values()];
  const rows=items.map(item=>`• ${item.name}: ${item.qty} pack(s) of ${item.pack} ${item.unit} — ${item.price==null?'rate pending':money(item.price*item.qty)}`).join('\n');
  const missing=items.some(item=>item.price==null);
  const total=items.reduce((sum,item)=>sum+(item.price??0)*item.qty,0);
  const rateDescription=pricingMode==='wholesale'?'Wholesale estimate':'Preview retail estimate';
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

grid.addEventListener('click',event=>{
  const change=event.target.closest('[data-change]');
  const add=event.target.closest('[data-add]');
  if(change){const id=change.dataset.id;quantities[id]=Math.max(1,quantities[id]+Number(change.dataset.change));renderProducts()}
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
