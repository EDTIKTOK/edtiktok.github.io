(()=>{
function cleanupLegacyPwa() {
 const scopePath = location.pathname.startsWith("/growth-ai/") ? "/growth-ai/" : "/";
 const expectedScope = new URL(scopePath, location.origin).href;
 if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations()
   .then(registrations => Promise.all(
    registrations.filter(registration => registration.scope === expectedScope)
     .map(registration => registration.unregister())
   ))
   .catch(() => {});
 }
 if ("caches" in window) {
  caches.keys()
   .then(keys => Promise.all(
    keys.filter(key => key.startsWith("ed-tiktok-pwa-shell-"))
     .map(key => caches.delete(key))
   ))
   .catch(() => {});
 }
}
cleanupLegacyPwa();
const f=document.getElementById("supportMessageForm"),b=document.getElementById("supportSubmit"),s=document.getElementById("supportMessageStatus"),i=document.getElementById("supportFile"),label=document.getElementById("supportFileLabel"),notice=document.getElementById("supportFileNotice"),progress=document.getElementById("supportFileProgress"),sel=document.getElementById("supportLanguage"),base="https://growth-ai.edtiktok.workers.dev";if(!f||!b||!s||!i)return;

const gate = document.getElementById("browserCheck");
const panel = document.getElementById("technicalSupport");
const title = document.getElementById("checkTitle");
const status = document.getElementById("checkStatus");
const retry = document.getElementById("checkRetry");
const gateWords = {
 en:["Verifying browser…","You're not a robot, right?","Verification unavailable. Please try again.","Try again","Cloudflare is retrying the browser check…","Try Incognito, disable VPN/proxy and blocking extensions, or switch networks."],
 ru:["Проверяем браузер…","Подтвердите, что вы человек.","Проверка недоступна. Попробуйте ещё раз.","Повторить","Cloudflare повторяет проверку браузера…","Попробуйте режим инкогнито, отключите VPN/прокси и блокирующие расширения либо смените сеть."],
 uk:["Перевіряємо браузер…","Підтвердьте, що ви людина.","Перевірка недоступна. Спробуйте ще раз.","Повторити","Cloudflare повторює перевірку браузера…","Спробуйте режим інкогніто, вимкніть VPN/проксі та блокувальні розширення або змініть мережу."],
 kk:["Браузер тексерілуде…","Адам екеніңізді растаңыз.","Тексеру қолжетімсіз. Қайталап көріңіз.","Қайталау","Cloudflare браузерді қайта тексеріп жатыр…","Инкогнито режимін қолданып көріңіз, VPN/проксиді және бұғаттаушы кеңейтімдерді өшіріңіз немесе желіні өзгертіңіз."],
 zh:["正在验证浏览器…","请确认您是真人。","暂时无法验证，请重试。","重试","Cloudflare 正在重试浏览器验证…","请尝试无痕模式，关闭 VPN/代理和拦截类扩展，或切换网络。"],
 hy:["Ստուգվում է դիտարկիչը…","Հաստատեք, որ մարդ եք։","Ստուգումն անհասանելի է։ Կրկին փորձեք։","Կրկին փորձել","Cloudflare-ը կրկնում է դիտարկչի ստուգումը…","Փորձեք ինկոգնիտո ռեժիմը, անջատեք VPN-ը/պրոքսին և արգելափակող ընդլայնումները կամ փոխեք ցանցը։"]
};
let counted = false;
let grant = "", validUntil = 0, widget, failed = false, started = false, generation = 0, retryableErrors = 0;
let turnstileLoadPromise;
function loadTurnstileOnce() {
 if (window.turnstile) return Promise.resolve();
 if (turnstileLoadPromise) return turnstileLoadPromise;
 turnstileLoadPromise = new Promise((resolve, reject) => {
  const script = document.createElement("script");
  script.id = "turnstileLoader";
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.async = true; script.defer = true;
  let settled = false;
  const finish = error => {
   if (settled) return;
   settled = true;
   clearTimeout(timer);
   if (error) { script.remove(); reject(error); return; }
   if (window.turnstile) resolve();
   else { script.remove(); reject(Error("turnstile_api_missing")); }
  };
  const timer = setTimeout(() => finish(Error("script_load_timeout")), 12000);
  script.addEventListener("load", () => finish(), { once: true });
  script.addEventListener("error", () => finish(Error("script_load_failed")), { once: true });
  document.head.appendChild(script);
 }).finally(() => { turnstileLoadPromise = null; });
 return turnstileLoadPromise;
}
function gateText() {
 const w = gateWords[sel.value] || gateWords.en;
 title.textContent = w[0]; status.textContent = w[failed ? 2 : 1]; retry.textContent = w[3];
}
function showError(code) {
 failed = true; gateText();
 if (code !== undefined && code !== null) {
  const value = String(code).slice(0,32);
  const w = gateWords[sel.value] || gateWords.en;
  const detail = "Cloudflare verification failed (" + value + ").";
  status.textContent = detail + " " + w[2] + (/^(300|600)/.test(value) ? " " + w[5] : "");
  console.warn("[Turnstile] Verification failed:", code);
 }
 retry.hidden = false;
}
function startCheck() {
 const attempt = ++generation;
 started = true; failed = false; retryableErrors = 0; retry.hidden = true; gateText();
 if (widget !== undefined) {
  try { window.turnstile?.remove(widget); } catch (error) { console.warn("[Turnstile] Widget cleanup failed:", error); }
  widget = undefined;
 }
 function render() {
  if (attempt !== generation) return;
  if (!window.turnstile) { showError("turnstile_api_missing"); return; }
  try {
   widget = window.turnstile.render("#turnstileWidget", {
    sitekey: "0x4AAAAAAGZ7kCrFLC0S-c2n", action:"support_entry", language:({en:"en",ru:"ru",uk:"uk",kk:"en",zh:"zh",hy:"en"}[sel.value]||"en"), retry:"auto", "retry-interval":8000,
    callback: async token => {
     try {
      const result = await fetch(base + "/browser-check", {method:"POST",headers:{"Content-Type":"text/plain"},body:token,credentials:"omit",redirect:"error"});
      if (!result.ok) throw Error();
      const data = await result.json();
      if (attempt !== generation || !data.ticket) return;
      grant = data.ticket; validUntil = data.expires;
      gate.hidden = true; panel.hidden = false;
      window.dispatchEvent(new Event("support-verified"));
      if (!counted && !navigator.globalPrivacyControl && navigator.doNotTrack !== "1" && window.doNotTrack !== "1") {
       counted = true;
       fetch(base + "/site-event", {method:"POST",headers:{"Content-Type":"text/plain","X-Browser-Ticket":grant},body:JSON.stringify({event:"page_open"}),credentials:"omit",redirect:"error"}).catch(()=>{});
      }
     } catch { if (attempt === generation) showError("browser_ticket_rejected"); }
    },
    "error-callback": code => {
     if (attempt !== generation) return true;
     const value = String(code);
     const canRetry = /^(200500|300[0-9]+|600[0-9]+|110600|110620)$/.test(value);
     if (canRetry && ++retryableErrors <= 2) {
      status.textContent = (gateWords[sel.value] || gateWords.en)[4];
      console.warn("[Turnstile] Retryable error; allowing automatic retry:", code, "attempt", retryableErrors);
      return false;
     }
     showError(code);
     return true;
    },
    "expired-callback": () => { if (attempt === generation && !gate.hidden) showError("turnstile_token_expired"); }
   });
  } catch (error) {
   console.error("[Turnstile] Widget initialization failed:", error);
   showError("turnstile_render_failed");
  }
 }
 if (window.turnstile) { render(); return; }
 const loadAndRender = async () => {
  let lastError = "script_load_failed";
  for (let retryNo = 0; retryNo < 3; retryNo++) {
   try {
    await loadTurnstileOnce();
    if (attempt !== generation) return;
    render();
    return;
   } catch (error) {
    if (attempt !== generation) return;
    lastError = String(error?.message || "script_load_failed");
    if (retryNo < 2) {
     status.textContent = (gateWords[sel.value] || gateWords.en)[4];
     await new Promise(resolve => setTimeout(resolve, 500 * (retryNo + 1)));
    }
   }
  }
  if (attempt === generation) showError(lastError);
 };
 void loadAndRender();
}
async function browserTicket() {
 if (grant && validUntil > Date.now() + 5000) return grant;
 const ready = new Promise(resolve => window.addEventListener("support-verified", () => resolve(grant), {once:true}));
 if (gate.hidden || !started) { gate.hidden = false; panel.hidden = true; startCheck(); }
 return ready;
}
gate.hidden = false;
panel.hidden = true;
retry.addEventListener("click", startCheck);
startCheck();
sel.addEventListener("change", () => { if (started && !gate.hidden) startCheck(); });

const words={"en":["Attach a file (1 KB to 10 GB)","Files are stored on secure servers. Support receives a private link valid for 1 day. Do not upload dangerous files."],"ru":["Прикрепить файл (от 1 КБ до 10 ГБ)","Файлы хранятся на защищённых серверах. Поддержка получает закрытую ссылку на 1 день. Не загружайте опасные файлы."],"uk":["Прикріпити файл (від 1 КБ до 10 ГБ)","Файли зберігаються на захищених серверах. Підтримка отримує приватне посилання на 1 день. Не завантажуйте небезпечні файли."],"kk":["Файл тіркеу (1 КБ-тан 10 ГБ-қа дейін)","Файлдар қорғалған серверлерде сақталады. Қолдау қызметі 1 күнге жарамды жеке сілтеме алады. Қауіпті файлдарды жүктемеңіз."],"zh":["添加附件（1 KB 至 10 GB）","文件存储在安全服务器上。支持团队收到有效期为 1 天的私密链接。请勿上传危险文件。"],"hy":["Կցել ֆայլ (1 ԿԲ-ից մինչև 10 ԳԲ)","Ֆայլերը պահվում են պաշտպանված սերվերներում։ Աջակցությունը ստանում է 1 օր վավեր մասնավոր հղում։ Մի վերբեռնեք վտանգավոր ֆայլեր։"]};const sentMessages = {
  "en": "Message sent",
  "ru": "Сообщение отправлено",
  "uk": "Повідомлення надіслано",
  "kk": "Хабарлама жіберілді",
  "zh": "消息已发送",
  "hy": "Հաղորդագրությունն ուղարկվել է"
};
function sentMessage() { return sentMessages[sel.value] || sentMessages.en; }
function lang(){if(Object.values(sentMessages).includes(s.textContent))s.textContent=sentMessage();const w=words[sel.value]||words.en;label.textContent=w[0];notice.textContent=w[1]}lang();sel.addEventListener("change",lang);let cache=null,resolvedIPv4="";
const ipv4Checks=[["https://api4.ipify.org?format=json","json"],["https://ipv4.icanhazip.com/","text"],["https://checkip.amazonaws.com/","text"],["https://v4.ident.me/","text"]];
const ipv4Valid=value=>{const match=String(value||"").trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);return match&&match.slice(1).every(part=>Number(part)<=255)?match[0]:""};
for(const [url,kind] of ipv4Checks){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),2500);fetch(url,{cache:"no-store",credentials:"omit",mode:"cors",signal:controller.signal}).then(async response=>{if(!response.ok)return "";const value=kind==="json"?(await response.json()).ip:await response.text();return ipv4Valid(value)}).then(ip=>{if(ip&&!resolvedIPv4)resolvedIPv4=ip}).catch(()=>{}).finally(()=>clearTimeout(timer))}
async function post(path,body,key){const headers={"Content-Type":key&&path.includes("/part/")?"application/octet-stream":"text/plain"};if(path==="/files/start"||path==="/support-message")headers["X-Browser-Ticket"]=await browserTicket();if(key)headers.Authorization="Bearer "+key;const r=await fetch(base+path,{method:"POST",headers,body,credentials:"omit",redirect:"error"});const v=await r.json();if(!r.ok)throw Error(v.error||"upload_failed");return v}
async function attach(file){if(!file)return null;if(file.size<1000)throw Error("file_too_small");if(file.size>10000000000)throw Error("file_too_large");if(!cache||cache.file!==file){const d=await post("/files/start",JSON.stringify({name:file.name,size:file.size,consent:true}));cache={file,id:d.id,key:d.key,partSize:d.partSize,next:1,finished:false}}const a=cache;progress.hidden=false;progress.max=100;while((a.next-1)*a.partSize<file.size){const start=(a.next-1)*a.partSize,end=Math.min(file.size,start+a.partSize);await post("/files/part/"+a.id+"?n="+a.next,file.slice(start,end),a.key);a.next++;progress.value=Math.floor(end/file.size*100);s.textContent="Uploading / Загрузка: "+progress.value+"%"}if(!a.finished){await post("/files/finish/"+a.id,"",a.key);a.finished=true}return {id:a.id,key:a.key}}
i.addEventListener("change",()=>{cache=null;progress.hidden=true;progress.value=0});
f.addEventListener("submit",async e=>{e.preventDefault();if(b.disabled||!f.reportValidity())return;const d=new FormData(f),file=i.files[0],clientIPv4=resolvedIPv4;const p={name:d.get("name"),email:d.get("email"),subject:d.get("subject"),username:d.get("model"),model:d.get("model"),version:d.get("version"),message:d.get("message"),consent:d.has("consent"),diagnostics:false,clientIPv4,clientUserAgent:String(navigator.userAgent||"").slice(0,500)};b.disabled=true;i.disabled=true;s.textContent="Sending… / Отправка…";try{if(file){p.attachment=await attach(file)}const v=await post("/support-message",JSON.stringify(p));if(v.sent!==true)throw Error("delivery");s.textContent=sentMessage();f.reset();cache=null;progress.hidden=true;progress.value=0}catch(e){const errors={en:["File must be at least 1 KB","File exceeds 10 GB","Daily upload limit reached","Delivery or upload not confirmed. Try again."],ru:["Файл должен быть не меньше 1 КБ","Файл больше 10 ГБ","Дневной лимит загрузки исчерпан","Отправка или загрузка не подтверждена. Попробуйте ещё раз."],uk:["Файл має бути не меншим за 1 КБ","Розмір файлу перевищує 10 ГБ","Денний ліміт завантаження вичерпано","Надсилання або завантаження не підтверджено. Спробуйте ще раз."],kk:["Файл кемінде 1 КБ болуы керек","Файл көлемі 10 ГБ-тан асады","Күнделікті жүктеу лимиті аяқталды","Жіберу немесе жүктеу расталмады. Қайталап көріңіз."],zh:["文件大小至少为 1 KB","文件超过 10 GB","已达到每日上传限制","发送或上传未获确认，请重试。"],hy:["Ֆայլի չափը պետք է լինի առնվազն 1 ԿԲ","Ֆայլը գերազանցում է 10 ԳԲ-ը","Օրվա վերբեռնման սահմանաչափը լրացել է","Ուղարկումը կամ վերբեռնումը չի հաստատվել։ Կրկին փորձեք։"]};const eText=errors[sel.value]||errors.en;s.textContent=e.message==="file_too_small"?eText[0]:e.message==="file_too_large"?eText[1]:e.message==="upload_limit"?eText[2]:eText[3]}finally{b.disabled=false;i.disabled=false}})})();