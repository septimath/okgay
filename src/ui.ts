import './style.css'

export const skies=['Ясный мороз','Пасмурно','Лёгкая позёмка','Тихий снегопад','Густой снег','Метель','Морозная дымка','Свой']
const weather=[[0,15,5,8],[0,24,95,41],[17,54,35,20],[44,19,34,21],[83,25,76,43],[100,88,97,87],[5,7,37,68]]
export const defaults={minute:980,auto:false,day:20,preset:3,snow:44,wind:19,cloud:34,fog:21,azimuth:110,
  quality:1,brightness:100,fov:62,scale:100,sens:100,invert:false,bob:true,volume:64,ambient:65,actions:92}
export type Settings=typeof defaults
type Key=keyof Settings
const ranges:Partial<Record<Key,[number,number]>>={minute:[0,1439],day:[1,120],preset:[0,7],azimuth:[0,359],quality:[0,3],brightness:[50,175],fov:[48,90],scale:[80,135],sens:[20,250]}
const storage='winter.walk.1'
const el=(selector:string)=>document.querySelector(selector) as HTMLElement
export function loadSettings(){
  const s={...defaults}
  try{
    const stored=JSON.parse(localStorage.getItem(storage)??'{}')
    for(const key of Object.keys(s) as Key[]){
      const x=stored[key],[lo,hi]=ranges[key]??[0,100]
      if(typeof x!==typeof s[key])continue
      if(typeof x==='boolean'||(Number.isFinite(x)&&x>=lo&&x<=hi))Object.assign(s,{[key]:typeof x==='boolean'?x:Math.round(x)})
    }
  }catch{}
  return s
}
function fmt(n:number){return ('0'+Math.floor(n)).slice(-2)}
const timeLabel=(m:number)=>fmt(m/60)+':'+fmt(m%60)
export function createUi(s:Settings,start:()=>void,reset:()=>void,apply:()=>void){
  const ui=el('#ui'),hint=el('#hint'),dot=el('#dot')
  let mode:'intro'|'paused'|'play'='intro',tab=0,hide=false
  const nav=['Окружение','Графика','Управление','Звук']
  const btn=(caption:string,id:string,cls='')=>'<button type="button" class="'+cls+'" data-action="'+id+'">'+caption+'</button>'
  function field(k:Key,label:string,unit='%',list?:string[]){
    const [min,max]=ranges[k]??[0,100]
    let html=''
    if(list)html='<select name="'+k+'">'+list.map((x,i)=>'<option value="'+i+'" '+(i===s[k]?'selected':'')+'>'+x+'</option>').join('')+'</select>'
    else if(typeof s[k]==='boolean')html='<input type="checkbox" name="'+k+'" '+(s[k]?'checked':'')+'>'
    else html='<input type="range" name="'+k+'" min="'+min+'" max="'+max+'" value="'+s[k]+'"><output>'+(k==='minute'?timeLabel(s.minute):s[k]+unit)+'</output>'
    return '<label data-unit="'+unit+'"><span>'+label+'</span>'+html+'</label>'
  }
  function content(){
    switch(tab){
      case 0:return '<div class="times">'+['Утро','День','Вечер','Ночь'].map((t,i)=>btn(t,'t'+[540,780,980,1350][i])).join('')+'</div>'+
        field('minute','Время')+field('auto','Ход времени')+field('day','Длина суток',' мин')+'<hr>'+
        field('preset','Погода','',skies)+field('snow','Осадки')+field('wind','Ветер')+field('azimuth','Направление','°')+field('cloud','Облачность')+field('fog','Туман')
      case 1:return field('quality','Качество','',['Низкое','Среднее','Высокое','Ультра'])+field('brightness','Яркость')+field('fov','Поле зрения','°')+field('scale','Текст')+'<hr>'+btn(document.fullscreenElement?'Выйти из полного экрана':'На весь экран','fs')
      case 2:return field('sens','Чувствительность')+field('invert','Инверсия по вертикали')+field('bob','Покачивание камеры')+'<hr>'+
        [['W A S D  /  Ц Ф Ы В','Ходьба'],['Shift','Быстрый шаг'],['Мышь','Осмотреться'],['E','Действие или подъём'],['V','Сменить камеру'],['Колесо','Дистанция камеры'],['ЛКМ + мышь','Осмотреть персонажа в третьем лице'],['ПКМ','Приблизить, удерживая кнопку'],['Пробел','Запустить волчок сидя за столом'],['H','Скрыть подсказки'],['Esc','Пауза']].map(([a,b])=>'<div class="key"><kbd>'+a+'</kbd>'+b+'</div>').join('')
      default:return field('volume','Общая громкость')+field('ambient','Окружение')+field('actions','Действия')
    }
  }
  function commit(){
    document.documentElement.style.fontSize=(s.scale*.16)+'px'
    try{localStorage.setItem(storage,JSON.stringify(s))}catch{}
    apply()
  }
  function intro(){
    ui.hidden=false
    ui.className='intro'
    ui.innerHTML='<section class="start"><div class="star">✳</div><h1>Охотничий<br>домик</h1><div class="choices">'+btn('Начать прогулку','go','primary')+btn('Настройки','options')+'</div></section>'
    mode='intro'
  }
  function menu(){
    ui.hidden=false
    ui.className='menu'
    ui.innerHTML='<section class="drawer"><header><h2>'+nav[tab]+'</h2>'+btn(mode==='intro'?'Назад':'Продолжить','go','primary')+'</header>'+
    '<nav>'+nav.map((label,i)=>btn(label,'n'+i,i===tab?'current':'')).join('')+'</nav><article>'+content()+'</article><footer>'+btn('Сбросить настройки','clear')+(mode==='intro'?'':btn('Вернуться на дорожку','reset'))+'</footer></section>'
  }
  function play(){ui.hidden=true;mode='play';start()}
  function pause(){
    if(mode!=='play')return
    mode='paused';hint.hidden=dot.hidden=true;menu()
  }
  ui.addEventListener('input',e=>{
    const t=e.target as HTMLInputElement,k=t.name as Key
    const value=t.type==='checkbox'?t.checked:Number(t.value)
    Object.assign(s,{[k]:value})
    if(t.type==='range')t.nextElementSibling!.textContent=k==='minute'?timeLabel(s.minute):value+(t.parentElement!.dataset.unit??'')
    if(k==='preset'&&s.preset<7){
      ;[s.snow,s.wind,s.cloud,s.fog]=weather[s.preset]
      menu()
    }else if(['snow','wind','cloud','azimuth','fog'].includes(k)){
      s.preset=7;(el('select[name=preset]') as HTMLSelectElement).value='7'
    }
    commit()
  })
  ui.addEventListener('click',e=>{
    const a=(e.target as HTMLElement).closest('button')?.dataset.action
    if(!a)return
    if(a==='go'){if(mode==='intro'&&ui.className==='menu')intro();else play()}
    else if(a==='options')menu()
    else if(a[0]==='n'){tab=Number(a[1]);menu()}
    else if(a[0]==='t'){s.minute=Number(a.slice(1));s.auto=false;commit();menu()}
    else if(a==='clear'){Object.assign(s,defaults);commit();menu()}
    else if(a==='reset'){reset();play()}
    else if(a==='fs'){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}
  })
  document.addEventListener('fullscreenchange',()=>{if(ui.className==='menu'&&mode!=='play')menu()})
  function show(label:string){
    hint.hidden=hide||mode!=='play'||!label;dot.hidden=hide||mode!=='play'
    if(label&&hint.textContent!==label)hint.textContent=label
  }
  intro();commit()
  return {show,play,pause,intro,get active(){return mode==='play'},get paused(){return mode==='paused'},toggle(){hide=!hide}}
}
