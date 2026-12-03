(function(){var t=document.querySelectorAll('.tour-tabs button'),f=document.getElementById('tourFrame'),l=document.getElementById('tourFull');
t.forEach(function(b){b.addEventListener('click',function(){t.forEach(function(x){x.setAttribute('aria-selected',x===b?'true':'false')});var u='/3d-tour/?route='+b.dataset.route;f.src=u;l.href=u;});});})();
