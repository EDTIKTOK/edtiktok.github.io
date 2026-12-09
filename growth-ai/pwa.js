(()=>{"use strict";
const button=document.getElementById("installAppButton"),help=document.getElementById("installAppHelp"),lang=document.getElementById("supportLanguage");
if(!button||!help)return;let installEvent=null;
const copy={
en:["Install app","To install on iPhone: open this page in Safari, tap Share, then Add to Home Screen. On Android or desktop, use the browser menu and choose Install app or Add to Home screen."],
ru:["Установить приложение","На iPhone откройте сайт в Safari, нажмите «Поделиться», затем «На экран Домой». На Android или компьютере откройте меню браузера и выберите «Установить приложение» или «Добавить на главный экран»."],
uk:["Встановити застосунок","На iPhone відкрийте сайт у Safari, натисніть «Поділитися», потім «На початковий екран». На Android або комп’ютері відкрийте меню браузера та виберіть «Установити застосунок»."],
kk:["Қолданбаны орнату","iPhone құрылғысында сайтты Safari-де ашып, «Бөлісу», содан кейін «Негізгі экранға қосу» түймесін басыңыз. Android немесе компьютерде браузер мәзірінен «Қолданбаны орнату» таңдаңыз."],
zh:["安装应用","在 iPhone 上使用 Safari 打开网站，点按“分享”，然后选择“添加到主屏幕”。在 Android 或电脑上，打开浏览器菜单并选择“安装应用”或“添加到主屏幕”。"],
hy:["Տեղադրել հավելվածը","iPhone-ում բացեք կայքը Safari-ով, սեղմեք «Կիսվել», ապա «Ավելացնել հիմնական էկրանին»։ Android-ում կամ համակարգչում բացեք զննարկչի ընտրացանկը և ընտրեք «Տեղադրել հավելվածը»։"]
};
function strings(){return copy[(lang&&lang.value)||"en"]||copy.en}
button.textContent=strings()[0];if(lang)lang.addEventListener("change",()=>button.textContent=strings()[0]);
window.addEventListener("beforeinstallprompt",e=>{
  e.preventDefault();
  installEvent=e;
  button.hidden=false;
  help.hidden=true;
});
button.addEventListener("click",async()=>{
  const promptEvent=installEvent;
  if(promptEvent){
    installEvent=null;
    button.disabled=true;
    try{
      await promptEvent.prompt();
      const choice=await promptEvent.userChoice;
      if(choice.outcome==="accepted") help.hidden=true;
    }catch(error){
      console.error("PWA installation prompt failed:",error);
    }finally{
      button.disabled=false;
      button.hidden=true;
    }
    return;
  }
  help.hidden=!help.hidden;
  help.textContent=strings()[1];
});
window.addEventListener("appinstalled",()=>{
  installEvent=null;
  button.hidden=true;
  help.hidden=true;
});
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"}).catch(error=>console.error("Service worker registration failed:",error)));
})();