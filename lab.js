(() => {
  const panel = document.querySelector('#sandbox');
  const tabs = [...document.querySelectorAll('[data-case]')];
  const tr = (ua, en) => document.documentElement.lang === 'en' ? en : ua;
  const button = (id, text) => '<button type="button" data-action="'+id+'">'+text+'</button>';
  const row = (a,b) => '<div class="lab-row"><span>'+a+'</span><b>'+b+'</b></div>';
  let active=0, weekly=false, saved=false, kind=0;
  function limits(){
    const values = weekly ? [['Codex',43,tr('Пн','Mon')+' · 09:00'],['Claude Code',56,tr('Сб','Sat')+' · 18:30']] :
      [['Codex',68,'16:20'],['Claude Code',14,'14:52']];
    return '<small>BROVA / '+tr('ЗАЛИШОК','REMAINING')+' · 14:20</small><div class="lab-row"><h4>'+
      (weekly?tr('Тиждень','Week'):tr('5 годин','5 hours'))+'</h4>'+button('period',weekly?tr('За 5 год','5 hours'):tr('За тиждень','Week'))+'</div>'+
      values.map(([name,pct,time])=>'<div class="lab-row"><strong>'+name+'</strong><b>'+pct+'%</b><div class="lab-meter"><i style="background:'+(pct<20?'#ffbd8d':'#89e6cf')+';width:'+pct+'%"></i></div><small>'+tr('Відновлення','Reset')+' · '+time+'</small></div>').join('');
  }
  function receipt(){
    const food=tr('Їжа','Food'),other=tr('Інше','Other');
    const summary=row(tr('Пальне','Fuel'),'1 200 ₴')+row(food,kind?'40 ₴':'110 ₴')+(kind?row(other,'70 ₴'):'');
    const editor=row('A-95 · 20 L × 60 ₴','1 200 ₴')+row(tr('Кава','Coffee')+' · '+food,'40 ₴')+
      row(tr('Хотдог','Hot dog')+' <select aria-label="'+tr('Категорія хотдога','Hot dog category')+'"><option>'+food+'</option><option '+(kind?'selected':'')+'>'+other+'</option></select>','70 ₴');
    return '<small>GARAGE / '+tr('ВИТРАТИ','EXPENSES')+'</small><h4>'+tr(saved?'За категоріями':'Перевірте чек',saved?'By category':'Review receipt')+'</h4>'+
      (saved?summary:editor)+row(tr('Разом','Total'),'1 310 ₴')+button('confirm',saved?tr('Редагувати','Edit'):tr('Підтвердити','Confirm'));
  }
  function render(focus){
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',active===i));
    panel.innerHTML='<div class="lab-scene '+['ai','ride'][active]+'"><div class="lab-sheet">'+[limits,receipt][active]()+'</div></div>';
    if(focus)panel.querySelector('button').focus({preventScroll:true});
  }
  const actions={
    period:()=>{weekly=!weekly},confirm:()=>{saved=!saved}
  };
  tabs.forEach((tab,i)=>tab.onclick=()=>{active=i;render(false)});
  panel.onchange=e=>{kind=e.target.selectedIndex};
  panel.onclick=e=>{
    const item=e.target.closest('[data-action]');
    if(item){actions[item.dataset.action]();render(true)}
  };
  new MutationObserver(()=>render(false)).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  render(false);
})();
