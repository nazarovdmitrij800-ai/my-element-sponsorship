(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const menu = $('#menu');
  const toggle = $('.burger');
  function showMenu(open) {
    menu.classList.toggle('shown',open);
    toggle.setAttribute('aria-expanded',String(open));
  }
  toggle.addEventListener('click',()=>showMenu(!menu.classList.contains('shown')));
  document.addEventListener('click',event=>{if (!toggle.contains(event.target)) showMenu(false)});
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && menu.classList.contains('shown')) {showMenu(false);toggle.focus()}
  });
  const hero = $('.hero');
  const ball = $('.ball');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover)');
  hero.addEventListener('pointermove',event=>{
    if(!motion.matches || event.pointerType==='touch') return;
    const r=hero.getBoundingClientRect();
    const x=(event.clientX-r.left)/r.width-.5, y=(event.clientY-r.top)/r.height-.5;
    ball.style.transform='translate('+x*23+'px,'+y*17+'px) rotate('+x*14+'deg)';
  });
  hero.addEventListener('pointerleave',()=>{ball.style.transform=''});

  const form=$('#application');
  const {goal,position,schedule,adult,player,area}=form.elements;
  const choices={
    solo:{guide:'Выбери позицию на поле или впиши свою в анкету.',role:'Моя позиция',example:'Например, вратарь'},
    group:{guide:'Остались с друзьями без команды? Достаточно одной заявки от всей группы.',role:'Сколько вас и кого ищете',example:'Нас трое, нужен вратарь и два защитника',note:'Если хотите играть вместе в новом составе, укажите это в заявке. Постараемся найти вариант для всех.'},
    start:{guide:'Хочешь стать капитаном? Расскажи, кого ищешь в свой новый состав.',role:'Кого хочу собрать',example:'Собираю команду для игры 5 на 5',note:'Укажи удобное время и место. Когда найдём игроков со схожим расписанием, поможем вам познакомиться.'},
    sponsor:{guide:'Подайте заявку от команды. Менеджер MY ELEMENT обсудит с вами условия поддержки.',role:'Название и число игроков',example:'ФК Восход, 12 игроков',time:'Как часто играете и какая поддержка нужна',when:'Раз в неделю, нужна форма',note:'Для участия нужны минимум 8 взрослых игроков и регулярные матчи в Москве или области.'}
  };
  let current;
  const drafts=new Map();
  const positions=all('.field button');
  const backup=$('.backup');
  const copy=$('.copy');
  const updatePosition=()=>positions.forEach(button=>button.setAttribute('aria-pressed',String(button.textContent.toLowerCase()===position.value.trim().toLowerCase())));
  function clearBackup(){backup.hidden=true; $('.backup textarea').value='';copy.textContent='Скопировать'}
  function changeGoal(next) {
    if(next===current) return;
    if(current)drafts.set(current,{position:position.value,schedule:schedule.value,adult:adult.checked});
    const draft=drafts.get(next);
    if(current){position.value=draft?.position??'';schedule.value=draft?.schedule??'';adult.checked=draft?.adult??false}
    current=goal.value=next;
    const config=choices[next];
    $('#guide').textContent=config.guide;
    $('.field').hidden=next!=='solo';
    $('.group-note').hidden=!config.note;
    $('.group-note p').textContent=config.note||'';
    $('#role-label').textContent=config.role;
    position.placeholder=config.example;
    $('#time-label').textContent=config.time||'Когда удобно играть';
    schedule.placeholder=config.when||'По средам после 19:00';
    $('#adult-note').textContent=next==='sponsor'?'Всем игрокам команды есть 18 лет.':'Мне есть 18 лет.';
    updatePosition();clearBackup();
  }
  goal.addEventListener('change',()=>changeGoal(goal.value));
  all('[data-goal]').forEach(a=>a.addEventListener('click',()=>changeGoal(a.dataset.goal)));
  changeGoal(goal.value);
  positions.forEach(button=>button.addEventListener('click',()=>{
    position.value=button.textContent;
    position.dispatchEvent(new Event('input',{bubbles:true}));
  }));
  position.addEventListener('input',updatePosition);
  form.addEventListener('input',clearBackup);
  const checks=all('.criteria input');
  function progress(){
    const n=checks.filter(check=>check.checked).length;
    $('.ready output').textContent=n===checks.length?'4 из 4 · Можно подать заявку':n+' из 4 условий';
  }
  checks.forEach(input=>input.addEventListener('change',progress));progress();
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const message=['MY ELEMENT · '+goal.selectedOptions[0].textContent,'Имя: '+player.value.trim(),'Город или район: '+area.value.trim(),$('#role-label').textContent+': '+position.value.trim(),$('#time-label').textContent+': '+schedule.value.trim(),$('#adult-note').textContent].join('\n');
    $('.backup textarea').value=message;
    backup.hidden=false;
    window.open($('.backup a').href+'?text='+encodeURIComponent(message),'_blank','noopener,noreferrer');
  });
  copy.addEventListener('click',async()=>{
    const message=$('.backup textarea');
    try{await navigator.clipboard.writeText(message.value);copy.textContent='Скопировано'}
    catch{message.focus();message.select();copy.textContent='Текст выделен — скопируй его'}
  });
})();
