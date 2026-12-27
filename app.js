(() => {
  'use strict';
  const DB = window.HISTORY_DATA;
  const topics = DB.topics;
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const shuffle = arr => { const out=[...arr]; for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];} return out; };
  const pct = (n,d) => d ? Math.round(n/d*100) : 0;
  const getTopic = id => topics.find(t=>t.id===Number(id));
  const getSection = id => DB.sections.find(s=>s.id===id);
  const sectionTopics = sectionId => topics.filter(t=>t.group===sectionId);
  const storageKey = 'history-study-2026-v1';
  const baseState = {
    page:'overview', currentTopic:1, currentTicket:1, completed:[], completedTickets:[], knownCards:[], hardCards:[],
    cardIndex:0, cardFlipped:false, quizSession:[], quizIndex:0, quizChoice:null, quizScore:0, quizFinished:false,
    quizRuns:0, quizBest:0, quizLast:0, quizRecorded:false, quizCount:10, quizScope:'all', quizSeen:[], topicFilter:'all', topicSearch:'', timelineSearch:''
  };
  function loadState(){
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');
      return {...baseState,...saved,page:'overview',completed:Array.isArray(saved.completed)?saved.completed:[],completedTickets:Array.isArray(saved.completedTickets)?saved.completedTickets:[],knownCards:Array.isArray(saved.knownCards)?saved.knownCards:[],hardCards:Array.isArray(saved.hardCards)?saved.hardCards:[],quizSeen:Array.isArray(saved.quizSeen)?saved.quizSeen:[],quizSession:[],quizFinished:false,quizChoice:null,quizIndex:0};
    }catch(_){return {...baseState};}
  }
  let state=loadState();
  function save(){
    try{localStorage.setItem(storageKey,JSON.stringify({...state,page:'overview',quizSession:[],quizFinished:false,quizChoice:null,quizIndex:0}));}catch(_){/* storage may be blocked; app remains usable */}
    updateShellStats();
  }
  const navItems=[['overview','⌂','Обзор'],['topics','▤','Все вопросы'],['tickets','▣','Билеты'],['cards','◈','Карточки'],['quiz','✓','Тестирование'],['timeline','↗','Хронология'],['sources','▧','Источники'],['progress','◷','Прогресс']];
  const pageLabels={overview:'ОБЗОР',topics:'ВОПРОСЫ',topic:'ВОПРОС',tickets:'БИЛЕТЫ',ticket:'БИЛЕТ',cards:'КАРТОЧКИ',quiz:'ТЕСТИРОВАНИЕ',timeline:'ХРОНОЛОГИЯ',sources:'ИСТОЧНИКИ',progress:'ПРОГРЕСС'};
  const mainView=$('#mainView');

  function updateShellStats(){
    const done=state.completed.length;
    $('#sideProgressText').textContent=`${done} / ${topics.length}`;
    $('#sideProgressBar').style.width=`${pct(done,topics.length)}%`;
    $('#xpCount').textContent=`${done*10+state.completedTickets.length*20+state.quizRuns*5+state.knownCards.length} XP`;
    const summary=navItems.find(x=>x[0]==='topics');
    if(summary) $$('.nav-item[data-page="topics"] .nav-count').forEach(el=>el.textContent=`${done}/40`);
  }
  function renderNav(){
    const active=state.page==='topic'?'topics':state.page==='ticket'?'tickets':state.page;
    $('#sideNav').innerHTML=navItems.map(([id,icon,label])=>`<button class="nav-item ${active===id?'active':''}" data-action="navigate" data-page="${id}"><span class="nav-icon">${icon}</span><span>${label}</span>${id==='topics'?`<small class="nav-count">${state.completed.length}/40</small>`:''}</button>`).join('');
    $('#pageCrumb').textContent=pageLabels[state.page]||'ОБЗОР';
    updateShellStats();
  }
  function header(eyebrow,title,subtitle=''){
    return `<div class="eyebrow">${esc(eyebrow)}</div><h1 class="page-title">${esc(title)}</h1>${subtitle?`<p class="page-subtitle">${esc(subtitle)}</p>`:''}`;
  }
  function formatSourceReference(value){
    const text=String(value??'');
    const cut=text.indexOf(':');
    if(cut<0)return text;
    const code=text.slice(0,cut).trim();
    const source=(DB.sourceRegistry||[]).find(item=>item.id===code);
    return `${source?source.short:code}: ${text.slice(cut+1).trim()}`;
  }
  function isDone(id){return state.completed.includes(Number(id));}
  function isTicketDone(id){return state.completedTickets.includes(Number(id));}
  function topicRow(t,extra=''){
    return `<button class="question-row" data-action="openTopic" data-id="${t.id}"><span class="question-number">${String(t.id).padStart(2,'0')}</span><span class="question-copy"><strong>${esc(t.title)}</strong><small>${esc(t.period)}${extra?` · ${esc(extra)}`:''}</small></span><span class="row-status ${isDone(t.id)?'done':''}">${isDone(t.id)?'✓':'›'}</span></button>`;
  }

  function renderOverview(){
    const done=state.completed.length;
    const next=topics.find(t=>!isDone(t.id))||topics[0];
    const ticketDone=state.completedTickets.length;
    mainView.innerHTML=`
      <section class="hero">
        <div class="hero-content">
          <div class="eyebrow">ИСТОРИЯ РОССИИ · ЗАЧЁТ · ОСЕНЬ 2026</div>
          <h1>Подготовка к зачёту<br>по истории России</h1>
          <p>40 вопросов из списка преподавателя, 20 билетов с существующего зачёта и конспекты по загруженным учебникам и методическим пособиям. В карточках вопросов указаны использованные разделы и страницы источников.</p>
          <div class="hero-actions"><button class="btn primary" data-action="openTopic" data-id="${next.id}">Продолжить подготовку <span>→</span></button><button class="btn" data-action="navigate" data-page="tickets">Перейти к билетам</button></div>
        </div>
        <div class="hero-progress">
          <div class="hero-progress-top"><span>Изученные вопросы</span><strong>${pct(done,topics.length)}%</strong></div>
          <div class="progress-track"><span style="width:${pct(done,topics.length)}%"></span></div>
          <div class="progress-details"><span>${done} из ${topics.length} отмечено</span><span>${topics.length-done} осталось</span></div>
          <div class="progress-details" style="margin-top:17px"><span>Подготовленные билеты</span><strong>${ticketDone} / 20</strong></div>
          <div class="progress-track" style="margin-top:9px"><span style="width:${pct(ticketDone,20)}%"></span></div>
        </div>
      </section>
      <div class="stat-grid">
        <div class="stat-card"><div class="stat-label">Вопросов к зачёту</div><div class="stat-value">40</div><div class="stat-note">нумерация из исходного файла</div></div>
        <div class="stat-card"><div class="stat-label">Билетов</div><div class="stat-value">20</div><div class="stat-note">по фотографиям зачёта</div></div>
        <div class="stat-card"><div class="stat-label">Тренировочных вопросов</div><div class="stat-value">${DB.quiz.length}</div><div class="stat-note">проверка по ключевым фактам</div></div>
        <div class="stat-card"><div class="stat-label">Пройдено тестов</div><div class="stat-value">${state.quizRuns}</div><div class="stat-note">лучший результат: ${state.quizBest}%</div></div>
      </div>
      <div class="section-heading"><div><h2>Тематические разделы</h2><p>Открой раздел, чтобы увидеть все вопросы и прогресс.</p></div><button class="text-link" data-action="navigate" data-page="topics">Все вопросы →</button></div>
      <div class="section-grid">${DB.sections.map(s=>{const arr=sectionTopics(s.id), n=arr.filter(t=>isDone(t.id)).length;return `<button class="section-card" data-action="filterSection" data-section="${s.id}"><div class="section-card-top"><h3>${esc(s.title)}</h3><span class="count">${n}/${arr.length}</span></div><p>${esc(s.note)}</p><div class="progress-track"><span style="width:${pct(n,arr.length)}%"></span></div></button>`}).join('')}</div>
      <div class="section-heading"><div><h2>Быстрый доступ</h2><p>Разные способы повторения материала.</p></div></div>
      <div class="quick-grid">
        <button class="quick-card" data-action="randomTicket"><span class="quick-icon">▣</span><span><strong>Случайный билет</strong><small>Два вопроса, как на зачёте</small></span></button>
        <button class="quick-card" data-action="navigate" data-page="cards"><span class="quick-icon">◈</span><span><strong>Карточки</strong><small>Даты, события и термины</small></span></button>
        <button class="quick-card" data-action="navigate" data-page="quiz"><span class="quick-icon">✓</span><span><strong>Проверить знания</strong><small>Тематические тесты · 200 заданий с рандомизацией</small></span></button>
      </div>
      <div class="notice"><strong>О материалах.</strong> Формулировки 40 тем взяты из DOCX, билеты сверены с фотографиями. Конспекты и тесты переработаны с приоритетом учебника «История России» под ред. Ю. А. Петрова (2024), пособия ЛЭТИ 2016 года и методических указаний к семинарам ЛЭТИ 2012 года. Для отдельных периодов подключены профильные пособия ЛЭТИ 2004–2015 годов. Источники и страницы указаны в каждом вопросе.</div>`;
  }

  function renderSources(){
    const registry=DB.sourceRegistry||[];
    mainView.innerHTML=`${header('УЧЕБНАЯ БАЗА','Источники и литература','Конспекты и проверочные задания переработаны с опорой на загруженные учебные материалы. Ниже указано, какую роль играет каждый источник.')}
      <section class="source-priority-card"><div class="eyebrow">ПРИНЦИП РАБОТЫ С МАТЕРИАЛАМИ</div><h2>Приоритет источников</h2><ol>${(DB.sourcePolicy||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ol></section>
      <div class="source-catalog">${registry.map((r,i)=>`<article class="source-entry"><div class="source-entry-top"><span class="source-index">${String(i+1).padStart(2,'0')}</span><span class="source-priority">${esc(r.priority||'Учебный источник')}</span></div><h2>${esc(r.short)}</h2><p class="source-full">${esc(r.full)}</p><p>${esc(r.role)}</p><div class="source-coverage"><strong>Охват:</strong> ${esc(r.coverage)}</div></article>`).join('')}</div>
      <div class="notice"><strong>Важно.</strong> PDF-файлы не включены в архив сайта, чтобы не раздувать проект и не дублировать загруженные материалы. В карточках вопросов приведены названия источников, разделы и печатные страницы для сверки с оригиналами.</div>`;
  }

  function renderTopics(){
    const query=(state.topicSearch||'').trim().toLowerCase();
    let list=topics.filter(t=>(state.topicFilter==='all'||t.group===state.topicFilter)&&(!query||`${t.id} ${t.title} ${t.summary} ${t.methodNote||''} ${(t.sources||[]).join(' ')} ${t.plan.join(' ')} ${(t.testFacts||[]).map(x=>`${x.question} ${x.answer} ${x.note}`).join(' ')} ${t.terms.map(x=>x.join(' ')).join(' ')}`.toLowerCase().includes(query)));
    mainView.innerHTML=`${header('СПИСОК К ЗАЧЁТУ','Все вопросы','Все 40 формулировок сохранены в исходной нумерации. Используй поиск по теме, дате или термину.')}
      <div class="toolbar"><input class="field search-field" id="topicSearch" type="search" placeholder="Поиск по вопросам и конспектам…" value="${esc(state.topicSearch)}"><select class="field select-field" id="topicFilter"><option value="all">Все разделы</option>${DB.sections.map(s=>`<option value="${s.id}" ${state.topicFilter===s.id?'selected':''}>${esc(s.title)}</option>`).join('')}</select><span class="caption">${list.length} из 40</span></div>
      <div class="question-list" id="topicList">${list.length?list.map(t=>topicRow(t)).join(''):'<div class="empty-state">По этому запросу ничего не найдено. Попробуй изменить формулировку.</div>'}</div>
      <div class="notice">Конспекты составлены с приоритетом загруженных учебников и пособий ЛЭТИ. В карточке каждого вопроса указаны разделы и страницы источников. Отметка «изучено» нужна только для личного контроля.</div>`;
    $('#topicSearch').addEventListener('input',e=>{state.topicSearch=e.target.value;const pos=e.target.selectionStart;renderTopics();const el=$('#topicSearch');el.focus();el.setSelectionRange(pos,pos);});
    $('#topicFilter').addEventListener('change',e=>{state.topicFilter=e.target.value;renderTopics();});
  }

  function renderTopic(){
    const t=getTopic(state.currentTopic); if(!t){navigate('topics');return;}
    const idx=topics.findIndex(x=>x.id===t.id), prev=topics[idx-1],next=topics[idx+1];
    mainView.innerHTML=`<div class="topic-breadcrumb"><button data-action="navigate" data-page="topics">Все вопросы</button><span>›</span><span>${esc(t.period)}</span><span>›</span><strong>Вопрос ${t.id}</strong></div>
      <div class="eyebrow">ВОПРОС ${String(t.id).padStart(2,'0')} · ${esc(t.period)}</div><h1 class="page-title">${esc(t.title)}</h1>
      <p class="page-subtitle">Опорный ответ для устного выступления. Используй план как структуру ответа, а даты и термины — для конкретики.</p>
      <div class="topic-layout"><div class="topic-main">
        <section class="topic-detail-card"><h2>Опорный конспект: главное по теме</h2><p class="topic-summary">${esc(t.summary)}</p></section>
        ${t.testFacts?.length?`<details class="topic-detail-card test-facts-card" style="margin-top:12px"><summary><strong>Факты и ответы, которые проверяются в тесте</strong><span class="test-facts-count">${t.testFacts.length} пунктов</span></summary><div class="test-facts-list">${t.testFacts.map((f,i)=>`<article class="test-fact"><div class="test-fact-number">${String(i+1).padStart(2,'0')}</div><div><p class="test-fact-question">${esc(f.question)}</p><p class="test-fact-answer"><strong>Ответ:</strong> ${esc(f.answer)}</p><p class="test-fact-note">${esc(f.note)}</p></div></article>`).join('')}</div></details>`:''}
        <section class="topic-detail-card" style="margin-top:12px"><h2>План ответа</h2><ol class="topic-plan">${t.plan.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></section>
        <section class="topic-detail-card" style="margin-top:12px"><h2>Ключевые даты и события</h2><div class="event-list">${t.dates.map(([d,e])=>`<div class="event-row"><span class="event-date">${esc(d)}</span><span class="event-text">${esc(e)}</span></div>`).join('')}</div></section>
        <section class="topic-detail-card" style="margin-top:12px"><h2>Термины</h2><div class="meta-list">${t.terms.map(([a,b])=>`<div class="meta-item"><strong>${esc(a)}</strong><span>${esc(b)}</span></div>`).join('')}</div></section>
        ${t.methodNote?`<section class="topic-detail-card source-focus" style="margin-top:12px"><div class="eyebrow">АКЦЕНТЫ МЕТОДИЧЕСКИХ МАТЕРИАЛОВ</div><h2>На что обратить внимание</h2><p>${esc(t.methodNote)}</p></section>`:''}
        ${t.sources?.length?`<section class="topic-detail-card source-list-card" style="margin-top:12px"><h2>Источники и страницы</h2><p class="source-intro">Страницы указаны по печатной пагинации изданий.</p><ul>${t.sources.map(x=>`<li>${esc(formatSourceReference(x))}</li>`).join('')}</ul><button class="text-link" data-action="navigate" data-page="sources">Открыть список всех учебных материалов →</button></section>`:''}
        <div class="topic-footer"><button class="btn ${isDone(t.id)?'':'primary'}" data-action="toggleTopic" data-id="${t.id}">${isDone(t.id)?'✓ Изучено · снять отметку':'Отметить как изученное'}</button><div class="topic-nav">${prev?`<button class="btn small" data-action="openTopic" data-id="${prev.id}">← Предыдущий</button>`:''}${next?`<button class="btn small" data-action="openTopic" data-id="${next.id}">Следующий →</button>`:''}</div></div>
      </div><aside class="meta-panel"><div class="meta-box"><h3>Вопрос на зачёте</h3><div class="meta-item"><strong>№ ${t.id} из 40</strong><span>${esc(t.period)}</span></div><button class="btn small" style="width:100%;margin-top:12px" data-action="findTicket" data-id="${t.id}">Найти билет с этим вопросом</button></div>
        <div class="meta-box"><h3>Контроль ответа</h3><div class="meta-list"><div class="meta-item"><strong>${t.plan.length} опорных пунктов</strong><span>Постарайся раскрыть каждый пункт своими словами.</span></div><div class="meta-item"><strong>${t.dates.length} дат и событий</strong><span>Используй их для конкретизации ответа.</span></div><div class="meta-item"><strong>${t.terms.length} терминов</strong><span>Проверь, можешь ли объяснить каждый термин.</span></div></div></div>
      </aside></div>`;
  }

  function renderTickets(){
    mainView.innerHTML=`${header('ТРЕНИРОВКА ПО ФОРМАТУ ЗАЧЁТА','Билеты','На фотографиях каждый билет содержит два вопроса: один из первой половины списка и один из второй. Пары перенесены в тренажёр без изменения.')}
      <div class="hero-actions" style="margin-top:18px"><button class="btn primary" data-action="randomTicket">Вытянуть случайный билет ↗</button><button class="btn" data-action="randomUnpreparedTicket">Случайный непройденный</button></div>
      <div class="ticket-grid">${DB.tickets.map((pair,i)=>{const no=i+1;return `<article class="ticket-card"><div class="ticket-card-top"><span class="ticket-no">БИЛЕТ ${String(no).padStart(2,'0')}</span><span class="ticket-status">${isTicketDone(no)?'✓ Подготовлен':'Не отмечен'}</span></div><div class="ticket-subject"><b>${pair[0]}.</b><span>${esc(getTopic(pair[0]).title)}</span></div><div class="ticket-subject"><b>${pair[1]}.</b><span>${esc(getTopic(pair[1]).title)}</span></div><button class="btn" data-action="openTicket" data-id="${no}">Открыть билет →</button></article>`;}).join('')}</div>
      <div class="section-heading"><div><h2>Фотографии исходных билетов</h2><p>Сканированные листы добавлены для сверки с оригиналом.</p></div></div>
      <div class="scan-grid">${DB.scans.map((s,i)=>`<button class="scan-card" data-action="showScan" data-index="${i}"><img src="${esc(s.file)}" alt="${esc(s.title)}" loading="lazy"><span>${esc(s.title)} · Открыть фото</span></button>`).join('')}</div>
      <div class="notice"><strong>Как сопоставлены билеты:</strong> № 1 — темы 1 и 21; № 2 — темы 2 и 22; далее пары продолжаются по тому же правилу до билета № 20 (темы 20 и 40). На втором фото отдельно отсутствует билет № 12 — он добавлен по отдельной фотографии.</div>`;
  }

  function renderTicket(){
    const no=Number(state.currentTicket), pair=DB.tickets[no-1]; if(!pair){navigate('tickets');return;}
    const ticketTopics=pair.map(getTopic);
    mainView.innerHTML=`<div class="topic-breadcrumb"><button data-action="navigate" data-page="tickets">Все билеты</button><span>›</span><strong>Билет ${no}</strong></div>
      ${header(`БИЛЕТ ${String(no).padStart(2,'0')} · УСТНАЯ ПРАКТИКА`,'Билет № '+no,'Попробуй ответить без подсказки, затем сверься с кратким конспектом каждого вопроса.')}
      <div class="ticket-view">${ticketTopics.map(t=>`<article class="ticket-topic"><div class="eyebrow">ВОПРОС ${t.id}</div><h3>${esc(t.title)}</h3><p>${esc(t.summary)}</p><ol class="outline">${t.plan.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><button class="btn small" style="margin-top:12px" data-action="openTopic" data-id="${t.id}">Полный конспект →</button></article>`).join('')}</div>
      <div class="topic-footer"><button class="btn ${isTicketDone(no)?'':'primary'}" data-action="toggleTicket" data-id="${no}">${isTicketDone(no)?'✓ Билет подготовлен · снять отметку':'Отметить билет подготовленным'}</button><div class="topic-nav"><button class="btn small" data-action="randomTicket">Другой случайный билет ↗</button><button class="btn small" data-action="navigate" data-page="tickets">К списку билетов</button></div></div>`;
  }

  function allCards(){
    const list=[];
    topics.forEach(t=>{
      t.terms.forEach((x,i)=>list.push({id:`term-${t.id}-${i}`,topic:t.id,category:'ТЕРМИН',front:x[0],back:x[1]}));
      t.dates.forEach((x,i)=>list.push({id:`date-${t.id}-${i}`,topic:t.id,category:'ДАТА И СОБЫТИЕ',front:x[0],back:x[1]}));
    });
    return list;
  }
  const cards=allCards();
  function renderCards(){
    if(state.cardIndex>=cards.length)state.cardIndex=0;
    const card=cards[state.cardIndex];
    const known=state.knownCards.length;
    mainView.innerHTML=`${header('АКТИВНОЕ ПОВТОРЕНИЕ','Карточки','Проверяй себя по терминам, датам и событиям. Сначала сформулируй ответ, затем переверни карточку.')}
      <div class="flash-layout"><div><div class="flash-card" data-action="cardFlip"><div class="flash-top"><span>${state.cardIndex+1} / ${cards.length}</span><span>${known} знаю</span></div><div><div class="flash-category">${card.category} · ВОПРОС ${card.topic}</div><div class="flash-prompt">${state.cardFlipped?esc(card.back):esc(card.front)}</div><div class="flash-hint">${state.cardFlipped?'Нажми «Дальше», чтобы продолжить.':'Нажми на карточку или на кнопку ниже, чтобы увидеть ответ.'}</div></div><div class="flash-top"><span>${esc(getTopic(card.topic).period)}</span><span>↻ Перевернуть</span></div></div>
        <div class="flash-controls"><button class="btn small" data-action="cardPrev">← Назад</button><div style="display:flex;gap:8px"><button class="btn small" data-action="cardHard">Повторить позже</button><button class="btn small primary" data-action="cardKnow">Знаю ✓</button></div><button class="btn small" data-action="cardNext">Дальше →</button></div>
      </div><aside class="flash-side"><div class="filter-card"><h3>Прогресс карточек</h3><div class="stat-value" style="font-size:28px">${pct(known,cards.length)}%</div><div class="progress-track"><span style="width:${pct(known,cards.length)}%"></span></div><p style="margin-top:8px">${known} из ${cards.length} отмечено как знакомые.</p></div><div class="filter-card"><h3>Отложено на повторение</h3><div class="stat-value" style="font-size:28px">${state.hardCards.length}</div><p>Карточки, которые ты решил повторить позже.</p></div><div class="filter-card"><h3>Откуда карточки</h3><p>Карточки составлены из дат и терминов в 40 опорных конспектах. Они помогают запоминать факты, но не заменяют развёрнутый устный ответ.</p></div><button class="btn" data-action="resetCards">Сбросить отметки карточек</button></aside></div>`;
  }

  function quizPool(scope){
    if(!scope||scope==='all')return DB.quiz;
    if(scope.startsWith('section:')){const id=scope.slice(8);const ids=sectionTopics(id).map(t=>t.id);return DB.quiz.filter(q=>ids.includes(Number(q.topic)));}
    if(scope.startsWith('topic:')){const id=Number(scope.slice(6));return DB.quiz.filter(q=>Number(q.topic)===id);}
    return DB.quiz;
  }
  function quizScopeLabel(scope){
    if(!scope||scope==='all')return 'Весь курс';
    if(scope.startsWith('section:'))return getSection(scope.slice(8))?.title||'Выбранный раздел';
    if(scope.startsWith('topic:')){const t=getTopic(Number(scope.slice(6)));return t?`Вопрос ${String(t.id).padStart(2,'0')} · ${t.title}`:'Выбранная тема';}
    return 'Весь курс';
  }
  function renderQuizStart(){
    const countsByTopic=Object.fromEntries(topics.map(t=>[t.id,DB.quiz.filter(q=>Number(q.topic)===t.id).length]));
    const scope=state.quizScope||'all';
    const pool=quizPool(scope);
    const options=[`<option value="all" ${scope==='all'?'selected':''}>Весь курс (${DB.quiz.length})</option>`,...DB.sections.map(sec=>{
      const secOpt=`<option value="section:${esc(sec.id)}" ${scope===`section:${sec.id}`?'selected':''}>Весь раздел · ${esc(sec.title)} (${quizPool(`section:${sec.id}`).length})</option>`;
      const topicOpts=sectionTopics(sec.id).map(t=>`<option value="topic:${t.id}" ${scope===`topic:${t.id}`?'selected':''}>Вопрос ${String(t.id).padStart(2,'0')} · ${esc(t.title)} (${countsByTopic[t.id]})</option>`).join('');
      return `<optgroup label="${esc(sec.title)}">${secOpt}${topicOpts}</optgroup>`;
    })].join('');
    const available=state.quizSeen.filter(id=>pool.some(q=>q.id===id)).length;
    const remaining=Math.max(0,pool.length-available);
    mainView.innerHTML=`${header('ПРОВЕРКА ЗНАНИЙ','Тестирование',`В банке ${DB.quiz.length} вопросов: по 5 заданий на каждую из 40 тем. Вопросы и варианты ответов перемешиваются при каждом запуске.`)}
      <section class="quiz-picker">
        <div class="quiz-picker-top"><div><div class="eyebrow">НАСТРОЙКА ТЕСТА</div><h2>Выбери тему подготовки</h2><p>Можно пройти весь курс, отдельный исторический период или один конкретный вопрос из билета.</p></div><div class="quiz-bank-total"><strong>${DB.quiz.length}</strong><span>заданий</span></div></div>
        <label class="quiz-field-label" for="quizScopeSelect">Тема или раздел</label>
        <select class="field select-field quiz-scope-select" id="quizScopeSelect">${options}</select>
        <div class="quiz-picker-bottom">
          <label class="quiz-count-wrap"><span class="quiz-field-label">Количество вопросов</span><select class="field select-field" id="quizCountSelect"><option value="5" ${String(state.quizCount)==='5'?'selected':''}>5 вопросов</option><option value="10" ${String(state.quizCount)==='10'?'selected':''}>10 вопросов</option><option value="20" ${String(state.quizCount)==='20'?'selected':''}>20 вопросов</option><option value="40" ${String(state.quizCount)==='40'?'selected':''}>40 вопросов</option><option value="all" ${state.quizCount==='all'?'selected':''}>Все доступные (${pool.length})</option></select></label>
          <button class="btn primary quiz-start-selected" data-action="startSelectedQuiz">Начать случайный тест <span>→</span></button>
        </div>
        <div class="quiz-selection-meta"><span>${esc(quizScopeLabel(scope))}</span><span>${pool.length} заданий · ${remaining} ещё не встречались</span></div>
      </section>
      <div class="section-heading"><div><h2>Быстрый выбор периода</h2><p>Нажми на период, чтобы запустить случайную подборку.</p></div></div>
      <div class="quiz-section-grid">${DB.sections.map(sec=>{const n=quizPool(`section:${sec.id}`).length;return `<button class="quiz-section-card" data-action="startQuiz" data-scope="section:${esc(sec.id)}" data-count="10"><span class="quiz-section-count">${n} заданий</span><strong>${esc(sec.title)}</strong><small>${sec.range[0]}–${sec.range[1]} вопросы · случайные 10</small></button>`;}).join('')}</div>
      <details class="quiz-topic-catalog"><summary>Открыть все 40 тем по отдельности</summary><div class="quiz-topic-list">${topics.map(t=>`<button class="quiz-topic-pick ${scope===`topic:${t.id}`?'selected':''}" data-action="selectQuizScope" data-scope="topic:${t.id}"><span class="quiz-topic-no">${String(t.id).padStart(2,'0')}</span><span class="quiz-topic-title">${esc(t.title)}</span><span class="quiz-topic-count">${countsByTopic[t.id]} тестов</span></button>`).join('')}</div></details>
      <div class="notice"><strong>Рандомизация:</strong> порядок вопросов и варианты ответов перемешиваются. Вопросы не повторяются в новых попытках, пока не пройден весь выбранный пул; затем начинается новый круг. При выборе отдельной темы доступны все 5 заданий по соответствующему вопросу зачёта.</div>
      <div class="section-heading"><div><h2>Результаты</h2><p>Статистика хранится только в этом браузере.</p></div></div><div class="stat-grid"><div class="stat-card"><div class="stat-label">Попыток</div><div class="stat-value">${state.quizRuns}</div></div><div class="stat-card"><div class="stat-label">Лучший результат</div><div class="stat-value">${state.quizBest}%</div></div><div class="stat-card"><div class="stat-label">Последний результат</div><div class="stat-value">${state.quizLast}%</div></div><div class="stat-card"><div class="stat-label">Вопросов в базе</div><div class="stat-value">${DB.quiz.length}</div></div></div>`;
  }
  function startQuiz(count,scope='all'){
    const pool=quizPool(scope);
    const requested=count==='all'?pool.length:Math.max(1,Number(count)||10);
    const size=Math.min(requested,pool.length);
    const seen=new Set(state.quizSeen||[]);
    const unseen=shuffle(pool.filter(q=>!seen.has(q.id)));
    const previouslySeen=shuffle(pool.filter(q=>seen.has(q.id)));
    const selected=[...unseen,...previouslySeen].slice(0,size);
    state.quizCount=count;
    state.quizScope=scope;
    state.quizSession=shuffle(selected).map(q=>{
      const answers=shuffle(q.a.map((text,index)=>({text,correct:index===q.c})));
      return {...q,a:answers.map(x=>x.text),c:answers.findIndex(x=>x.correct)};
    });
    state.quizIndex=0;state.quizChoice=null;state.quizScore=0;state.quizFinished=false;state.quizRecorded=false;state.page='quiz';render();
  }
  function renderQuiz(){
    if(state.quizFinished){
      const score=state.quizScore,total=state.quizSession.length,percent=pct(score,total);
      if(!state.quizRecorded){state.quizRuns+=1;state.quizLast=percent;state.quizBest=Math.max(state.quizBest,percent);state.quizSeen=[...new Set([...(state.quizSeen||[]),...state.quizSession.map(q=>q.id)])];state.quizRecorded=true;save();}
      mainView.innerHTML=`${header('РЕЗУЛЬТАТ ТРЕНИРОВКИ','Тест завершён',`${percent>=80?'Хороший результат.':percent>=60?'Неплохо, но стоит повторить ошибки.':'Вернись к конспектам и попробуй ещё раз.'}`)}<section class="quiz-card"><div class="eyebrow">ТВОЙ РЕЗУЛЬТАТ</div><div class="result-score">${score}<small> / ${total}</small></div><div class="progress-track"><span style="width:${percent}%"></span></div><p class="page-subtitle">Правильных ответов: ${percent}%. Результат сохранён в статистике. Область: ${esc(quizScopeLabel(state.quizScope))}.</p><div class="quiz-actions"><button class="btn" data-action="navigate" data-page="topics">К конспектам</button><button class="btn primary" data-action="startQuiz" data-count="${esc(state.quizCount)}" data-scope="${esc(state.quizScope||'all')}">Новая случайная подборка ↻</button></div></section>`;
      return;
    }
    if(!state.quizSession.length){renderQuizStart();return;}
    const item=state.quizSession[state.quizIndex],chosen=state.quizChoice;
    const topic=getTopic(item.topic);
    mainView.innerHTML=`${header('ПРОВЕРКА ЗНАНИЙ','Тренировочный тест',`Вопрос ${state.quizIndex+1} из ${state.quizSession.length} · Тема ${String(item.topic).padStart(2,'0')}: ${topic?esc(topic.title):''}`)}
      <section class="quiz-card"><div class="quiz-top"><span>ВОПРОС ${state.quizIndex+1} / ${state.quizSession.length}</span><span>ПРАВИЛЬНО: ${state.quizScore}</span></div><div class="quiz-progress"><span style="width:${pct(state.quizIndex,state.quizSession.length)}%"></span></div><h2>${esc(item.q)}</h2><div class="quiz-options">${item.a.map((a,i)=>{let cl='';if(chosen!==null){if(i===item.c)cl='correct';else if(i===chosen)cl='wrong';}return `<button class="quiz-option ${cl}" data-action="quizChoose" data-choice="${i}" ${chosen!==null?'disabled':''}><span class="option-letter">${['A','B','C','D'][i]}</span><span>${esc(a)}</span>${chosen!==null&&i===item.c?'<span style="margin-left:auto;color:var(--mint)">✓</span>':''}</button>`;}).join('')}</div>
      ${chosen!==null?`<div class="quiz-feedback ${chosen===item.c?'good':'bad'}"><strong>${chosen===item.c?'Верно.':'Не совсем.'}</strong> ${esc(item.e)} <span style="display:block;margin-top:5px;color:#8594a4">Вопрос ${item.topic}: ${esc(topic?.title||'')}</span></div>`:''}
      <div class="quiz-actions"><button class="btn quiet" data-action="exitQuiz">Выйти</button>${chosen!==null?`<button class="btn primary" data-action="quizNext">${state.quizIndex===state.quizSession.length-1?'Показать результат':'Следующий вопрос →'}</button>`:''}</div></section>`;
  }

  function yearKey(date){const match=String(date).match(/(\d{3,4})/);return match?Number(match[1]):99999;}
  function renderTimeline(){
    const q=(state.timelineSearch||'').toLowerCase().trim();
    const rows=[];
    topics.forEach(t=>t.dates.forEach(([date,event])=>rows.push({date,event,topic:t.id,title:t.title,year:yearKey(date)})));
    rows.sort((a,b)=>a.year-b.year||a.topic-b.topic);
    const found=rows.filter(x=>!q||`${x.date} ${x.event} ${x.title} ${x.topic}`.toLowerCase().includes(q));
    mainView.innerHTML=`${header('ДАТЫ И СОБЫТИЯ','Хронология','Общий календарь событий из опорных конспектов. Нажми на запись, чтобы открыть соответствующий вопрос.')}
      <div class="toolbar"><input class="field search-field" id="timelineSearch" type="search" placeholder="Найти дату или событие…" value="${esc(state.timelineSearch)}"><span class="caption">${found.length} событий</span></div>
      <div class="timeline" id="timelineList">${found.length?found.map(x=>`<button class="timeline-item" data-action="openTopic" data-id="${x.topic}"><span class="timeline-year">${esc(x.date)}</span><span class="timeline-copy"><strong>${esc(x.event)}</strong><p>Вопрос ${x.topic} · ${esc(x.title)}</p></span></button>`).join(''):'<div class="empty-state">События не найдены.</div>'}</div>`;
    $('#timelineSearch').addEventListener('input',e=>{state.timelineSearch=e.target.value;const pos=e.target.selectionStart;renderTimeline();const el=$('#timelineSearch');el.focus();el.setSelectionRange(pos,pos);});
  }

  function renderProgress(){
    const done=state.completed.length, cardsKnown=state.knownCards.length;
    mainView.innerHTML=`${header('ЛИЧНАЯ СТАТИСТИКА','Прогресс подготовки','Отметки и результаты сохраняются в локальном хранилище браузера на этом устройстве.')}
      <div class="stat-grid"><div class="stat-card"><div class="stat-label">Изучено тем</div><div class="stat-value">${done}/40</div><div class="stat-note">${pct(done,40)}% списка</div></div><div class="stat-card"><div class="stat-label">Подготовлено билетов</div><div class="stat-value">${state.completedTickets.length}/20</div><div class="stat-note">${pct(state.completedTickets.length,20)}% билетов</div></div><div class="stat-card"><div class="stat-label">Карточек знаю</div><div class="stat-value">${cardsKnown}</div><div class="stat-note">из ${cards.length}</div></div><div class="stat-card"><div class="stat-label">Тестов пройдено</div><div class="stat-value">${state.quizRuns}</div><div class="stat-note">лучший результат ${state.quizBest}%</div></div></div>
      <div class="progress-section"><h3>Прогресс по разделам</h3>${DB.sections.map(s=>{const arr=sectionTopics(s.id),n=arr.filter(t=>isDone(t.id)).length;return `<div class="progress-row"><strong>${esc(s.title)}</strong><div class="progress-track"><span style="width:${pct(n,arr.length)}%"></span></div><small>${n}/${arr.length}</small></div>`;}).join('')}</div>
      <div class="progress-section"><h3>Отмеченные вопросы</h3>${done?`<div class="question-list">${topics.filter(t=>isDone(t.id)).map(t=>topicRow(t)).join('')}</div>`:'<p class="page-subtitle">Пока нет отмеченных вопросов. Открой тему и нажми «Отметить как изученное».</p>'}</div>
      <div class="progress-section"><h3>Подготовленные билеты</h3><p class="page-subtitle">${state.completedTickets.length?state.completedTickets.sort((a,b)=>a-b).map(n=>`№ ${n}`).join(' · '):'Пока нет отмеченных билетов.'}</p></div>
      <div class="section-actions"><button class="btn" data-action="exportProgress">Экспорт прогресса</button><button class="btn" data-action="importProgress">Импорт прогресса</button><button class="btn" data-action="resetProgress">Сбросить всю статистику</button><input type="file" id="progressFile" accept="application/json,.json" hidden></div>
      <div class="notice"><strong>Приватность:</strong> прогресс хранится на этом устройстве в браузере. Экспорт создает JSON-файл, который можно перенести на другое устройство через импорт.</div>`;
  }

  function render(){
    renderNav();
    switch(state.page){
      case 'topics':renderTopics();break;
      case 'topic':renderTopic();break;
      case 'tickets':renderTickets();break;
      case 'ticket':renderTicket();break;
      case 'cards':renderCards();break;
      case 'quiz':state.quizSession.length||state.quizFinished?renderQuiz():renderQuizStart();break;
      case 'timeline':renderTimeline();break;
      case 'sources':renderSources();break;
      case 'progress':renderProgress();break;
      default:state.page='overview';renderNav();renderOverview();
    }
    window.scrollTo({top:0,behavior:'instant'});
  }
  function navigate(page){state.page=page;if(page==='topics'){state.topicFilter='all';state.topicSearch='';}render();closeMobileNav();}
  function openTopic(id){state.currentTopic=Number(id);state.page='topic';render();closeMobileNav();}
  function openTicket(id){state.currentTicket=Number(id);state.page='ticket';render();closeMobileNav();}
  function toggleNumber(arrName,id){const arr=state[arrName],n=Number(id);state[arrName]=arr.includes(n)?arr.filter(x=>x!==n):[...arr,n];save();render();}

  function showScan(index){
    const scan=DB.scans[Number(index)];if(!scan)return;
    $('#modalCard').innerHTML=`<div class="modal-head"><h3>${esc(scan.title)} · оригинальная фотография</h3><button class="modal-close" data-action="closeModal" aria-label="Закрыть">✕</button></div><img src="${esc(scan.file)}" alt="${esc(scan.title)}"><p class="page-subtitle" style="margin:12px 4px 2px">${esc(scan.caption)}</p>`;
    $('#modalOverlay').classList.add('open');$('#modalOverlay').setAttribute('aria-hidden','false');
  }
  function closeModal(){$('#modalOverlay').classList.remove('open');$('#modalOverlay').setAttribute('aria-hidden','true');}
  function openSearch(){const o=$('#searchOverlay');o.classList.add('open');o.setAttribute('aria-hidden','false');$('#globalSearch').value='';renderSearchResults('');setTimeout(()=>$('#globalSearch').focus(),20);}
  function closeSearch(){const o=$('#searchOverlay');o.classList.remove('open');o.setAttribute('aria-hidden','true');}
  function renderSearchResults(query){
    const q=query.toLowerCase().trim();
    const found=topics.filter(t=>!q||`${t.id} ${t.title} ${t.summary} ${t.methodNote||''} ${(t.sources||[]).join(' ')} ${t.plan.join(' ')} ${t.dates.map(x=>x.join(' ')).join(' ')} ${t.terms.map(x=>x.join(' ')).join(' ')}`.toLowerCase().includes(q)).slice(0,14);
    $('#searchResults').innerHTML=found.length?found.map(t=>`<button class="search-result" data-action="searchOpenTopic" data-id="${t.id}"><span class="question-number">${String(t.id).padStart(2,'0')}</span><span><b>${esc(t.title)}</b><small>${esc(t.period)} · ${isDone(t.id)?'изучено':'не отмечено'}</small></span></button>`).join(''):`<div class="empty-state">Ничего не найдено.</div>`;
  }
  function findTicketForTopic(id){
    const no=DB.tickets.findIndex(pair=>pair.includes(Number(id)))+1;
    if(no>0)openTicket(no);else navigate('tickets');
  }
  function closeMobileNav(){$('#sidebar').classList.remove('open');$('#mobileScrim').classList.remove('open');}

  document.addEventListener('click',e=>{
    const target=e.target.closest('[data-action]');if(!target)return;
    const action=target.dataset.action,id=target.dataset.id;
    if(target.tagName==='A')e.preventDefault();
    switch(action){
      case 'navigate':navigate(target.dataset.page);break;
      case 'openTopic':openTopic(id);break;
      case 'filterSection':state.topicFilter=target.dataset.section;state.topicSearch='';state.page='topics';render();break;
      case 'toggleTopic':toggleNumber('completed',id);break;
      case 'openTicket':openTicket(id);break;
      case 'toggleTicket':toggleNumber('completedTickets',id);break;
      case 'randomTicket':openTicket(1+Math.floor(Math.random()*20));break;
      case 'randomUnpreparedTicket':{const avail=DB.tickets.map((_,i)=>i+1).filter(n=>!isTicketDone(n));openTicket(avail.length?avail[Math.floor(Math.random()*avail.length)]:1+Math.floor(Math.random()*20));break;}
      case 'findTicket':findTicketForTopic(id);break;
      case 'showScan':showScan(target.dataset.index);break;
      case 'closeModal':closeModal();break;
      case 'cardFlip':state.cardFlipped=!state.cardFlipped;renderCards();break;
      case 'cardNext':state.cardIndex=(state.cardIndex+1)%cards.length;state.cardFlipped=false;renderCards();break;
      case 'cardPrev':state.cardIndex=(state.cardIndex-1+cards.length)%cards.length;state.cardFlipped=false;renderCards();break;
      case 'cardKnow':{const c=cards[state.cardIndex];if(c&&!state.knownCards.includes(c.id))state.knownCards.push(c.id);state.hardCards=state.hardCards.filter(x=>x!==c?.id);state.cardIndex=(state.cardIndex+1)%cards.length;state.cardFlipped=false;save();renderCards();break;}
      case 'cardHard':{const c=cards[state.cardIndex];if(c&&!state.hardCards.includes(c.id))state.hardCards.push(c.id);state.cardIndex=(state.cardIndex+1)%cards.length;state.cardFlipped=false;save();renderCards();break;}
      case 'resetCards':if(confirm('Сбросить отметки всех карточек?')){state.knownCards=[];state.hardCards=[];state.cardIndex=0;state.cardFlipped=false;save();renderCards();}break;
      case 'startQuiz':startQuiz(target.dataset.count,target.dataset.scope||'all');break;
      case 'startSelectedQuiz':{const scope=$('#quizScopeSelect')?.value||'all';const count=$('#quizCountSelect')?.value||'10';startQuiz(count,scope);break;}
      case 'selectQuizScope':state.quizScope=target.dataset.scope||'all';state.quizCount=10;renderQuizStart();break;
      case 'quizChoose':if(state.quizChoice===null){state.quizChoice=Number(target.dataset.choice);if(state.quizChoice===state.quizSession[state.quizIndex].c)state.quizScore++;renderQuiz();}break;
      case 'quizNext':state.quizIndex++;state.quizChoice=null;if(state.quizIndex>=state.quizSession.length)state.quizFinished=true;renderQuiz();break;
      case 'exitQuiz':state.quizSession=[];state.quizFinished=false;state.page='quiz';render();break;
      case 'openSearch':openSearch();break;
      case 'searchOpenTopic':closeSearch();openTopic(id);break;
      case 'exportProgress':exportProgress();break;
      case 'importProgress':$('#progressFile').click();break;
      case 'resetProgress':if(confirm('Удалить все отметки вопросов, билетов и статистику тестов? Это действие нельзя отменить.')){const clean={...baseState};Object.assign(state,clean);save();render();}break;
    }
  });
  $('#globalSearch').addEventListener('input',e=>renderSearchResults(e.target.value));
  $('#searchOverlay').addEventListener('click',e=>{if(e.target.id==='searchOverlay')closeSearch();});
  $('#modalOverlay').addEventListener('click',e=>{if(e.target.id==='modalOverlay')closeModal();});
  $('#menuButton').addEventListener('click',()=>{$('#sidebar').classList.toggle('open');$('#mobileScrim').classList.toggle('open');});
  $('#mobileScrim').addEventListener('click',closeMobileNav);
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch();}
    if(e.key==='Escape'){closeSearch();closeModal();closeMobileNav();}
  });
  function exportProgress(){
    const payload={version:1,created:new Date().toISOString(),completed:state.completed,completedTickets:state.completedTickets,knownCards:state.knownCards,hardCards:state.hardCards,quizRuns:state.quizRuns,quizBest:state.quizBest,quizLast:state.quizLast,quizSeen:state.quizSeen};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='history-progress.json';a.click();URL.revokeObjectURL(url);
  }
  $('#mainView').addEventListener('change',e=>{
    if(e.target.id==='progressFile'&&e.target.files?.[0]){
      const reader=new FileReader();reader.onload=()=>{try{const d=JSON.parse(reader.result);state.completed=Array.isArray(d.completed)?d.completed.filter(n=>getTopic(n)).map(Number):[];state.completedTickets=Array.isArray(d.completedTickets)?d.completedTickets.filter(n=>n>=1&&n<=20).map(Number):[];state.knownCards=Array.isArray(d.knownCards)?d.knownCards.filter(id=>cards.some(c=>c.id===id)):[];state.hardCards=Array.isArray(d.hardCards)?d.hardCards.filter(id=>cards.some(c=>c.id===id)):[];state.quizRuns=Number(d.quizRuns)||0;state.quizBest=Number(d.quizBest)||0;state.quizLast=Number(d.quizLast)||0;state.quizSeen=Array.isArray(d.quizSeen)?d.quizSeen.filter(id=>DB.quiz.some(q=>q.id===id)):[];save();render();alert('Прогресс импортирован.');}catch(_){alert('Не удалось прочитать файл прогресса.');}};reader.readAsText(e.target.files[0]);
    }
  });

  render();
  if('serviceWorker' in navigator && location.protocol.startsWith('http')){
    window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
  }
})();
