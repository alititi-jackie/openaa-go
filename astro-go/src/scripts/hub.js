

document.addEventListener('DOMContentLoaded',function(){
document.querySelectorAll('.idx-sec').forEach(function(sec){
  var h2=sec.querySelector('h2'),ul=sec.querySelector('ul');
  h2.insertAdjacentHTML('beforeend','<span class="cnt">'+ul.querySelectorAll('li').length+'篇</span><span class="chev">\u25BE</span>');
  h2.setAttribute('role','button');h2.setAttribute('tabindex','0');
  function sync(){h2.setAttribute('aria-expanded',sec.classList.contains('collapsed')?'false':'true');}
  function toggle(){sec.classList.toggle('collapsed');sync();}
  h2.addEventListener('click',toggle);
  h2.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}});
  sync();
});
(function(){var t=document.getElementById((location.hash||'').slice(1));if(t&&t.classList.contains('idx-sec')){t.classList.remove('collapsed');t.querySelector('h2').setAttribute('aria-expanded','true');}})();

});
