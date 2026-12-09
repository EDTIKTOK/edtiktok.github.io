(()=>{const f=document.getElementById("supportMessageForm"),b=document.getElementById("supportSubmit"),s=document.getElementById("supportMessageStatus"),i=document.getElementById("supportFile"),label=document.getElementById("supportFileLabel"),notice=document.getElementById("supportFileNotice"),progress=document.getElementById("supportFileProgress"),sel=document.getElementById("supportLanguage"),base="https://growth-ai.edtiktok.workers.dev";if(!f||!b||!s||!i)return;

let grant="",validUntil=0,browserCheckPromise=null,counted=false;
const securityStatus={en:"Preparing a secure connection…",ru:"Подготавливаем защищённое соединение…",uk:"Готуємо захищене з’єднання…",kk:"Қауіпсіз қосылым дайындалуда…",zh:"正在准备安全连接…",hy:"Պատրաստվում է անվտանգ կապը…"};
async function browserTicket(){
 if(grant&&validUntil>Date.now()+5000)return grant;
 if(browserCheckPromise)return browserCheckPromise;
 browserCheckPromise=(async()=>{
  s.textContent=securityStatus[sel.value]||securityStatus.en;
  const challengeResponse=await fetch(base+"/browser-check",{method:"GET",credentials:"omit",cache:"no-store",redirect:"error"});
  const challenge=await challengeResponse.json().catch(()=>null);
  if(!challengeResponse.ok||!challenge||typeof challenge.nonce!=="string")throw Error(challenge?.error||(challengeResponse.status===429?"security_rate_limited":"security_check"));
  if(challenge.difficulty!==15||!Number.isSafeInteger(challenge.expires)||challenge.expires<=Date.now()||challenge.expires>Date.now()+130000)throw Error("security_challenge_invalid");
  const encoder=new TextEncoder();let solution=-1;
  for(let counter=0;counter<1000000;counter++){
   const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(challenge.nonce+":"+counter)));
   if(digest[0]===0&&(digest[1]&0xfe)===0){solution=counter;break;}
  }
  if(solution<0)throw Error("security_proof_failed");
  const verificationResponse=await fetch(base+"/browser-check",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({nonce:challenge.nonce,expires:challenge.expires,difficulty:challenge.difficulty,signature:challenge.signature,solution}),credentials:"omit",redirect:"error"});
  const result=await verificationResponse.json().catch(()=>null);
  if(!verificationResponse.ok||!result?.ticket||!Number.isSafeInteger(result.expires))throw Error(result?.error||(verificationResponse.status===429?"security_rate_limited":"security_check"));
  grant=result.ticket;validUntil=result.expires;
  if(!counted&&!navigator.globalPrivacyControl&&navigator.doNotTrack!=="1"&&window.doNotTrack!=="1"){
   counted=true;
   fetch(base+"/site-event",{method:"POST",headers:{"Content-Type":"text/plain","X-Browser-Ticket":grant},body:JSON.stringify({event:"page_open"}),credentials:"omit",redirect:"error"}).catch(()=>{});
  }
  return grant;
 })();
 try{return await browserCheckPromise}finally{browserCheckPromise=null}
}
const words={"en":["Attach a file (1 KB to 10 GB)","Files are stored on secure servers. Support receives a private link valid for 1 day. Do not upload dangerous files."],"ru":["Прикрепить файл (от 1 КБ до 10 ГБ)","Файлы хранятся на защищённых серверах. Поддержка получает закрытую ссылку на 1 день. Не загружайте опасные файлы."],"uk":["Прикріпити файл (від 1 КБ до 10 ГБ)","Файли зберігаються на захищених серверах. Підтримка отримує приватне посилання на 1 день. Не завантажуйте небезпечні файли."],"kk":["Файл тіркеу (1 КБ-тан 10 ГБ-қа дейін)","Файлдар қорғалған серверлерде сақталады. Қолдау қызметі 1 күнге жарамды жеке сілтеме алады. Қауіпті файлдарды жүктемеңіз."],"zh":["添加附件（1 KB 至 10 GB）","文件存储在安全服务器上。支持团队收到有效期为 1 天的私密链接。请勿上传危险文件。"],"hy":["Կցել ֆայլ (1 ԿԲ-ից մինչև 10 ԳԲ)","Ֆայլերը պահվում են պաշտպանված սերվերներում։ Աջակցությունը ստանում է 1 օր վավեր մասնավոր հղում։ Մի վերբեռնեք վտանգավոր ֆայլեր։"]};const sentMessages = {
  "en": "Message sent",
  "ru": "Сообщение отправлено",
  "uk": "Повідомлення надіслано",
  "kk": "Хабарлама жіберілді",
  "zh": "消息已发送",
  "hy": "Հաղորդագրությունն ուղարկվել է"
};
function sentMessage() { return sentMessages[sel.value] || sentMessages.en; }
function lang(){if(Object.values(sentMessages).includes(s.textContent))s.textContent=sentMessage();const w=words[sel.value]||words.en;label.textContent=w[0];notice.textContent=w[1]}lang();sel.addEventListener("change",lang);let cache=null;
async function post(path,body,key){const headers={"Content-Type":key&&path.includes("/part/")?"application/octet-stream":"text/plain"};if(path==="/files/start"||path==="/support-message")headers["X-Browser-Ticket"]=await browserTicket();if(key)headers.Authorization="Bearer "+key;const r=await fetch(base+path,{method:"POST",headers,body,credentials:"omit",redirect:"error"});const v=await r.json();if(!r.ok)throw Error(v.error||"upload_failed");return v}
async function attach(file){if(!file)return null;if(file.size<1000)throw Error("file_too_small");if(file.size>10000000000)throw Error("file_too_large");if(!cache||cache.file!==file){const d=await post("/files/start",JSON.stringify({name:file.name,size:file.size,consent:true}));cache={file,id:d.id,key:d.key,partSize:d.partSize,next:1,finished:false}}const a=cache;progress.hidden=false;progress.max=100;while((a.next-1)*a.partSize<file.size){const start=(a.next-1)*a.partSize,end=Math.min(file.size,start+a.partSize);await post("/files/part/"+a.id+"?n="+a.next,file.slice(start,end),a.key);a.next++;progress.value=Math.floor(end/file.size*100);s.textContent="Uploading / Загрузка: "+progress.value+"%"}if(!a.finished){await post("/files/finish/"+a.id,"",a.key);a.finished=true}return {id:a.id,key:a.key}}
i.addEventListener("change",()=>{cache=null;progress.hidden=true;progress.value=0});
f.addEventListener("submit",async e=>{e.preventDefault();if(b.disabled||!f.reportValidity())return;const d=new FormData(f),file=i.files[0],p={name:d.get("name"),email:d.get("email"),subject:d.get("subject"),username:d.get("model"),model:d.get("model"),version:d.get("version"),message:d.get("message"),consent:d.has("consent"),honeypot:d.get("website")||"",diagnostics:false};b.disabled=true;i.disabled=true;s.textContent="Sending… / Отправка…";try{if(file){p.attachment=await attach(file)}const v=await post("/support-message",JSON.stringify(p));if(v.sent!==true)throw Error("delivery");s.textContent=sentMessage();f.reset();cache=null;progress.hidden=true;progress.value=0}catch(e){const errors={en:["File must be at least 1 KB","File exceeds 10 GB","Daily upload limit reached","Delivery or upload not confirmed. Try again."],ru:["Файл должен быть не меньше 1 КБ","Файл больше 10 ГБ","Дневной лимит загрузки исчерпан","Отправка или загрузка не подтверждена. Попробуйте ещё раз."],uk:["Файл має бути не меншим за 1 КБ","Розмір файлу перевищує 10 ГБ","Денний ліміт завантаження вичерпано","Надсилання або завантаження не підтверджено. Спробуйте ще раз."],kk:["Файл кемінде 1 КБ болуы керек","Файл көлемі 10 ГБ-тан асады","Күнделікті жүктеу лимиті аяқталды","Жіберу немесе жүктеу расталмады. Қайталап көріңіз."],zh:["文件大小至少为 1 KB","文件超过 10 GB","已达到每日上传限制","发送或上传未获确认，请重试。"],hy:["Ֆայլի չափը պետք է լինի առնվազն 1 ԿԲ","Ֆայլը գերազանցում է 10 ԳԲ-ը","Օրվա վերբեռնման սահմանաչափը լրացել է","Ուղարկումը կամ վերբեռնումը չի հաստատվել։ Կրկին փորձեք։"]};const eText=errors[sel.value]||errors.en;s.textContent=e.message==="file_too_small"?eText[0]:e.message==="file_too_large"?eText[1]:e.message==="upload_limit"?eText[2]:eText[3]}finally{b.disabled=false;i.disabled=false}})})();