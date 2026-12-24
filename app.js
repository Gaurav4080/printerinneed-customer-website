// Storefront preview. Prices are examples and should be confirmed before publishing.
const products = [
  {id:'cards',name:'Standard visiting cards',category:'Business cards',tag:'BESTSELLER',blurb:'350 GSM · a classic first impression',pack:100,unit:'cards',price:260,visual:'business',tint:'#dce5d5'},
  {id:'flyer',name:'Flyer printing',category:'Marketing',tag:'GET NOTICED',blurb:'Bright, bold print for your next big idea',pack:25,unit:'pieces',price:300,visual:'flyer',tint:'#ead9c2'},
  {id:'stickers',name:'Custom stickers',category:'Stickers',tag:'SMALL BUT MIGHTY',blurb:'Make your packaging unmistakably yours',pack:50,unit:'stickers',price:86,visual:'sticker',tint:'#efd6c8'},
  {id:'letterhead',name:'Printed letterheads',category:'Stationery',tag:'DESK ESSENTIAL',blurb:'The details that make your brand feel real',pack:10,unit:'pieces',price:175,visual:'letterhead',tint:'#e4e8da'},
  {id:'banner',name:'Flex banner',category:'Marketing',tag:'GO BIG',blurb:'A little extra space to say something',pack:1,unit:'banner',price:240,visual:'banner',tint:'#d9d7c4'},
  {id:'invitation',name:'Wedding invitations',category:'Stationery',tag:'MADE TO KEEP',blurb:'A thoughtful beginning to your big day',pack:10,unit:'cards',price:240,visual:'invitation',tint:'#edddd2'}
];
const quantities = Object.fromEntries(products.map(product=>[product.id,1]));
const quote = new Map();
let activeCategory = 'All';
const money = amount => `₹${Number(amount).toLocaleString('en-IN')}`;
const grid = document.getElementById('productGrid');
const toast = document.getElementById('toast');
function showToast(message){toast.textContent=message;toast.classList.add('show');window.setTimeout(()=>toast.classList.remove('show'),2000)}
function productCard(product,index){
  const qty=quantities[product.id];
  return `<article class="product-card">
    <div class="product-visual" style="--tint:${product.tint}"><span class="visual-tag">${product.tag}</span><div class="product-art art-${product.visual}">${artwork(product)}</div><span class="visual-index">0${index+1} / 06</span></div>
    <div class="product-info"><div class="product-info-top"><div><h3>${product.name}</h3><p class="blurb">${product.blurb}</p></div><div class="product-rate"><small>from ${product.pack} ${product.unit}</small><strong>${money(product.price)}</strong></div></div>
      <div class="product-controls"><div class="qty-control" aria-label="Quantity of packs"><button type="button" data-change="-1" data-id="${product.id}" aria-label="Decrease quantity">−</button><span>${qty}</span><button type="button" data-change="1" data-id="${product.id}" aria-label="Increase quantity">+</button></div><button class="add-button" type="button" data-add="${product.id}">Add to quote ↗</button></div>
    </div></article>`;
}
function artwork(p){
  const designs={
    business:'<b>YOUR NAME<br>YOUR THING</b><small>GOOD TO MEET YOU · PN</small>',
    flyer:'<span>COME ON IN</span><b>MAKE<br>ROOM FOR<br>GOOD IDEAS</b><i></i>',
    stickers:'GOOD<br>STUFF<br><span>INSIDE</span>',
    letterhead:'<b>PN Studio</b><span>✳</span><i></i><small>PRINT · MAKE · SHARE<br><br>For all the important things<br>you have to say.</small>',
    banner:'<span>HELLO, NEIGHBOUR</span><b>MADE WITH<br>GOOD INTENTIONS</b>',
    invitation:'<span>TOGETHER WITH OUR FAMILIES</span><b>Aanya<br>& Arjun</b><i>joyfully invite you</i><span>TO CELEBRATE WITH US</span>'
  };
  return designs[p.visual];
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
  if(!items.length){tbody.innerHTML='<tr class="empty-row"><td colspan="5">Your list is waiting for its first print idea.</td></tr>';document.getElementById('grandTotal').textContent='₹0';return}
  tbody.innerHTML=items.map(item=>`<tr><td>${item.name}</td><td>${item.qty} × ${item.pack}</td><td>${money(item.price)} / pack</td><td>${money(item.price*item.qty)}</td><td><button class="remove-item" data-remove="${item.id}" aria-label="Remove ${item.name}">×</button></td></tr>`).join('');
  document.getElementById('grandTotal').textContent=money(items.reduce((sum,item)=>sum+item.price*item.qty,0));
}
grid.addEventListener('click',event=>{
  const change=event.target.closest('[data-change]');
  const add=event.target.closest('[data-add]');
  if(change){const id=change.dataset.id;quantities[id]=Math.max(1,quantities[id]+Number(change.dataset.change));renderProducts()}
  if(add){const product=products.find(item=>item.id===add.dataset.add);const current=quote.get(product.id);quote.set(product.id,{...product,qty:(current?.qty||0)+quantities[product.id]});renderQuote();showToast(`${product.name} added to your quote`)}
});
document.getElementById('quoteItems').addEventListener('click',event=>{const remove=event.target.closest('[data-remove]');if(remove){quote.delete(remove.dataset.remove);renderQuote()}});
document.getElementById('categoryRow').addEventListener('click',event=>{const button=event.target.closest('[data-category]');if(!button)return;activeCategory=button.dataset.category;document.querySelectorAll('.category').forEach(item=>item.classList.toggle('active',item===button));renderProducts()});
document.getElementById('searchInput').addEventListener('input',renderProducts);
document.getElementById('searchForm').addEventListener('submit',event=>{event.preventDefault();document.getElementById('catalog').scrollIntoView({behavior:'smooth'})});
document.getElementById('quoteNav').addEventListener('click',()=>document.getElementById('quote').scrollIntoView({behavior:'smooth'}));
document.getElementById('sendQuote').addEventListener('click',()=>{
  const items=[...quote.values()];
  if(!items.length){showToast('Add a product to your quote first');return}
  const rows=items.map(item=>`• ${item.name}: ${item.qty} pack(s) of ${item.pack} ${item.unit} — ${money(item.price*item.qty)}`).join('\n');
  const total=items.reduce((sum,item)=>sum+item.price*item.qty,0);
  const subject=encodeURIComponent('Print enquiry from Printerinneed');
  const body=encodeURIComponent(`Hello Printerinneed,\n\nI would like to enquire about these items:\n${rows}\n\nEstimated total: ${money(total)}\n\nPlease confirm the specifications, final pricing and delivery.\n`);
  window.location.href=`mailto:hello@printerinneed.com?subject=${subject}&body=${body}`;
});
renderProducts();renderQuote();
