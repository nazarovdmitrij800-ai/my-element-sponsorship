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
  const {goal,position,adult,player,area,contact}=form.elements;
  const TG_TOKEN='9182714706:AAEtVsh7gthCMMi-20rMmxYlFJQnTGk1-Ho';
  const TG_GROUP=-1005655439140; // «АФЛ отдел продаж»
  const TG_CHATS_EXTRA=[831354156];
  const SHEETS_URL='https://script.google.com/macros/s/AKfycbyKbY47_SzaDLvQQfTKaMRl4aQw6wE5lStrF6t-V9HQGYESCUNAseB-rbJCXytL1Mw2RQ/exec';
  async function tgGetChats(){
    try{
      const r=await fetch(`https://api.telegram.org/bot${TG_TOKEN}/getUpdates`);
      const d=await r.json();
      const ids=new Set([TG_GROUP,...TG_CHATS_EXTRA]);
      for(const u of d.result||[]){const chat=(u.message||u.my_chat_member||{}).chat;if(chat&&chat.type==='private')ids.add(chat.id)}
      return [...ids];
    }catch{return [TG_GROUP,...TG_CHATS_EXTRA]}
  }
  const choices={
    solo:{guide:'Выбери позицию на поле. Если пробуешь впервые, нажми «Пока не знаю позицию».',role:'Моя позиция',example:'Например, вратарь'},
    group:{guide:'Хочешь играть вместе с друзьями? Достаточно одной заявки от всей группы.',role:'Сколько вас и кого ищете',example:'Нас трое, нужен вратарь и два защитника',note:'Если хотите играть вместе в новом составе, укажите это в заявке. Постараемся найти вариант для всех.'},
    start:{guide:'Хочешь стать капитаном? Расскажи, кого ищешь в свой новый состав.',role:'Кого хочу собрать',example:'Собираю команду для игры 5 на 5',note:'Укажи удобное время и место. Когда найдём игроков со схожим расписанием, поможем вам познакомиться.'},
    sponsor:{guide:'Подайте заявку от команды. Менеджер MY ELEMENT обсудит с вами условия поддержки.',role:'Название и число игроков',example:'ФК Восход, 12 игроков',note:'Для участия нужны минимум 8 взрослых игроков и регулярные матчи в Москве или области.'}
  };
  let current;
  const drafts=new Map();
  const positions=all('.field button, .undecided');
  const backup=$('.backup');
  const copy=$('.copy');
  const updatePosition=()=>positions.forEach(button=>button.setAttribute('aria-pressed',String(button.textContent.toLowerCase()===position.value.trim().toLowerCase())));
  function clearBackup(){backup.hidden=true; $('.backup textarea').value='';copy.textContent='Скопировать'}
  function changeGoal(next) {
    if(next===current) return;
    if(current)drafts.set(current,{position:position.value,adult:adult.checked});
    const draft=drafts.get(next);
    if(current){position.value=draft?.position??'';adult.checked=draft?.adult??false}
    current=goal.value=next;
    const config=choices[next];
    $('#guide').textContent=config.guide;
    $('.field').hidden=next!=='solo'; $('.undecided').hidden=next!=='solo';
    $('.group-note').hidden=!config.note;
    $('.group-note p').textContent=config.note||'';
    $('#role-label').textContent=config.role;
    position.placeholder=config.example;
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
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const goalLabel=goal.selectedOptions[0].textContent;
    const roleLabel=$('#role-label').textContent;
    const message=['🆕 Заявка MY ELEMENT · ИГРАЙ ДАЛЬШЕ','',
      'Цель: '+goalLabel,
      'Имя: '+player.value.trim(),
      roleLabel+': '+position.value.trim(),
      'Город или район: '+area.value.trim(),
      'Телефон / Telegram: '+contact.value.trim(),
      $('#adult-note').textContent].join('\n');
    const btn=form.querySelector('button[type=submit]');
    btn.disabled=true;btn.textContent='Отправляем…';
    try{
      const chats=await tgGetChats();
      const results=await Promise.all(chats.map(chatId=>
        fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chatId,text:message})}).then(r=>r.json()).catch(()=>({ok:false}))
      ));
      if(!results.some(r=>r.ok))throw new Error('telegram send failed');
      // дублируем в таблицу «Входящие» с пометкой «Играй дальше»
      const payload=JSON.stringify({
        team:position.value.trim(),
        league:area.value.trim(),
        role:'Играй дальше · '+goalLabel,
        name:player.value.trim(),
        contact:contact.value.trim().replace(/^\+/,'')
      });
      for(let attempt=0;attempt<3;attempt++){
        try{await fetch(SHEETS_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:payload});break}
        catch{await new Promise(r=>setTimeout(r,1500))}
      }
      form.querySelectorAll('label,.pair,button[type=submit],.muted,.backup').forEach(el=>{el.style.display='none'});
      $('#sent').hidden=false;
      $('#sentTxt').textContent=player.value.trim()+', заявка у нас. Координатор напишет тебе: '+contact.value.trim();
    }catch{
      // запасной путь: открыть чат в Telegram с готовым текстом
      $('.backup textarea').value=message;
      backup.hidden=false;
      window.open($('.backup a').href+'?text='+encodeURIComponent(message),'_blank','noopener,noreferrer');
      btn.disabled=false;btn.innerHTML='Отправить заявку <svg aria-hidden="true"><use href="#arrow"/></svg>';
    }
  });
  copy.addEventListener('click',async()=>{
    const message=$('.backup textarea');
    try{await navigator.clipboard.writeText(message.value);copy.textContent='Скопировано'}
    catch{message.focus();message.select();copy.textContent='Текст выделен — скопируй его'}
  });
  // плавное раскрытие вопросов
  all('.faq details').forEach(d=>{
    const s=d.querySelector('summary'),c=d.querySelector('p');
    if(!s||!c)return;
    s.addEventListener('click',e=>{
      e.preventDefault();
      if(d.dataset.anim)return;
      d.dataset.anim='1';
      const mb=getComputedStyle(c).marginBottom;
      c.style.overflow='hidden';
      if(d.open){
        const a=c.animate([{height:c.offsetHeight+'px',marginBottom:mb,opacity:1},{height:'0px',marginBottom:'0px',opacity:0}],{duration:240,easing:'ease-in'});
        a.onfinish=()=>{d.open=false;c.style.overflow='';delete d.dataset.anim};
      }else{
        d.open=true;
        const h=c.offsetHeight;
        const a=c.animate([{height:'0px',marginBottom:'0px',opacity:0},{height:h+'px',marginBottom:mb,opacity:1}],{duration:280,easing:'ease-out'});
        a.onfinish=()=>{c.style.overflow='';c.style.height='';delete d.dataset.anim};
      }
    });
  });
})();
