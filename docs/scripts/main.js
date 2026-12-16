(() => {
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const { profile, topics, projects, demos } = window.portfolio;
  const items = [...projects, ...demos];
  const dialog = $('#viewer');
  const body = $('#view-content');
  const nav = $('#nav');
  const landing = $('#landing');
  const detail = $('#detail');
  const icon = id => `<svg class="ic" aria-hidden="true"><use href="#${id}"/></svg>`;
  const english = () => root.lang === 'en';
  const t = text => Array.isArray(text) ? text[english() ? 1 : 0] || text[0] : text;
  // Project text can contain code, angled brackets and quotes.
  const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const copy = text => escape(t(text));
  let filter = 'all';
  let disposeDemo;
  let activeItem;
  let returnPoint;

  function remember(key, value) {
    try { localStorage.setItem('pages-' + key, value); } catch {}
  }
  function label(el, value) {
    el.setAttribute('aria-label', value);
    el.title = value;
  }

  function updateTheme() {
    const dark = root.dataset.theme === 'dark';
    label($('#theme'), dark ? t(['切换浅色外观', 'Light mode']) : t(['切换深色外观', 'Dark mode']));
    $('meta[name=theme-color]').content = dark ? '#211815' : '#f6ece9';
  }
  $('#theme').onclick = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    remember('theme', root.dataset.theme);
    updateTheme();
  };

  $('.languages').onclick = event => {
    const language = event.target.closest('button')?.dataset.language;
    if (!language || root.lang === language) return;
    root.lang = language;
    remember('language', language);
    renderPage();
    if (activeItem) showItem(activeItem);
  };

  function links(entries) {
    return entries.filter(([href]) => href).map(([href, name]) =>
      `<a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${copy(name)} ${icon('out')}</a>`
    ).join('');
  }

  function renderCatalog() {
    const visible = item => filter === 'all' || item.topic === filter;
    const groups = [
      { title: ['个人项目', 'Personal projects'], entries: projects.filter(visible) },
      { title: ['交互演示', 'Interactive demos'], entries: demos.filter(visible) }
    ];
    for (const button of $('.filters').children) {
      button.setAttribute('aria-pressed', String(button.dataset.topic === filter));
    }
    $('#catalog').innerHTML = groups.filter(group => group.entries.length).map(group => `
      <div class="group">
        <h3 class="group-title">${copy(group.title)}</h3>
        <ul class="entries">${group.entries.map(item => `
          <li>
            <a class="entry" href="#view/${escape(item.id)}">
              <div>
                <h4>${copy(item.title)}${item.status ? ` <span class="tag">${copy(item.status)}</span>` : ''}</h4>
                <p>${copy(item.summary)}</p>
              </div>
              <span class="entry-icon">${icon(demos.includes(item) ? 'play' : 'forward')}</span>
            </a>
          </li>`).join('')}
        </ul>
      </div>`).join('');
    const count = items.filter(visible).length;
    const topic = t(topics[filter]?.name || ['全部方向','All topics']);
    $('#filter-status').textContent = topic + t([` · 共 ${count} 项`, ` · ${count} ${count === 1 ? 'entry' : 'entries'}`]);
    window.portfolioMotion();
  }

  $('.filters').onclick = event => {
    const topic = event.target.closest('button')?.dataset.topic;
    if (topic) { filter = topic; renderCatalog(); }
  };

  function renderPage() {
    document.title = t(['My Pages · 个人作品集', 'My Pages · Portfolio']);
    document.querySelectorAll('[data-en]').forEach(el => {
      el.dataset.zh ??= el.textContent;
      el.textContent = english() ? el.dataset.en : el.dataset.zh;
    });
    for (const button of $('.languages').children) {
      button.setAttribute('aria-pressed', String(button.dataset.language === root.lang));
    }
    label($('.close'), t(['关闭', 'Close']));
    nav.setAttribute('aria-label', t(['主导航', 'Main navigation']));
    nav.querySelectorAll('a').forEach(link => label(link, link.querySelector('span').textContent));
    $('.languages').setAttribute('aria-label', t(['语言', 'Language']));
    $('.filters').setAttribute('aria-label', t(['按方向筛选', 'Filter by topic']));
    $('#year').textContent = new Date().getFullYear();
    $('#bio').textContent = t(profile.bio);
    $('#contacts').innerHTML = links([
      [profile.github, 'GitHub'], [profile.email && 'mailto:' + profile.email, ['邮箱', 'Email']],
      [profile.resume, ['简历', 'Résumé']]
    ]);
    const featured = projects[0];
    const highlight = $('#highlight');
    highlight.hidden = !featured;
    if (featured) {
      highlight.href = '#view/' + featured.id;
      highlight.innerHTML = `<span>${copy(featured.status || ['项目','Project'])}</span> ${copy(featured.title)} ${icon('out')}`;
    }
    const total = projects.length;
    const counts = [t([`${total} 个项目`, `${total} project${total === 1 ? '' : 's'}`])];
    if (demos.length) counts.push(t([`${demos.length} 个交互演示`, `${demos.length} interactive demo${demos.length === 1 ? '' : 's'}`]));
    $('#counts').textContent = counts.join('  ·  ');
    const expanded = [...$('#interests').children].map(details => details.open);
    $('#interests').innerHTML = Object.values(topics).map((topic, i) => `
      <details ${expanded[i] ? 'open' : ''}>
        <summary>${icon(topic.icon)}${copy(topic.title || topic.name)}${icon('chevron')}</summary>
        <p>${copy(topic.question)}</p>
      </details>`).join('');
    const activeTopics = Object.keys(topics).filter(id => items.some(item => item.topic === id));
    $('.filters').innerHTML = ['all', ...activeTopics].map(id => `
      <button type="button" data-topic="${escape(id)}">${copy(topics[id]?.name || ['全部', 'All'])}</button>`).join('');
    $('.filters').hidden = activeTopics.length < 2;
    updateTheme();
    renderCatalog();
  }

  // Only mount actual result files when the corresponding project is open.
  function renderProject(item) {
    const media = (item.media || []).filter(file => file.src);
    const gallery = media.map(({src, video, caption}) => `<figure>
      ${video ? `<video controls playsinline preload="metadata" src="${escape(src)}" aria-label="${copy(caption || item.title)}"></video>` :
        `<button type="button" class="zoom" aria-label="${t(['放大图片', 'Enlarge image'])} · ${copy(caption || item.title)}"><img src="${escape(src)}" alt="${copy(caption || item.title)}"></button>`}
      ${caption ? `<figcaption>${copy(caption)}</figcaption>` : ''}
    </figure>`).join('');
    body.insertAdjacentHTML('beforeend', `
      <p class="lead">${copy(item.summary)}</p>
      <div class="profile-links">${links([[item.code, ['项目代码', 'Code']], [item.link, ['在线体验', 'Live demo']]])}</div>
      ${gallery ? `<section class="gallery"><h2>${t(['项目成果', 'Results'])}</h2>${gallery}</section>` : ''}
      ${(item.sections || []).map(section => `<section class="notes"><h2>${copy(section.heading)}</h2><p>${copy(section.text)}</p></section>`).join('')}`);
  }

  function showItem(item) {
    disposeDemo?.();
    disposeDemo = undefined;
    const fromHero = returnPoint?.target.id === 'highlight';
    $('#back span').textContent = fromHero ? t(['返回首页', 'Back to home']) : t(['返回项目列表', 'Back to projects']);
    $('#back').href = fromHero ? '#home' : '#projects';
    const demo = demos.includes(item);
    body.innerHTML = `
      <div class="kind mono"><span class="tag">${copy(demo ? ['交互演示','Interactive demo'] : item.status || ['个人项目','Personal project'])}</span>
        ${copy(topics[item.topic].name)}</div>
      <h1 tabindex="-1" id="view-title">${copy(item.title)}</h1>`;
    if (demo) disposeDemo = window.portfolioDemos[item.id](body, t, icon);
    else renderProject(item);
    document.title = $('#view-title').textContent + ' · My Pages';
  }

  body.addEventListener('click', event => {
    const image = event.target.closest('.zoom')?.querySelector('img');
    if (!image) return;
    $('#viewer img').src = image.src;
    $('#viewer img').alt = image.alt;
    $('#image-caption').textContent = image.alt;
    dialog.showModal();
  });
  $('.close').onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  dialog.onclose = () => $('#viewer img').removeAttribute('src');

  // Hash links preserve the original shareable addresses on both file:// and GitHub Pages.
  landing.addEventListener('click', event => {
    const target = event.target.closest('a[href^="#view/"]');
    if (!target || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    returnPoint = { hash: location.hash, top: scrollY, target };
  });
  // Explicit navigation from a detail view should always go to the named section.
  document.addEventListener('click', event => {
    if (activeItem && event.target.closest('header a, footer a, .skip') &&
        !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) returnPoint = undefined;
  });

  function route(event) {
    if (dialog.open) dialog.close();
    const previous = activeItem;
    const id = location.hash.startsWith('#view/') && location.hash.slice(6);
    activeItem = items.find(item => item.id === id);
    landing.hidden = Boolean(activeItem);
    detail.hidden = !activeItem;
    if (activeItem) {
      showItem(activeItem);
      scrollTo({top:0, behavior:'instant'});
      $('#view-title').focus({preventScroll:true});
    } else {
      disposeDemo?.();
      disposeDemo = undefined;
      body.replaceChildren();
      document.title = t(['My Pages · 个人作品集', 'My Pages · Portfolio']);
      if (previous || !event) {
        const target = ['#projects','#about','#home'].includes(location.hash) ? $(location.hash) : $('#home');
        if (previous && location.hash === returnPoint?.hash) {
          scrollTo({top:returnPoint.top, behavior:'instant'});
          const targetLink = returnPoint.target.isConnected ? returnPoint.target :
            [...landing.querySelectorAll('a')].find(a => a.hash === returnPoint.target.hash && a.id === returnPoint.target.id);
          targetLink?.focus({preventScroll:true});
        } else {
          target.scrollIntoView({behavior:'instant'});
        }
      }
    }
    window.portfolioMotion();
  }
  function goBack(event) {
    if (returnPoint && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      event.preventDefault();
      history.back();
    } else if (event.type === 'keydown') location.hash = $('#back').hash;
  }
  $('#back').onclick = goBack;
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && activeItem && !dialog.open && !document.fullscreenElement) goBack(event);
  });
  window.addEventListener('hashchange', route);
  renderPage();
  route();
})();
