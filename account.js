import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  createUserWithEmailAndPassword,
  getIdToken,
  getAuth,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  collection,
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
const ownerEmails=['aggarwalgaurav353@gmail.com','cardgraphicshisar@gmail.com'];
let currentProfile=null;
let currentIsAdmin=false;

function setMessage(text){message.textContent=text}
function setAdminMessage(text){document.getElementById('adminMessage').textContent=text}
function setAuthBusy(form,busy){for(const button of form.querySelectorAll('button[type="submit"]'))button.disabled=busy}
function isOwnerEmail(email){return ownerEmails.includes(String(email||'').toLowerCase())}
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
function showOwnerVerification(){
  document.getElementById('authForms').hidden=true;
  document.getElementById('signedInPanel').hidden=false;
  document.getElementById('verifyHeading').textContent='Verify your owner email.';
  document.getElementById('authStatus').textContent='Open the verification link sent to your owner email, return here, and continue. Verified owner emails are added as site admins.';
  document.getElementById('continueAccount').hidden=false;
  document.getElementById('resendVerification').hidden=false;
  if(!dialog.open)dialog.showModal();
}
async function loadWholesaleRates(){
  const snapshot=await getDocs(collection(db,'wholesalePrices'));
  const rates={};
  snapshot.forEach(item=>{if(typeof item.data().price==='number')rates[item.id]=item.data().price});
  return rates;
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
    const adminRef=doc(db,'admins',user.uid);
    let adminSnapshot=await getDoc(adminRef);
    if(!adminSnapshot.exists()&&user.emailVerified&&isOwnerEmail(user.email)){
      try{await setDoc(adminRef,{createdAt:serverTimestamp()})}
      catch(error){const afterRace=await getDoc(adminRef);if(!afterRace.exists())throw error}
      adminSnapshot=await getDoc(adminRef);
    }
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
    const [userSnapshot,rateSnapshot]=await Promise.all([getDocs(usersRef),getDocs(collection(db,'wholesalePrices'))]);
    const rateMap={};rateSnapshot.forEach(item=>{rateMap[item.id]=item.data().price});
    renderWholesaleRateInputs(rateMap);
    const rows=document.getElementById('customerRows');rows.replaceChildren();
    const customerDocs=userSnapshot.docs.filter(item=>!currentProfile||item.id!==auth.currentUser?.uid);
    if(!customerDocs.length){const row=document.createElement('tr');const cell=document.createElement('td');cell.colSpan=3;cell.textContent='No customer accounts yet.';row.append(cell);rows.append(row);return}
    for(const item of customerDocs){
      const user=item.data();const row=document.createElement('tr');
      const email=document.createElement('td');email.textContent=user.email||item.id;
      const role=document.createElement('td');role.textContent=user.customerType==='wholesale'?'Wholesale distributor':'Retail customer';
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
      control.append(select);row.append(email,role,control);rows.append(row);
    }
  }catch(error){
    console.error('Could not load admin data',error);
    setAdminMessage(`Could not load admin data. ${authError(error)}`);
  }
}

accountButton.addEventListener('click',()=>{
  if(auth.currentUser){if(isOwnerEmail(auth.currentUser.email)&&!auth.currentUser.emailVerified){showOwnerVerification();return}showMemberArea();return}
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
    const credential=await signInWithEmailAndPassword(auth,String(data.get('email')).trim(),String(data.get('password')));
    if(isOwnerEmail(credential.user.email)&&!credential.user.emailVerified){await sendEmailVerification(credential.user);showOwnerVerification()}
    else{dialog.close();showMemberArea()}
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
    if(isOwnerEmail(credential.user.email)){
      await sendEmailVerification(credential.user);
      showOwnerVerification();
      return;
    }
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
document.getElementById('continueAccount').addEventListener('click',async()=>{
  const user=auth.currentUser;
  if(!user){setMessage('Sign in to the owner account first.');return}
  const button=document.getElementById('continueAccount');button.disabled=true;setMessage('Checking email verification…');
  try{
    await reload(user);
    await getIdToken(user,true);
    if(!user.emailVerified){setMessage('The email is not verified yet. Open the verification link, then try again.');return}
    await refreshAccount(user);
    if(currentIsAdmin){dialog.close();showMemberArea();setMessage('Owner access is active.')}
    else setMessage('Verified, but this email is not on the owner list.');
  }catch(error){setMessage(authError(error))}
  finally{button.disabled=false}
});
document.getElementById('resendVerification').addEventListener('click',async()=>{
  if(!auth.currentUser){setMessage('Sign in to the owner account first.');return}
  try{await sendEmailVerification(auth.currentUser);setMessage('A new verification email has been sent.')}
  catch(error){setMessage(authError(error))}
});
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

onAuthStateChanged(auth,user=>{void refreshAccount(user)});
