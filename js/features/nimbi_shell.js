/* NIMBY Rail application shell
 * 기존 데이터/조회 함수를 재사용하고, 내비게이션·통합 검색·화면 문맥만 담당한다.
 */
(function(){
  'use strict';

  const PAGE_META={
    home:['Railway Overview','홈'],train:['Train Explorer','열차 조회'],station:['Departure Board','역 시간표'],
    route:['Journey Planner','출도착 검색'],ops:['Operations','열차 운용'],metrolines:['Metro Network','전철 노선'],
    metroroute:['Metro Journey Planner','전철 경로'],map:['Network Map','지도'],stats:['Network Analytics','운행 통계'],
    notice:['Service Updates','공지사항'],stationinfo:['Station Directory','역'],delay:['Service Status','운행 지연'],
    book:['Ticketing','열차 예매'],ticket:['My Tickets','승차권'],control:['Operations Center','운행 센터']
  };
  const svg=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let searchItems=null,searchIndex=-1,lastFocus=null,stationDirectoryQuery='',stationDirectoryLine='all',stationDirectoryPage=0,stationDirectorySearchTimer=null;
  const THEME_LABEL={light:'라이트',dark:'다크',system:'시스템'};

  function mode(){
    try{return localStorage.getItem('nimbi_mode')==='metro'?'metro':'train';}catch(e){return 'train';}
  }
  function currentTab(){
    const active=document.querySelector('.panel.active');
    return active?.id?.replace('panel-','')||'home';
  }
  function syncShell(tab=currentTab()){
    const appMode=mode();
    document.body.dataset.appMode=appMode;
    if(tab==='stationinfo'&&!document.body.classList.contains('station-detail-open'))document.body.classList.add('station-directory-open');
    if(tab!=='stationinfo'){document.body.classList.remove('station-directory-open');document.body.classList.remove('station-detail-open');}
    const meta=PAGE_META[tab]||['Railway Information',tab];
    const section=document.getElementById('shell-section-label');
    const title=document.getElementById('shell-page-title');
    if(section)section.textContent=meta[0];
    if(title)title.textContent=meta[1];
    document.title=`${meta[1]} · NIMBY Rail`;
    document.querySelectorAll('[data-shell-tab],[data-mobile-tab]').forEach(button=>{
      const mobile=button.dataset.mobileTab;
      const active=button.dataset.shellTab===tab||mobile===tab||(mobile==='station'&&tab==='stationinfo');
      button.classList.toggle('active',active);
      if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
    });
    document.querySelectorAll('[data-mode-switch]').forEach(button=>{
      const active=button.dataset.modeSwitch===appMode;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    const stationButton=document.querySelector('[data-mobile-tab="station"] span');
    const trainButton=document.querySelector('[data-mobile-tab="train"] span');
    if(stationButton)stationButton.textContent='역';
    if(trainButton)trainButton.textContent='열차';
  }

  window.nimbiNavigate=function(tab){
    if(typeof window.switchTab==='function')window.switchTab(tab);
    syncShell(tab);
    if(window.matchMedia('(max-width:767px)').matches)window.scrollTo({top:0,behavior:'auto'});
  };
  window.nimbiMobileStation=function(){window.nimbiOpenStationDirectory();};
  window.nimbiMobileTrain=function(){window.nimbiNavigate(mode()==='metro'?'metrolines':'train');};

  let stationWorkspaceTab='search';
  function installStationWorkspace(){
    const source=document.getElementById('panel-station');
    const target=document.getElementById('station-timetable-shell');
    if(source&&target&&!target.childNodes.length)while(source.firstChild)target.appendChild(source.firstChild);
  }
  function syncStationWorkspace(){
    installStationWorkspace();
    const directory=document.getElementById('station-directory-shell');
    const detail=document.getElementById('result-stationinfo');
    const timetable=document.getElementById('station-timetable-shell');
    if(directory)directory.hidden=stationWorkspaceTab!=='search';
    if(detail)detail.hidden=stationWorkspaceTab!=='near'&&stationWorkspaceTab!=='detail';
    if(timetable)timetable.hidden=stationWorkspaceTab!=='timetable';
    document.querySelectorAll('[data-station-workspace]').forEach(button=>{
      const active=button.dataset.stationWorkspace===stationWorkspaceTab;
      button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));
    });
  }
  window.nimbiStationWorkspaceTab=function(tab){
    if(!['search','near','detail','timetable'].includes(tab))tab='search';
    stationWorkspaceTab=tab;window.nimbiNavigate('stationinfo');
    if(tab==='search'){
      document.body.classList.add('station-directory-open');document.body.classList.remove('station-detail-open');renderStationDirectory();
    }else if(tab==='near'||tab==='detail'){
      document.body.classList.remove('station-directory-open');document.body.classList.add('station-detail-open');
      if(typeof window.renderStationInfo==='function')window.renderStationInfo();
      if(typeof window.setSITab==='function')window.setSITab(tab);
    }else{
      document.body.classList.remove('station-directory-open');document.body.classList.remove('station-detail-open');
    }
    syncStationWorkspace();window.scrollTo({top:0,behavior:'auto'});
  };
  window.nimbiOpenStationTimetable=function(){window.nimbiStationWorkspaceTab('timetable');};

  const moreItems=()=>mode()==='metro'
    ?[['metrolines','i-route','노선'],['metroroute','i-search','경로 검색'],['control','i-chart','운행 센터'],['notice','i-notice','공지사항'],['stats','i-chart','운행 통계']]
    :[['route','i-route','출도착 검색'],['ops','i-clock','열차 운용'],['delay','i-clock','운행 지연'],['control','i-chart','운행 센터'],['stats','i-chart','운행 통계'],['notice','i-notice','공지사항']];
  window.nimbiOpenMore=function(){
    const shell=document.getElementById('mobile-more-sheet'),grid=shell?.querySelector('.mobile-more-grid');if(!shell||!grid)return;
    grid.innerHTML=moreItems().map(([tab,icon,label])=>`<button type="button" onclick="nimbiCloseMore();nimbiNavigate('${tab}')">${svg(icon)}<span>${label}</span>${svg('i-chevron')}</button>`).join('');
    shell.hidden=false;document.body.classList.add('mobile-more-open');requestAnimationFrame(()=>shell.querySelector('section')?.classList.add('open'));
  };
  window.nimbiCloseMore=function(){
    const shell=document.getElementById('mobile-more-sheet');if(!shell)return;
    shell.querySelector('section')?.classList.remove('open');document.body.classList.remove('mobile-more-open');setTimeout(()=>{shell.hidden=true;},180);
  };

  function resolvedTheme(preference){
    return preference==='dark'||(preference==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';
  }
  function syncThemeControls(){
    let preference='dark';try{preference=localStorage.getItem('nimbi_theme')||'dark';}catch(_){}
    document.documentElement.dataset.theme=resolvedTheme(preference);
    document.documentElement.dataset.themePreference=preference;
    document.querySelectorAll('[data-theme-choice]').forEach(button=>{
      const active=button.dataset.themeChoice===preference;
      button.classList.toggle('active',active);button.setAttribute('aria-checked',String(active));
    });
    const label=document.getElementById('sidebar-theme-label');if(label)label.textContent=THEME_LABEL[preference]||THEME_LABEL.system;
    const icon=document.querySelector('#theme-toggle use');if(icon)icon.setAttribute('href',`#i-${preference==='light'?'sun':preference==='dark'?'moon':'monitor'}`);
    const color=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',color);
  }
  window.setNimbiTheme=function(preference){
    if(!THEME_LABEL[preference])return;
    try{localStorage.setItem('nimbi_theme',preference);}catch(_){}
    syncThemeControls();const menu=document.getElementById('theme-menu');if(menu)menu.hidden=true;
  };
  window.toggleThemeMenu=function(anchor){
    const menu=document.getElementById('theme-menu');if(!menu)return;
    menu.hidden=!menu.hidden;
    if(!menu.hidden&&anchor){const r=anchor.getBoundingClientRect();menu.style.top=`${Math.min(innerHeight-170,r.bottom+7)}px`;menu.style.left=`${Math.max(12,Math.min(innerWidth-170,r.right-158))}px`;menu.querySelector('.active')?.focus();}
  };

  function buildSearchItems(){
    const out=[];
    const seen=new Set();
    const stationNames=new Set(typeof STATION_DB!=='undefined'?Object.keys(STATION_DB):[]);
    if(typeof ALL_TRAINS!=='undefined')ALL_TRAINS.forEach(train=>(train.stops||[]).forEach(stop=>{if(stop.s&&(stop.arr||stop.dep))stationNames.add(stop.s);}));
    if(typeof METRO_LINES!=='undefined')METRO_LINES.forEach(line=>(line.routes||[]).forEach(route=>(route.stations||[]).forEach(name=>stationNames.add(name))));
    if(typeof NORTH_STATION_DATA_ALIASES!=='undefined')Object.keys(NORTH_STATION_DATA_ALIASES).forEach(name=>stationNames.add(name));
    stationNames.forEach(name=>{
      if(mode()==='train'&&typeof isRailStationInRegion==='function'&&!isRailStationInRegion(name))return;
      const key=`station:${name}`;if(seen.has(key))return;seen.add(key);
      const info=(typeof STATION_DB!=='undefined'&&STATION_DB[name])||{};
      out.push({type:'STATION',title:name,meta:info.lines?.join(' · ')||'역 정보',action:()=>{closeGlobalSearch();window.nimbiOpenStation(name);}});
    });
    if(typeof ALL_TRAINS!=='undefined')ALL_TRAINS.filter(train=>typeof isRailTrainInRegion!=='function'||isRailTrainInRegion(train)).forEach(train=>{
      out.push({type:'TRAIN',title:`${train.grade} ${train.no}`,meta:`${train.stops?.[0]?.s||''} → ${train.dest||''} · ${train.line||''}`,search:`${train.no} ${train.dest} ${train.grade} ${train.line}`,action:()=>{closeGlobalSearch();if(typeof jumpToTrain==='function')jumpToTrain(String(train.no));}});
    });
    if(typeof MAP_LINES!=='undefined')Object.values(MAP_LINES).filter(line=>!line.combinedOnly&&line.name!=='전체 노선'&&(typeof _railRegion==='undefined'||_railRegion==='all'||(_railRegion==='north'?line.northOnly:!line.northOnly))).forEach(line=>{
      const key=`route:${line.name}`;if(seen.has(key))return;seen.add(key);
      out.push({type:'ROUTE',title:line.name,meta:'기차 노선도',action:()=>{closeGlobalSearch();window.nimbiNavigate('map');setTimeout(()=>{const b=[...document.querySelectorAll('.map-line-tab')].find(x=>x.textContent.trim()===line.name);if(b)b.click();},0);}});
    });
    if(typeof METRO_LINES!=='undefined')METRO_LINES.forEach(line=>{
      const key=`metro:${line.name}`;if(seen.has(key))return;seen.add(key);
      out.push({type:'ROUTE',title:line.name,meta:`전철 노선 · ${line.from||''} ↔ ${line.to||''}`,action:()=>{closeGlobalSearch();if(typeof setAppMode==='function')setAppMode('metro');if(typeof openMetroLine==='function')openMetroLine(line.id);}});
    });
    searchItems=out;
    return out;
  }
  function match(item,query){
    const text=`${item.title} ${item.meta} ${item.search||''}`;
    if(typeof matchesQuery==='function')return matchesQuery(text,query);
    return text.toLowerCase().includes(query.toLowerCase());
  }
  function renderSearch(query=''){
    const host=document.getElementById('global-search-results');if(!host)return;
    const q=query.trim();searchIndex=-1;
    if(!q){host.innerHTML=`<div class="global-search-empty">${svg('i-search')}<strong>철도 정보를 한 번에 찾으세요</strong><span>역명, 열차번호, 행선지 또는 노선을 입력할 수 있습니다.<br>초성 검색도 지원합니다.</span></div>`;return;}
    const nq=q.toLowerCase().replace(/역$/,'');
    const rank=item=>{const title=item.title.toLowerCase(),base=title.replace(/역$/,'');if(base===nq)return 0;if(base.startsWith(nq))return 1;if(title.includes(nq))return 2;if(item.type==='STATION')return 3;return 4;};
    const rows=(searchItems||buildSearchItems()).filter(item=>match(item,q)).sort((a,b)=>rank(a)-rank(b)||a.title.localeCompare(b.title,'ko')).slice(0,18);
    if(!rows.length){host.innerHTML='<div class="global-search-empty"><strong>검색 결과가 없습니다</strong><span>다른 역명, 열차번호 또는 노선명을 입력해 보세요.</span></div>';return;}
    host.innerHTML=rows.map((item,index)=>`<button type="button" role="option" data-search-index="${index}"><span class="search-category">${item.type}</span><span class="search-result-copy"><strong>${esc(item.title)}</strong><small>${esc(item.meta)}</small></span><span class="search-open">열기</span></button>`).join('');
    host.querySelectorAll('button').forEach((button,index)=>button.addEventListener('click',()=>rows[index].action()));
    host._rows=rows;
  }
  function moveSearch(delta){
    const host=document.getElementById('global-search-results');const buttons=[...host.querySelectorAll('button[data-search-index]')];if(!buttons.length)return;
    searchIndex=(searchIndex+delta+buttons.length)%buttons.length;
    buttons.forEach((button,index)=>button.classList.toggle('selected',index===searchIndex));
    buttons[searchIndex].scrollIntoView({block:'nearest'});
  }
  window.openGlobalSearch=function(){
    const shell=document.getElementById('global-search');if(!shell)return;
    lastFocus=document.activeElement;shell.hidden=false;document.body.classList.add('global-search-open');
    const input=document.getElementById('global-search-input');input.value='';renderSearch();requestAnimationFrame(()=>input.focus());
  };
  window.closeGlobalSearch=function(){
    const shell=document.getElementById('global-search');if(!shell||shell.hidden)return;
    shell.hidden=true;document.body.classList.remove('global-search-open');if(lastFocus?.focus)lastFocus.focus();
  };

  function platformAt(train,status){
    const station=status?.atStn||status?.nextStn||train.stops?.[0]?.s;
    if(!station||typeof REAL_PLAT==='undefined')return '—';
    const value=REAL_PLAT[String(train.no)]?.[station];return value==null?'—':String(value);
  }
  function trainDelay(train){return typeof simDelayAt==='function'?Math.max(0,Number(simDelayAt(train))||0):0;}
  function renderNetworkPreview(appMode){
    const routes=appMode==='metro'&&typeof METRO_LINES!=='undefined'
      ?METRO_LINES.slice(0,6).map(line=>({key:`metro:${line.id}`,name:line.name,color:line.color||'var(--accent)'}))
      :typeof MAP_LINES!=='undefined'?Object.entries(MAP_LINES).slice(0,6).map(([key,line])=>({key,name:line.name,color:line.color||'var(--accent)'})):[];
    return `<div class="network-preview" role="img" aria-label="네트워크 노선 미리보기"><div class="network-preview-lines">${routes.map((route,index)=>`<button type="button" style="--route-color:${esc(route.color)};--route-offset:${index}" onclick="nimbiOpenNetwork('${esc(route.key)}')"><i></i><span>${esc(route.name)}</span></button>`).join('')}</div><button class="network-preview-open" type="button" onclick="nimbiOpenNetwork('all')">${svg('i-map')} 전체 네트워크 열기</button></div>`;
  }
  function metroClock(minute){
    const value=((Number(minute)||0)%1440+1440)%1440;
    return `${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`;
  }
  function renderMetroOverview(host){
    const snapshot=typeof _metroHomeSnapshot==='function'?_metroHomeSnapshot():{running:[],before:0,done:0,express:0,limited:0,stationCount:0,lineCount:0};
    const active=snapshot.running.slice(0,8);
    host.innerHTML=`<section class="rail-overview metro-overview" aria-labelledby="overview-title">
      <div class="overview-heading"><div><span>METRO NETWORK</span><h1 id="overview-title">홈</h1><p>도시철도 운행 편성과 노선별 현재 위치를 확인하세요.</p></div><time id="overview-clock" aria-label="현재 시간"></time></div>
      <div class="network-summary" aria-label="전철 네트워크 요약">
        <button type="button" onclick="nimbiNavigate('metrolines')"><span>운행 중</span><strong>${snapshot.running.length.toLocaleString()}</strong><small>현재 편성</small></button>
        <button type="button" onclick="nimbiNavigate('stationinfo')"><span>전철역</span><strong>${snapshot.stationCount.toLocaleString()}</strong><small>조회 가능</small></button>
        <button type="button" onclick="nimbiNavigate('metrolines')"><span>도시철도 노선</span><strong>${snapshot.lineCount.toLocaleString()}</strong><small>운행 계통</small></button>
        <button type="button" onclick="nimbiNavigate('metrolines')"><span>급행·특급</span><strong>${(snapshot.express+snapshot.limited).toLocaleString()}</strong><small>급행 ${snapshot.express} · 특급 ${snapshot.limited}</small></button>
      </div>
      <div class="overview-workspace">
        <section class="active-trains"><div class="rail-section-heading"><div><span>LIVE METRO SERVICES</span><h2>현재 운행 편성</h2></div><button type="button" onclick="nimbiNavigate('metrolines')">노선별 보기</button></div>
          ${active.length?`<div class="rail-table metro-home-table" role="table" aria-label="현재 운행 전철"><div class="rail-table-head" role="row"><span>첫 출발</span><span>노선</span><span>운행 구간</span><span>현재 위치</span><span>종별</span></div>${active.map(train=>`<button type="button" class="rail-table-row" role="row" onclick="openMetroTrain('${esc(train.line)}',${train.svcIdx},${train.clickClock},0,${train.k1})"><time>${metroClock(train.startClock)}</time><span class="rail-train-name"><i style="--route-color:${esc(train.color)}"></i><strong>${esc(train.line)}</strong></span><span>${esc(train.origin)} → ${esc(train.dest)}</span><b>${esc(train.atStation?`${train.fromStn} 정차`:`${train.fromStn} → ${train.toStn}`)}</b><em class="is-normal">${train.cls===2?'특급':train.cls===1?'급행':'일반'}</em></button>`).join('')}</div>`:`<div class="rail-empty">현재 운행 중인 전철 편성이 없습니다.</div>`}
        </section>
        <aside class="overview-aside"><section class="quick-station"><div class="rail-section-heading"><div><span>METRO STATION SEARCH</span><h2>전철역 빠른 검색</h2></div></div><label for="overview-station-search">전철역 이름</label><div><input id="overview-station-search" type="search" placeholder="예: 한강로, ㅎㄱㄹ" onkeydown="if(event.key==='Enter')nimbiQuickStation(this.value)"><button type="button" onclick="nimbiQuickStation(document.getElementById('overview-station-search').value)">${svg('i-search')}<span>역 찾기</span></button></div></section>${renderNetworkPreview('metro')}</aside>
      </div>
    </section>`;
  }
  function renderOverview(){
    const host=document.getElementById('home-network-overview');if(!host||typeof ALL_TRAINS==='undefined')return;
    const appMode=mode();
    if(appMode==='metro'){
      renderMetroOverview(host);
      const metroClockElement=document.getElementById('overview-clock');if(metroClockElement)metroClockElement.textContent=new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
      return;
    }
    const stationCount=directoryStations().length;
    const routeCount=appMode==='metro'&&typeof METRO_LINES!=='undefined'?METRO_LINES.length:(typeof MAP_LINES!=='undefined'?Object.keys(MAP_LINES).length:new Set(ALL_TRAINS.map(train=>train.line)).size);
    let running=[];
    if(typeof getCurrentStatus==='function')running=ALL_TRAINS.filter(train=>getCurrentStatus(train)?.status==='running');
    const delayed=running.filter(train=>typeof simDelayAt==='function'&&simDelayAt(train)>0);
    const active=running.slice().sort((a,b)=>{
      const sa=getCurrentStatus(a),sb=getCurrentStatus(b);return (sa?.nowMin||0)-(sb?.nowMin||0);
    }).slice(0,8);
    host.innerHTML=`<section class="rail-overview" aria-labelledby="overview-title">
      <div class="overview-heading"><div><span>${appMode==='metro'?'METRO NETWORK':'INTERCITY NETWORK'}</span><h1 id="overview-title">홈</h1><p>철도 네트워크 운행 현황을 한눈에 확인하세요.</p></div><time id="overview-clock" aria-label="현재 시간"></time></div>
      <div class="network-summary" aria-label="네트워크 요약">
        <button type="button" onclick="nimbiNavigate('${appMode==='metro'?'metrolines':'ops'}')"><span>운행 중</span><strong>${running.length.toLocaleString()}</strong><small>현재 열차</small></button>
        <button type="button" onclick="nimbiNavigate('stationinfo')"><span>등록 역</span><strong>${stationCount.toLocaleString()}</strong><small>조회 가능</small></button>
        <button type="button" onclick="nimbiNavigate('${appMode==='metro'?'metrolines':'map'}')"><span>노선</span><strong>${routeCount.toLocaleString()}</strong><small>네트워크</small></button>
        <button type="button" onclick="nimbiNavigate('delay')"><span>지연</span><strong class="${delayed.length?'warning':''}">${delayed.length.toLocaleString()}</strong><small>${delayed.length?'확인 필요':'정상 운행'}</small></button>
      </div>
      <div class="overview-workspace">
        <section class="active-trains"><div class="rail-section-heading"><div><span>ACTIVE TRAINS</span><h2>현재 운행 열차</h2></div><button type="button" onclick="nimbiNavigate('ops')">전체 보기</button></div>
          ${active.length?`<div class="rail-table" role="table" aria-label="현재 운행 열차"><div class="rail-table-head" role="row"><span>시간</span><span>열차</span><span>운행 구간</span><span>승강장</span><span>상태</span></div>${active.map(train=>{const status=getCurrentStatus(train),delay=trainDelay(train);return `<button type="button" class="rail-table-row" role="row" onclick="openJourney('${esc(train.no)}')"><time>${esc(train.stops?.[0]?.dep||train.stops?.[0]?.arr||'—')}</time><span class="rail-train-name"><i style="--route-color:var(--c-${typeof gcCssVar==='function'?gcCssVar(train.grade):'ktx'})"></i><strong>${esc(train.grade)} ${esc(train.no)}</strong></span><span>${esc(train.stops?.[0]?.s||'')} → ${esc(train.dest||'')}</span><b>${esc(platformAt(train,status))}</b><em class="${delay?'is-delay':'is-normal'}">${delay?`+${delay}분`:'정상'}</em></button>`;}).join('')}</div>`:`<div class="rail-empty">현재 운행 중인 열차가 없습니다.</div>`}
        </section>
        <aside class="overview-aside"><section class="quick-station"><div class="rail-section-heading"><div><span>QUICK SEARCH</span><h2>빠른 역 검색</h2></div></div><label for="overview-station-search">역 이름</label><div><input id="overview-station-search" type="search" placeholder="예: 서울, ㄷㄷㄱ" onkeydown="if(event.key==='Enter')nimbiQuickStation(this.value)"><button type="button" onclick="nimbiQuickStation(document.getElementById('overview-station-search').value)">${svg('i-search')}<span>역 찾기</span></button></div></section>${renderNetworkPreview(appMode)}</aside>
      </div>
    </section>`;
    const clock=document.getElementById('overview-clock');if(clock)clock.textContent=new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
  }

  window.nimbiQuickStation=function(raw){
    const q=String(raw||'').trim();if(!q){openGlobalSearch();return;}
    const names=typeof STATION_DB!=='undefined'?Object.keys(STATION_DB):[];
    const found=names.find(name=>name===q||name.replace(/역$/,'')===q)||names.find(name=>match({title:name,meta:''},q));
    if(found&&typeof openStationDetail==='function')openStationDetail(found);else{openGlobalSearch();const input=document.getElementById('global-search-input');if(input){input.value=q;renderSearch(q);}}
  };

  window.nimbiOpenNetwork=function(key){
    window.nimbiNavigate('map');
    requestAnimationFrame(()=>{
      if(mode()==='metro'&&typeof showMetroMap==='function')showMetroMap(key==='all'?'__all__':String(key).replace(/^metro:/,''));
      else if(typeof showMapLine==='function'){
        const target=key==='all'?'all':key;
        const button=[...document.querySelectorAll('.map-line-tab')].find(el=>(el.getAttribute('onclick')||'').includes(`'${target}'`));
        showMapLine(target,button||null);
      }
    });
  };

  function directoryStations(){
    const isMetro=mode()==='metro';
    const lineMap={},counts={},gradeMap={};
    const add=(raw,line)=>{let name=typeof raw==='string'?raw:(raw?.n||raw?.name);if(!isMetro&&typeof railStationDataName==='function')name=railStationDataName(name);if(name)(lineMap[name]=lineMap[name]||new Set()).add(line);};
    if(isMetro&&typeof METRO_LINES!=='undefined')METRO_LINES.forEach(line=>(line.routes||[{stations:line.stations||[]}]).forEach(route=>(route.stations||[]).forEach(station=>add(station,line.name))));
    if(!isMetro&&typeof MAP_LINES!=='undefined')Object.values(MAP_LINES).filter(line=>!line.combinedOnly&&line.name!=='전체 노선').forEach(line=>(line.routes||[]).forEach(route=>(route.stations||[]).forEach(station=>{const raw=typeof station==='string'?station:(station?.n||station?.name);if(typeof isRailStationInRegion!=='function'||isRailStationInRegion(raw))add(raw,line.name);})));
    if(!isMetro&&typeof ALL_TRAINS!=='undefined')ALL_TRAINS.forEach(train=>(train.stops||[]).forEach(stop=>{if(!stop.s||(!stop.arr&&!stop.dep)||(typeof isRailStationInRegion==='function'&&!isRailStationInRegion(stop.s)))return;const name=typeof railStationDataName==='function'?railStationDataName(stop.s):stop.s;add(name,String(train.line||'').split('·')[0]||'운행 노선');counts[name]=(counts[name]||0)+1;if(typeof isPassStop!=='function'||!isPassStop(train,stop.s))(gradeMap[name]=gradeMap[name]||new Set()).add(train.grade);}));
    return Object.keys(lineMap).map(name=>{
      const db=typeof STATION_DB!=='undefined'?(STATION_DB[name]||STATION_DB[name+'역']||{}):{};
      return{key:name,name,lines:[...lineMap[name]],grades:[...(gradeMap[name]||[])],platform:(db.platforms||[]).join(' · ')||'—',count:counts[name]||0};
    });
  }
  function renderStationDirectory(){
    const host=document.getElementById('station-directory-shell');if(!host)return;
    const all=directoryStations();const lineOptions=[...new Set(all.flatMap(item=>item.lines.map(line=>line.split('/')[0].split(' (')[0])))].sort((a,b)=>a.localeCompare(b,'ko'));
    const filtered=all.filter(item=>(stationDirectoryLine==='all'||item.lines.some(line=>line.includes(stationDirectoryLine)))&&(!stationDirectoryQuery||match({title:item.name,meta:item.lines.join(' ')},stationDirectoryQuery))).sort((a,b)=>a.name.localeCompare(b.name,'ko'));
    const perPage=60,pages=Math.max(1,Math.ceil(filtered.length/perPage));stationDirectoryPage=Math.min(stationDirectoryPage,pages-1);const rows=filtered.slice(stationDirectoryPage*perPage,(stationDirectoryPage+1)*perPage);
    const isMetro=mode()==='metro';
    host.innerHTML=`<section class="station-directory" aria-labelledby="station-directory-title"><header class="directory-header"><div><span>STATIONS</span><h1 id="station-directory-title">역</h1><p>${isMetro?'전철':'기차'} 운행 데이터에 등록된 역을 찾습니다.</p></div><button type="button" onclick="nimbiShowNearbyStations()">${svg('i-map')} 가까운 역</button></header><div class="directory-toolbar"><label>${svg('i-search')}<input type="search" value="${esc(stationDirectoryQuery)}" placeholder="역 검색 (초성 지원)" oncompositionstart="nimbiStationCompositionStart(this)" oncompositionend="nimbiStationCompositionEnd(this)" oninput="nimbiStationSearchInput(this,event)"></label><select onchange="nimbiFilterStationLine(this.value)" aria-label="노선 필터"><option value="all">전체 노선</option>${lineOptions.map(line=>`<option value="${esc(line)}"${line===stationDirectoryLine?' selected':''}>${esc(line)}</option>`).join('')}</select><span>${filtered.length.toLocaleString()}개 역</span></div><div class="station-table"><div class="station-table-head"><span>역</span><span>${isMetro?'노선':'정차 등급'}</span><span>운행 열차</span><span>승강장</span><span></span></div>${rows.map(item=>{const badges=isMetro?item.lines:item.grades;return`<button type="button" onclick="nimbiOpenStation('${esc(item.key)}')"><span><strong>${esc(item.name)}</strong><small>${esc(item.key.toUpperCase())}</small></span><span class="station-lines${isMetro?'':' station-grades'}">${badges.slice(0,4).map((badge,index)=>`<i style="--line-index:${index};${isMetro?'':`--grade-color:${(typeof GRADE_COLORS!=='undefined'&&GRADE_COLORS[badge])||'#388bfd'}`}">${esc(badge)}</i>`).join('')}${badges.length>4?`<small>외 ${badges.length-4}개</small>`:''}</span><b>${item.count?item.count.toLocaleString():'—'}</b><span>${esc(item.platform)}</span>${svg('i-chevron')}</button>`;}).join('')||'<div class="rail-empty">조건에 맞는 역이 없습니다.</div>'}</div>${pages>1?`<nav class="directory-pages" aria-label="역 목록 페이지"><button ${stationDirectoryPage===0?'disabled':''} onclick="nimbiStationPage(-1)">이전</button><span>${stationDirectoryPage+1} / ${pages}</span><button ${stationDirectoryPage===pages-1?'disabled':''} onclick="nimbiStationPage(1)">다음</button></nav>`:''}</section>`;
  }
  window.nimbiOpenStationDirectory=function(){stationWorkspaceTab='search';document.body.classList.remove('station-detail-open');document.body.classList.add('station-directory-open');window.nimbiNavigate('stationinfo');window.scrollTo({top:0,behavior:'auto'});renderStationDirectory();syncStationWorkspace();};
  window.nimbiOpenStationLineDirectory=function(lineName){
    stationDirectoryQuery='';stationDirectoryPage=0;
    const available=new Set(directoryStations().flatMap(item=>item.lines));
    stationDirectoryLine=lineName&&available.has(lineName)?lineName:'all';
    window.nimbiOpenStationDirectory();
  };
  window.nimbiOpenStation=function(name){stationWorkspaceTab='detail';document.body.classList.remove('station-directory-open');document.body.classList.add('station-detail-open');window.nimbiNavigate('stationinfo');if(typeof openStationDetail==='function')openStationDetail(name);syncStationWorkspace();};
  window.nimbiShowNearbyStations=function(){window.nimbiStationWorkspaceTab('near');};
  function queueStationDirectorySearch(value){stationDirectoryQuery=value;stationDirectoryPage=0;clearTimeout(stationDirectorySearchTimer);stationDirectorySearchTimer=setTimeout(()=>{const current=document.querySelector('#station-directory-shell .directory-toolbar input');if(current?.dataset.composing==='1')return;renderStationDirectory();const input=document.querySelector('#station-directory-shell .directory-toolbar input');if(input){input.focus();input.setSelectionRange(input.value.length,input.value.length);}},650);}
  window.nimbiStationCompositionStart=function(input){clearTimeout(stationDirectorySearchTimer);input.dataset.composing='1';};
  window.nimbiStationCompositionEnd=function(input){input.dataset.composing='';queueStationDirectorySearch(input.value);};
  window.nimbiStationSearchInput=function(input,event){if(input.dataset.composing!=='1'&&!event?.isComposing)queueStationDirectorySearch(input.value);};
  window.nimbiFilterStations=queueStationDirectorySearch;
  window.nimbiFilterStationLine=function(value){stationDirectoryLine=value;stationDirectoryPage=0;renderStationDirectory();};
  window.nimbiStationPage=function(delta){stationDirectoryPage+=delta;renderStationDirectory();document.getElementById('station-directory-title')?.scrollIntoView({block:'start'});};

  const LEGACY_ICON_MAP={
    '🔍':'i-search','⭐':'i-star','🔔':'i-bell','🚆':'i-train','🚇':'i-train','🗺️':'i-map','⏱️':'i-clock',
    '📋':'i-notice','⚖️':'i-route','🔗':'i-route','🎫':'i-ticket','🧳':'i-bag','🎟️':'i-ticket','⚙️':'i-settings',
    '🧩':'i-route','🛰️':'i-map','🏢':'i-station','🚉':'i-station','🔢':'i-train','🎨':'i-filter','📍':'i-map','🔄':'i-refresh','🕐':'i-clock'
  };
  function enhanceLegacyIcons(root=document){
    const nodes=[];
    const iconTargets='button,.empty-icon,.mtb-title,.home-section-title,.si-board-btn,.train-status-banner,.result-title,.alarm-popup-title,.fmt-sec-label,.pass-section-title';
    if(root.nodeType===1&&root.matches?.(iconTargets))nodes.push(root);
    root.querySelectorAll?.(iconTargets).forEach(node=>nodes.push(node));
    nodes.forEach(node=>{
      if(node.querySelector?.(':scope > .legacy-ui-icon'))return;
      const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let textNode;
      while((textNode=walker.nextNode())){
        const value=textNode.nodeValue||'';const token=Object.keys(LEGACY_ICON_MAP).find(icon=>value.trimStart().startsWith(icon));if(!token)continue;
        textNode.nodeValue=value.replace(token,'').replace(/^\s+/,'');
        const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.classList.add('legacy-ui-icon');icon.setAttribute('aria-hidden','true');
        const use=document.createElementNS('http://www.w3.org/2000/svg','use');use.setAttribute('href',`#${LEGACY_ICON_MAP[token]}`);icon.appendChild(use);textNode.parentNode.insertBefore(icon,textNode);break;
      }
    });
  }

  function initialise(){
    window.nimbiRefreshOverview=renderOverview;
    const originalStationDetail=window.openStationDetail;
    if(typeof originalStationDetail==='function')window.openStationDetail=function(name){stationWorkspaceTab='detail';document.body.classList.remove('station-directory-open');document.body.classList.add('station-detail-open');const result=originalStationDetail(name);syncStationWorkspace();return result;};
    const originalModeSwitch=window.setAppMode;
    if(typeof originalModeSwitch==='function')window.setAppMode=function(nextMode){
      const directoryWasOpen=currentTab()==='stationinfo'&&document.body.classList.contains('station-directory-open');
      const result=originalModeSwitch(nextMode);
      setTimeout(()=>{
        syncShell();renderOverview();searchItems=null;
        if(directoryWasOpen){stationDirectoryQuery='';stationDirectoryLine='all';stationDirectoryPage=0;renderStationDirectory();}
      },0);
      return result;
    };
    installStationWorkspace();syncThemeControls();syncShell();renderOverview();renderStationDirectory();syncStationWorkspace();enhanceLegacyIcons(document);
    const scheme=matchMedia('(prefers-color-scheme: dark)');scheme.addEventListener?.('change',()=>{if((localStorage.getItem('nimbi_theme')||'dark')==='system')syncThemeControls();});
    const input=document.getElementById('global-search-input');
    input?.addEventListener('input',event=>renderSearch(event.target.value));
    input?.addEventListener('keydown',event=>{
      if(event.key==='ArrowDown'){event.preventDefault();moveSearch(1);}
      else if(event.key==='ArrowUp'){event.preventDefault();moveSearch(-1);}
      else if(event.key==='Enter'){
        const rows=document.getElementById('global-search-results')?._rows||[];
        if(rows.length){event.preventDefault();rows[Math.max(0,searchIndex)]?.action();}
      }else if(event.key==='Escape'){event.preventDefault();closeGlobalSearch();}
    });
    document.addEventListener('keydown',event=>{
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){
        event.preventDefault();document.getElementById('global-search')?.hidden?openGlobalSearch():closeGlobalSearch();
      }else if(event.key==='Escape'&&!document.getElementById('global-search')?.hidden)closeGlobalSearch();
    });
    document.addEventListener('click',event=>{
      const menu=document.getElementById('theme-menu');if(menu&&!menu.hidden&&!event.target.closest('#theme-menu')&&!event.target.closest('[onclick^="toggleThemeMenu"]'))menu.hidden=true;
      const region=document.getElementById('region-menu');if(region&&!region.hidden&&!event.target.closest('#region-menu')&&!event.target.closest('[onclick^="toggleRegionMenu"]'))region.hidden=true;
    });
    document.addEventListener('nimbi-region-change',()=>{searchItems=null;if(currentTab()==='stationinfo')renderStationDirectory();if(currentTab()==='home')renderOverview();});
    if(typeof _syncRailRegionControls==='function')_syncRailRegionControls();
    const uiObserver=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===1)enhanceLegacyIcons(node);})));uiObserver.observe(document.body,{childList:true,subtree:true});
    const panels=[...document.querySelectorAll('.panel')];
    const observer=new MutationObserver(records=>{if(records.some(record=>record.target.classList.contains('active'))){syncShell();if(currentTab()==='home')renderOverview();}});
    panels.forEach(panel=>observer.observe(panel,{attributes:true,attributeFilter:['class']}));
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialise);else initialise();
})();
