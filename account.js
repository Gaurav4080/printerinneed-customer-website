import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import {firebaseConfig} from './firebase-config.js';

const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
const db=getFirestore(app);
const accountButton=document.getElementById('accountButton');
const dialog=document.getElementById('accountDialog');
const message=document.getElementById('accountMessage');
const usersRef=collection(db,'users');
let currentProfile=null;
let currentIsAdmin=false;
let catalogItems=[];
const starterProducts=[
  ['normal-gloss-card','Normal Gloss Card'],['big-size-gloss-card','Big Size Gloss Card'],['without-lamination-card','Without Lamination Card'],['matt-lamination-card','Matt Lamination Card'],['uv-card-single-card','UV Card Single Card'],['uv-bothside-card','UV Bothside Card'],['uv-die-cut-card','UV Die Cut Card']
].map(([id,name],index)=>({id,name,category:'Visiting Cards',categoryOrder:1,sortOrder:index+1,pack:100,unit:'pcs',retailPrice:null,active:true}));

function setMessage(text){message.textContent=text}
function setAdminMessage(text){document.getElementById('adminMessage').textContent=text}
function setAuthBusy(form,busy){for(const button of form.querySelectorAll('button[type="submit"]'))button.disabled=busy}
async function ensureUserProfile(user){
  const profileRef=doc(db,'users',user.uid);
  let snapshot=await getDoc(profileRef);
  if(!snapshot.exists()){
    try{await setDoc(profileRef,{email:user.email||'',customerType:'retail',createdAt:serverTimestamp()})}
    catch(error){const afterRace=await getDoc(profileRef);if(!afterRace.exists())throw error}
    snapshot=await getDoc(profileRef);
  }
  return snapshot;
}
function authError(error){
  const known={
    'auth/invalid-credential':'Email or password is incorrect.',
    'auth/invalid-email':'Enter a valid email address.',
    'auth/unauthorized-domain':'This site domain is not authorized in Firebase Authentication settings.',
    'auth/weak-password':'Choose a password with at least 6 characters.',
    'auth/email-already-in-use':'An account already exists for this email. Try signing in.',
    'auth/too-many-requests':'Too many attempts. Wait a little, then try again.',
    'auth/network-request-failed':'Could not reach Firebase. Check your connection and try again.',
    'permission-denied':'Your account does not have permission for this action.'
  };
  return known[error.code]||'Something went wrong. Please try again or contact Printerinneed.';
}
function displayAccount(user,profile,isAdmin){
  currentProfile=profile;
  currentIsAdmin=isAdmin;
  const type=isAdmin?'admin':profile.customerType;
  document.getElementById('memberSection').hidden=false;
  document.getElementById('memberEmail').textContent=user.email||'Customer';
  document.getElementById('memberType').textContent=type==='wholesale'?'Wholesale distributor':type==='admin'?'Administrator':'Retail customer';
  document.getElementById('wholesaleMember').hidden=type!=='wholesale';
  document.getElementById('retailMember').hidden=type!=='retail';
  document.getElementById('adminSection').hidden=!isAdmin;
  accountButton.textContent='Account';
  window.setCustomerPricing({type:type==='wholesale'?'wholesale':'retail'});
}
async function loadWholesaleRates(){
  const snapshot=await getDocs(collection(db,'wholesalePrices'));
  const rates={};
  snapshot.forEach(item=>{if(typeof item.data().price==='number')rates[item.id]=item.data().price});
  return rates;
}
async function loadCatalog(){
  const snapshot=await getDocs(collection(db,'products'));
  catalogItems=snapshot.docs.map(item=>({id:item.id,...item.data()}));
  window.setProductCatalog(catalogItems);
}
function slugify(value){return String(value).toLowerCase().trim().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)}
async function seedStarterProducts(){
  if(catalogItems.length)return;
  await Promise.all(starterProducts.map(({id,...product})=>setDoc(doc(db,'products',id),{...product,createdAt:serverTimestamp(),updatedAt:serverTimestamp()})));
  await loadCatalog();
}
async function refreshAccount(user){
  if(!user){
    currentProfile=null;currentIsAdmin=false;
    document.getElementById('memberSection').hidden=true;
    accountButton.textContent='Sign in';
    window.setCustomerPricing({type:'retail'});
    return;
  }
  try{
    const profileSnapshot=await ensureUserProfile(user);
    const adminSnapshot=await getDoc(doc(db,'admins',user.uid));
    const profile=profileSnapshot.data();
    const isAdmin=adminSnapshot.exists();
    displayAccount(user,profile,isAdmin);
    if(isAdmin){await loadAdminPanel()}
    if(profile.customerType==='wholesale'){
      const rates=await loadWholesaleRates();
      window.setCustomerPricing({type:'wholesale',prices:rates});
    }
  }catch(error){
    console.error('Could not load account profile',error);
    setMessage(authError(error));
    accountButton.textContent='Account setup issue';
  }
}
function showMemberArea(){
  document.getElementById('memberSection').scrollIntoView({behavior:'smooth',block:'start'});
}
function renderWholesaleRateInputs(savedRates={}){
  const rows=document.getElementById('wholesaleRateRows');
  rows.replaceChildren();
  for(const product of window.getProductCatalog()){
    const label=document.createElement('label');
    label.textContent=`${product.name} · ${product.pack} ${product.unit}`;
    const input=document.createElement('input');
    input.type='number';input.min='0';input.step='0.01';input.inputMode='decimal';
    input.placeholder='Enter wholesale rate';input.dataset.wholesaleRate=product.id;
    if(Object.hasOwn(savedRates,product.id))input.value=String(savedRates[product.id]);
    label.append(input);rows.append(label);
  }
}
async function loadAdminPanel(){
  try{
    await seedStarterProducts();
    const [userSnapshot,rateSnapshot]=await Promise.all([getDocs(usersRef),getDocs(collection(db,'wholesalePrices'))]);
    const rateMap={};rateSnapshot.forEach(item=>{rateMap[item.id]=item.data().price});
    renderWholesaleRateInputs(rateMap);
    renderAdminProducts();
    const rows=document.getElementById('customerRows');rows.replaceChildren();
    const ownerSnapshot=await getDocs(collection(db,'admins'));
    const ownerIds=new Set(ownerSnapshot.docs.map(item=>item.id));
    const customerDocs=userSnapshot.docs;
    if(!customerDocs.length){const row=document.createElement('tr');const cell=document.createElement('td');cell.colSpan=4;cell.textContent='No customer accounts yet.';row.append(cell);rows.append(row);return}
    for(const item of customerDocs){
      const user=item.data();const row=document.createElement('tr');
      const email=document.createElement('td');email.textContent=user.email||item.id;
      const role=document.createElement('td');role.textContent=user.customerType==='wholesale'?'Wholesale distributor':'Retail customer';
      const ownerCell=document.createElement('td');const ownerButton=document.createElement('button');ownerButton.type='button';
      const isOwner=ownerIds.has(item.id);ownerButton.textContent=item.id===auth.currentUser?.uid?'Current owner':isOwner?'Remove owner':'Make owner';
      ownerButton.disabled=item.id===auth.currentUser?.uid;
      ownerButton.addEventListener('click',async()=>{
        ownerButton.disabled=true;
        try{
          if(ownerIds.has(item.id)){
            if(!window.confirm(`Remove site owner access from ${user.email||item.id}?`))return;
            await deleteDoc(doc(db,'admins',item.id));ownerIds.delete(item.id);ownerButton.textContent='Make owner';
            setAdminMessage(`Removed site owner access from ${user.email||item.id}.`);
          }else{
            await setDoc(doc(db,'admins',item.id),{createdAt:serverTimestamp()});ownerIds.add(item.id);ownerButton.textContent='Remove owner';
            setAdminMessage(`Granted site owner access to ${user.email||item.id}.`);
          }
        }catch(error){setAdminMessage(authError(error))}
        finally{ownerButton.disabled=item.id===auth.currentUser?.uid}
      });
      ownerCell.append(ownerButton);
      const control=document.createElement('td');const select=document.createElement('select');
      select.setAttribute('aria-label',`Customer type for ${user.email||item.id}`);
      for(const [value,text] of [['retail','Retail'],['wholesale','Wholesale distributor']]){
        const option=document.createElement('option');option.value=value;option.textContent=text;option.selected=user.customerType===value;select.append(option);
      }
      select.addEventListener('change',async()=>{
        select.disabled=true;
        try{
          await updateDoc(doc(db,'users',item.id),{customerType:select.value,updatedAt:serverTimestamp()});
          role.textContent=select.value==='wholesale'?'Wholesale distributor':'Retail customer';
          setAdminMessage(`Updated ${user.email||item.id} to ${role.textContent}. They’ll see the new access on their next sign-in.`);
        }catch(error){select.value=user.customerType;setAdminMessage(authError(error))}
        finally{select.disabled=false}
      });
      control.append(select);row.append(email,role,ownerCell,control);rows.append(row);
    }
  }catch(error){
    console.error('Could not load admin data',error);
    setAdminMessage(`Could not load admin data. ${authError(error)}`);
  }
}
function renderAdminProducts(){
  const body=document.getElementById('adminProductRows');body.replaceChildren();
  const active=catalogItems.filter(item=>item.active!==false).sort((a,b)=>(a.categoryOrder||0)-(b.categoryOrder||0)||(a.sortOrder||0)-(b.sortOrder||0));
  for(const item of active){
    const row=document.createElement('tr');
    for(const value of [`${item.categoryOrder||1}.${item.sortOrder||1}`,item.name,item.category,`${item.pack} ${item.unit}`,Number.isFinite(item.retailPrice)?`₹${item.retailPrice}`:'Ask for rate']){const cell=document.createElement('td');cell.textContent=value;row.append(cell)}
    const actions=document.createElement('td');
    const edit=document.createElement('button');edit.type='button';edit.textContent='Edit';edit.addEventListener('click',()=>{
      const form=document.getElementById('productForm');for(const key of ['id','name','category','categoryOrder','sortOrder','pack','unit','retailPrice'])form.elements[key].value=item[key]??'';
      document.getElementById('cancelProductEdit').hidden=false;form.scrollIntoView({behavior:'smooth',block:'center'});
    });
    const archive=document.createElement('button');archive.type='button';archive.textContent='Remove';archive.addEventListener('click',async()=>{
      if(!window.confirm(`Remove ${item.name} from the public catalog?`))return;
      archive.disabled=true;try{await updateDoc(doc(db,'products',item.id),{active:false,updatedAt:serverTimestamp()});await loadCatalog();renderAdminProducts();renderWholesaleRateInputs(await loadRateMap());setAdminMessage(`${item.name} removed from the catalog.`)}catch(error){setAdminMessage(authError(error))}finally{archive.disabled=false}
    });actions.append(edit,archive);row.append(actions);body.append(row);
  }
}
async function loadRateMap(){const snapshot=await getDocs(collection(db,'wholesalePrices'));return Object.fromEntries(snapshot.docs.map(item=>[item.id,item.data().price]))}
function resetProductForm(){document.getElementById('productForm').reset();document.querySelector('#productForm [name="id"]').value='';document.getElementById('cancelProductEdit').hidden=true}

accountButton.addEventListener('click',()=>{
  if(auth.currentUser){showMemberArea();return}
  setMessage('');dialog.showModal();
});
document.getElementById('closeAccountDialog').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
document.getElementById('toggleAuthMode').addEventListener('click',()=>{
  const signUp=document.getElementById('signupForm');
  const showSignUp=signUp.hidden;
  document.getElementById('loginForm').hidden=showSignUp;
  signUp.hidden=!showSignUp;
  document.getElementById('accountHeading').textContent=showSignUp?'Create your account.':'Welcome back.';
  document.getElementById('toggleAuthMode').textContent=showSignUp?'Already registered? Sign in':'New here? Create an account';
  setMessage('');
});
document.getElementById('loginForm').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget;const data=new FormData(form);setMessage('Signing in…');setAuthBusy(form,true);
  try{
    await signInWithEmailAndPassword(auth,String(data.get('email')).trim(),String(data.get('password')));
    dialog.close();showMemberArea();
  }
  catch(error){setMessage(authError(error))}
  finally{setAuthBusy(form,false)}
});
document.getElementById('signupForm').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget;const data=new FormData(form);
  const password=String(data.get('password'));const confirm=String(data.get('confirmPassword'));
  if(password!==confirm){setMessage('Passwords do not match.');return}
  setMessage('Creating your account…');setAuthBusy(form,true);
  try{
    const credential=await createUserWithEmailAndPassword(auth,String(data.get('email')).trim(),password);
    await ensureUserProfile(credential.user);
    dialog.close();showMemberArea();
  }catch(error){setMessage(authError(error))}
  finally{setAuthBusy(form,false)}
});
document.getElementById('forgotPassword').addEventListener('click',async()=>{
  const email=document.querySelector('#loginForm [name="email"]').value.trim();
  if(!email){setMessage('Enter your email address first.');return}
  try{await sendPasswordResetEmail(auth,email);setMessage('If an account exists for that address, a reset link has been sent.')}
  catch(error){setMessage(authError(error))}
});
document.getElementById('signOutButton').addEventListener('click',()=>signOut(auth));
document.getElementById('saveWholesaleRates').addEventListener('click',async()=>{
  const inputs=[...document.querySelectorAll('[data-wholesale-rate]')];
  if(inputs.some(input=>input.value.trim()===''||!Number.isFinite(Number(input.value))||Number(input.value)<0)){
    setAdminMessage('Enter a valid wholesale rate for every product.');return;
  }
  const button=document.getElementById('saveWholesaleRates');button.disabled=true;setAdminMessage('Saving wholesale rates…');
  try{
    await Promise.all(inputs.map(input=>setDoc(doc(db,'wholesalePrices',input.dataset.wholesaleRate),{price:Number(input.value),updatedAt:serverTimestamp()})));
    setAdminMessage('Wholesale rate list saved. Approved distributors will see it after signing in again.');
    if(currentProfile?.customerType==='wholesale')window.setCustomerPricing({type:'wholesale',prices:Object.fromEntries(inputs.map(input=>[input.dataset.wholesaleRate,Number(input.value)]))});
  }catch(error){setAdminMessage(authError(error))}
  finally{button.disabled=false}
});

loadCatalog().catch(error=>{console.error('Could not load product catalog',error);document.getElementById('productGrid').textContent='Product list is temporarily unavailable.'}).finally(()=>onAuthStateChanged(auth,user=>{void refreshAccount(user)}));
document.getElementById('cancelProductEdit').addEventListener('click',resetProductForm);
document.getElementById('productForm').addEventListener('submit',async event=>{
  event.preventDefault();if(!currentIsAdmin)return;
  const form=event.currentTarget,data=new FormData(form);const name=String(data.get('name')).trim();const id=String(data.get('id')).trim()||slugify(`${data.get('category')}-${name}`);
  if(!id){setAdminMessage('Enter a product name and category.');return}
  const product={name,category:String(data.get('category')).trim(),categoryOrder:Number(data.get('categoryOrder')),sortOrder:Number(data.get('sortOrder')),pack:Number(data.get('pack')),unit:String(data.get('unit')).trim(),active:true,updatedAt:serverTimestamp()};
  const rate=String(data.get('retailPrice')).trim();product.retailPrice=rate===''?null:Number(rate);
  if(!product.name||!product.category||![product.categoryOrder,product.sortOrder,product.pack].every(value=>Number.isInteger(value)&&value>0)||!product.unit||(rate!==''&&(!Number.isFinite(product.retailPrice)||product.retailPrice<0))){setAdminMessage('Check the product fields. Orders and minimum quantity must be positive whole numbers.');return}
  const button=form.querySelector('[type="submit"]');button.disabled=true;
  try{const existing=catalogItems.some(item=>item.id===id);if(!existing)product.createdAt=serverTimestamp();await setDoc(doc(db,'products',id),product,{merge:true});resetProductForm();await loadCatalog();renderAdminProducts();renderWholesaleRateInputs(await loadRateMap());setAdminMessage(`${name} saved to the catalog.`)}catch(error){setAdminMessage(authError(error))}finally{button.disabled=false}
});
