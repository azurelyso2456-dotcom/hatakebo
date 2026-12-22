/* This worker setup caches public files only; it never uploads garden records.
   The separate page analytics tag is not cached by the offline worker. */
(function(){
  function status(value){window.hatakeboOfflineStatus=value;window.dispatchEvent(new Event('hatakebo-offline-status'));}
  status('preparing');
  if(!('serviceWorker' in navigator)||!window.isSecureContext){status('unavailable');return;}
  var checking=false;
  async function check(){
    if(checking)return;checking=true;
    try {
      var registration=await navigator.serviceWorker.getRegistration();
      var worker=registration&&registration.active;
      if(!worker){status(navigator.onLine?'preparing':'unavailable');return;}
      function message(type){return new Promise(function(resolve){
        var channel=new MessageChannel(),timer=setTimeout(function(){channel.port1.close();resolve(false);},type==='PREPARE_LANGUAGE'?60000:5000);
        channel.port1.onmessage=function(e){clearTimeout(timer);channel.port1.close();resolve(e.data&&e.data.ready===true);};
        worker.postMessage({type:type,lang:document.documentElement.lang},[channel.port2]);
      });}
      var ready=await message('CHECK_OFFLINE');
      if(!ready&&navigator.onLine){
        status('preparing');
        ready=await message('PREPARE_LANGUAGE');
      }
      status(ready?(navigator.onLine?'ready':'offline'):'unavailable');
    }catch(e){status('unavailable');}finally{checking=false;}
  }
  let registering=false, retries=0, retryTimer;
  function retry(){
    if(!navigator.onLine||retries>=2||retryTimer)return;
    retryTimer=setTimeout(()=>{retryTimer=null;register();},[3000,15000][retries++]);
  }
  async function register(){
    if(registering)return;
    registering=true;
    // Do not fetch the three atlases again during initial installation.
    if(!navigator.serviceWorker.controller)await window.hatakeboArtReady;
    return navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(function(reg){
    check();
    function watch(worker){
      if(!worker)return;
      worker.addEventListener('statechange',function(){
        if(worker.state==='activated'){retries=0;check();}
        if(worker.state==='redundant'){
          if(reg.active)check();
          else {status('unavailable');retry();}
        }
      });
    }
    watch(reg.installing);reg.addEventListener('updatefound',function(){watch(reg.installing);});
    navigator.serviceWorker.ready.then(check);
  }).catch(function(){status('unavailable');retry();}).finally(()=>{registering=false;});}
  if(document.readyState==='complete')register();
  else window.addEventListener('load',register,{once:true});
  navigator.serviceWorker.addEventListener('controllerchange',check);
  window.addEventListener('online',async function(){
    retries=0;
    try{
      const reg=await navigator.serviceWorker.getRegistration();
      if(!reg?.active){status('preparing');await window.hatakeboLoadArt?.();await register();}
      else{check();reg.update().catch(()=>{});}
    }catch(_){status('unavailable');retry();}
  });
  window.addEventListener('offline',check);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)check();});
})();
