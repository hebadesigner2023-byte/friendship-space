import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Public browser configuration. Never place a secret/service_role key here.
const SUPABASE_URL = 'https://dgtquniooxehmparmnqk.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_DFbtf2JPS55XOmpqpjIL2A_HLtd_JIY';
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const ALLOWED_EMAILS = ['hebadesigner2023@gmail.com', 'mazozaunity@gmail.com'];
const $ = id => document.getElementById(id);
let activeSpaceId = null;
let currentMembership = null;
let channels = [];
let refreshTimer = null;
const show = (id, visible) => $(id).classList.toggle('hidden', !visible);
const msg = (id, text) => { $(id).textContent = text; };
const friendly = e => ({
  'Invalid login credentials':'البريد أو كلمة المرور غير صحيحة.',
  'Email not confirmed':'يجب تأكيد البريد الإلكتروني أولاً.',
  'User already registered':'هذا البريد مسجل مسبقاً.',
  'Password should be at least 6 characters':'كلمة المرور يجب أن تكون 6 أحرف على الأقل.'
}[e?.message] || e?.message || 'حدث خطأ. حاولي مرة أخرى.');

$('login').onclick = async () => {
  const email = $('email').value.trim().toLowerCase();
  const password = $('password').value;
  if (!ALLOWED_EMAILS.includes(email)) return msg('authMsg','هذا الموقع خاص بهبة ومعزوزة فقط.');
  if (!email || !password) return msg('authMsg','أدخلي البريد الإلكتروني وكلمة المرور.');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  msg('authMsg', error ? friendly(error) : 'تم تسجيل الدخول بنجاح ❤️');
};
$('resetPassword').onclick = async () => {
  const email = $('email').value.trim().toLowerCase();
  if (!ALLOWED_EMAILS.includes(email)) return msg('authMsg','اكتبي بريد هبة أو معزوزة أولاً.');
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin });
  msg('authMsg', error ? friendly(error) : 'إذا كان الحساب موجوداً، ستصلك رسالة لإعادة تعيين كلمة المرور.');
};
$('logout').onclick = async () => { await supabase.auth.signOut(); };

document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  $(b.dataset.view).classList.add('active');
});

async function loadMembership(user) {
  const { data, error } = await supabase.from('memberships')
    .select('id,space_id,user_id,email,display_name,role').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  if (!data || !ALLOWED_EMAILS.includes((user.email || '').toLowerCase())) throw new Error('هذا الحساب غير مدعو إلى مساحة الصداقة.');
  currentMembership = data;
  activeSpaceId = data.space_id;
  $('who').textContent = data.display_name;
  $('role').textContent = data.role === 'owner' ? 'مالكة المساحة' : 'عضوة';
}
function stopLive() {
  channels.forEach(ch => supabase.removeChannel(ch)); channels = [];
  if (refreshTimer) clearInterval(refreshTimer);
}
function subscribeTable(table, callback) {
  const ch = supabase.channel(`friendship-${table}-${activeSpaceId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table, filter: `space_id=eq.${activeSpaceId}` }, callback)
    .subscribe();
  channels.push(ch);
}
async function startLiveData() {
  stopLive();
  await Promise.all([loadMessages(), loadPhotos(), loadNotes(), loadChallenges()]);
  for (const table of ['messages','photos','notes','challenges']) subscribeTable(table, () => {
    if (table === 'messages') loadMessages();
    if (table === 'photos') loadPhotos();
    if (table === 'notes') loadNotes();
    if (table === 'challenges') loadChallenges();
  });
}
function addText(parent, tag, text, className='') { const el=document.createElement(tag); el.textContent=text; if(className) el.className=className; parent.append(el); return el; }
async function loadMessages() {
  const { data, error } = await supabase.from('messages').select('*').eq('space_id',activeSpaceId).order('created_at',{ascending:true});
  if(error) return console.error(error);
  const el=$('messages'); el.replaceChildren();
  (data||[]).forEach(m=>{const b=document.createElement('div');b.className='bubble'+(m.sender_id===currentMembership.user_id?' mine':'');b.textContent=m.body;addText(b,'small',m.email || (m.sender_id===currentMembership.user_id?'أنتِ':'صديقتك'));el.append(b);});
  el.scrollTop=el.scrollHeight;
}
$('sendForm').onsubmit = async e => {
  e.preventDefault(); const body=$('messageInput').value.trim(); if(!body)return;
  const {error}=await supabase.from('messages').insert({space_id:activeSpaceId,sender_id:currentMembership.user_id,body});
  if(error) alert(friendly(error)); else $('messageInput').value='';
};
async function loadPhotos() {
  const {data,error}=await supabase.from('photos').select('*').eq('space_id',activeSpaceId).order('created_at',{ascending:false});
  if(error)return console.error(error);
  const el=$('gallery');el.replaceChildren();
  for(const p of data||[]){
    const {data:signed,error:sErr}=await supabase.storage.from('friendship-photos').createSignedUrl(p.storage_path,3600);
    if(sErr){console.error(sErr);continue;}
    const card=document.createElement('div');card.className='photo';const img=document.createElement('img');img.src=signed.signedUrl;img.alt='ذكرى مشتركة';
    addText(card,'p',p.caption||'ذكرى حلوة ♡');addText(card,'small',p.uploader_id===currentMembership.user_id?'أضيفت بواسطتك':'أضيفتها صديقتك');card.prepend(img);el.append(card);
  }
}
$('uploadPhoto').onclick=async()=>{
  const file=$('photoFile').files[0];if(!file)return msg('uploadMsg','اختاري صورة أولاً.');
  if(file.size>8*1024*1024)return msg('uploadMsg','حجم الصورة يجب أن يكون أقل من 8 ميغابايت.');
  if(!file.type.startsWith('image/'))return msg('uploadMsg','اختاري ملف صورة صالحاً.');
  msg('uploadMsg','جاري رفع الصورة...');
  const safe=file.name.replace(/[^a-z0-9._-]/gi,'_');
  const path=`${activeSpaceId}/${currentMembership.user_id}/${Date.now()}-${safe}`;
  const {error:upErr}=await supabase.storage.from('friendship-photos').upload(path,file,{contentType:file.type,upsert:false});
  if(upErr)return msg('uploadMsg',friendly(upErr));
  const {error:rowErr}=await supabase.from('photos').insert({space_id:activeSpaceId,uploader_id:currentMembership.user_id,storage_path:path,caption:$('photoCaption').value.trim()});
  if(rowErr){await supabase.storage.from('friendship-photos').remove([path]);return msg('uploadMsg',friendly(rowErr));}
  $('photoFile').value='';$('photoCaption').value='';msg('uploadMsg','انضافت الصورة للألبوم بنجاح 💗');
};
async function loadNotes(){
  const {data,error}=await supabase.from('notes').select('*').eq('space_id',activeSpaceId).order('created_at',{ascending:false});if(error)return console.error(error);
  const el=$('notesList');el.replaceChildren();(data||[]).forEach(n=>{const card=document.createElement('div');card.className='box';addText(card,'h3','💌 '+n.title);addText(card,'p',n.body);addText(card,'small',n.email||'صديقتك','notice');el.append(card);});
}
$('sendNote').onclick=async()=>{const title=$('noteTitle').value.trim(),body=$('noteBody').value.trim();if(!title||!body)return alert('اكتبي عنوان الرسالة ومحتواها.');const {error}=await supabase.from('notes').insert({space_id:activeSpaceId,sender_id:currentMembership.user_id,title,body});if(error)alert(friendly(error));else{$('noteTitle').value='';$('noteBody').value='';alert('وصل الظرف 💌');}};
async function loadChallenges(){
  const {data,error}=await supabase.from('challenges').select('*').eq('space_id',activeSpaceId).order('created_at',{ascending:true});if(error)return console.error(error);
  const el=$('challengeList');el.replaceChildren();(data||[]).forEach(c=>{const row=document.createElement('div');row.className='box challenge';const cb=document.createElement('input');cb.type='checkbox';cb.checked=!!c.done;cb.onchange=async()=>{const {error}=await supabase.from('challenges').update({done:cb.checked,done_by:currentMembership.user_id}).eq('id',c.id);if(error){cb.checked=!cb.checked;alert(friendly(error));}};const p=document.createElement('p');p.textContent=c.text;row.append(cb,p);el.append(row);});
}
async function seedChallenges(){
 const defaults=['☕ قعدة قهوة ونحكي عن كل الأخبار','📸 نلتقط صورة جديدة ونضيفها للألبوم','😂 نبعت أغرب صورة محفوظة عنا','💌 كل وحدة تكتب للتانية رسالة بدون مناسبة','🫶 نطمن على بعض حتى بأيام الانشغال'];
 const {data,error}=await supabase.from('challenges').select('id').eq('space_id',activeSpaceId).limit(1);if(error)throw error;
 if(!data.length){const rows=defaults.map(text=>({space_id:activeSpaceId,text,done:false,created_by:currentMembership.user_id}));const {error:insertErr}=await supabase.from('challenges').insert(rows);if(insertErr)throw insertErr;}
}
async function onSession(session){
 stopLive();const user=session?.user;show('authScreen',!user);show('app',!!user);
 if(!user)return;
 try{await loadMembership(user);await seedChallenges();await startLiveData();}
 catch(e){console.error(e);msg('authMsg',friendly(e));await supabase.auth.signOut();}
}
supabase.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>onSession(session),0);});
const {data:{session}}=await supabase.auth.getSession();await onSession(session);
