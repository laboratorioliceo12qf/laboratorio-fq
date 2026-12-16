'use strict';
const $ = id => document.getElementById(id);
const message = text => { $('message').textContent = text; };
const roles = [['administradores','Administrador'],['docentes','Docente'],['direccion','Dirección']];
let client, account, teams;
function showLogin(text='') { $('home').hidden=true; $('login').hidden=false; $('greeting').textContent=''; $('role').textContent=''; message(text); }
async function checkAccess() {
  const user=await account.get();
  const result=await teams.list();
  const role=roles.find(([id])=>result.teams.some(t=>t.$id===id));
  if(!role){
    try { await account.deleteSession({sessionId:'current'}); } catch { throw new Error('Cuenta no autorizada. No se pudo cerrar la sesión; consulta al administrador.'); }
    throw new Error('Cuenta sin equipo autorizado. Consulta al administrador.');
  }
  $('role').textContent=role[1]; $('greeting').textContent='Bienvenido, '+(user.name||'usuario');
  $('homeMessage').textContent=''; $('login').hidden=true; $('home').hidden=false;
}
function errorMessage(e){ if(e?.type==='user_more_factors_required') return 'Esta versión piloto todavía no admite el segundo factor. Consulta al administrador.'; if(e?.code===401) return 'No se pudo autenticar la cuenta. Verifica tus credenciales o consulta al administrador.'; if(e?.code===429) return 'Demasiados intentos. Intenta más tarde.'; return e?.message?.startsWith('Cuenta ') ? e.message : 'No se pudo completar la conexión. Verifica el dominio registrado y vuelve a intentar.'; }
async function init(){
  if(!window.Appwrite){message('No se pudo cargar el SDK de Appwrite. Recarga la página.'); return;}
  client=new Appwrite.Client().setEndpoint('https://fra.cloud.appwrite.io/v1').setProject('6b218342001b3f6576ec');
  account=new Appwrite.Account(client); teams=new Appwrite.Teams(client);
  $('form').addEventListener('submit',async ev=>{
    ev.preventDefault(); $('submit').disabled=true; message('Verificando acceso…');
    try { await account.createEmailPasswordSession({email:$('email').value.trim(),password:$('password').value}); await checkAccess(); }
    catch(e){ if(e?.type==='user_session_already_exists'){ try{await checkAccess();return;}catch(err){e=err;} } showLogin(errorMessage(e)); }
    finally{$('password').value='';$('submit').disabled=false;}
  });
  $('logout').addEventListener('click',async()=>{ $('logout').disabled=true; try{await account.deleteSession({sessionId:'current'});showLogin('Sesión cerrada.');}catch(e){$('homeMessage').textContent='No se pudo cerrar la sesión. Intenta nuevamente.';}finally{$('logout').disabled=false;} });
  try { if(typeof client.ping==='function') await client.ping(); } catch { /* Login reports connection issues separately. */ }
  try{await checkAccess();}catch(e){showLogin(e?.code===401?'':errorMessage(e));}finally{$('submit').disabled=false;}
}
init();
