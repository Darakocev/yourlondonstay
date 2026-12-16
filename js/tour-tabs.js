(function(){
  var lg=document.documentElement.getAttribute('data-page-lang'),q=lg?'&lang='+lg:'',t=document.querySelectorAll('.tour-tabs button'),box=document.getElementById('tourBox'),l=document.getElementById('tourFull');
  // The 3D viewer is heavy, so it only loads when the guest asks for it.
  function show(u){var f=document.getElementById('tourFrame');
    if(!f){f=document.createElement('iframe');f.id='tourFrame';f.title='360° arrival guide and tour of YourLondonStay';f.setAttribute('allowfullscreen','');f.setAttribute('allow','fullscreen; gyroscope; accelerometer');box.innerHTML='';box.appendChild(f);}
    f.src=u;}
  if(q&&box.dataset.src.indexOf('lang=')<0){box.dataset.src+=q;if(l)l.href+=q;}
  document.getElementById('tourStart').addEventListener('click',function(){show(box.dataset.src);});
  t.forEach(function(b){b.addEventListener('click',function(){t.forEach(function(x){x.setAttribute('aria-selected',x===b?'true':'false')});var u='/3d-tour/?route='+b.dataset.route+q;box.dataset.src=u;l.href=u;if(document.getElementById('tourFrame'))show(u);});});
})();
