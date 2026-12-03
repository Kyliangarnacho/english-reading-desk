'use strict';
(() => {
  const bank = window.STUDY_MATH_DATA;
  const subjects = bank?.subjects || [];
  const papers = bank?.papers || [];
  const chapters = new Map(subjects.flatMap(subject => subject.chapters.map(
    ([id, name]) => [id, {id, name, subject: subject.id}]
  )));
  const subjectById = new Map(subjects.map(subject => [subject.id, subject]));
  const items = [
    ...papers.filter(paper => paper.kind === 'real').reverse(),
    ...papers.filter(paper => paper.kind === 'mock')
  ].flatMap(paper => paper.questions.map(question => ({...question, paper})));
  const itemById = new Map(items.map(item => [item.id, item]));
  const chapterCounts = new Map();
  for (const item of items) chapterCounts.set(item.chapter, (chapterCounts.get(item.chapter) || 0) + 1);
  const byType = new Intl.Collator('zh-CN');
  const kinds = {real: '真题', mock: '模拟题'};
  const pageSize = 20;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => (
    {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]
  ));
  const plain = value => value.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, '');
  const itemLabel = item => `${item.paper.label} · 第 ${item.number} 题`;
  const searchable = new Map(items.map(item => [item.id, plain([
    itemLabel(item), item.id, item.title, item.type, item.method, ...item.tags,
    chapters.get(item.chapter).name, subjectById.get(chapters.get(item.chapter).subject).name,
    kinds[item.paper.kind]
  ].filter(Boolean).join(' '))]));

  function describe() {
    const real = papers.filter(paper => paper.kind === 'real');
    const mock = papers.length - real.length;
    return real.length
      ? `${real[0].id}–${real.at(-1).id} 年真题 · ${mock} 套模拟题 · ${items.length} 题`
      : '数学一分类题库';
  }

  function bankHref(state = {}) {
    const options = new URLSearchParams();
    for (const key of ['type', 'kind', 'paper', 'q']) {
      if (state[key]) options.set(key, state[key]);
    }
    const path = state.chapter || state.subject || (options.size ? 'all' : '');
    return `#math${path ? '/' + path : ''}${options.size ? '?' + options : ''}`;
  }

  function imageLinks(clips, label) {
    return clips.map((clip, index) => `
      <a class="signal-image-link" href="./math-assets/${escape(clip.file)}" target="_blank" rel="noopener"
        aria-label="${escape(label)}，第 ${index + 1} 张，打开大图">
        <img src="./math-assets/${escape(clip.file)}" width="${clip.width}" height="${clip.height}"
          loading="lazy" decoding="async" alt="${escape(label)}，PDF 第 ${clip.page} 页">
      </a>`).join('');
  }

  function imageArea(clips, label, title, zoomLabel) {
    return `<div class="math-image-area">
      <div class="math-image-toolbar">
        <p class="signal-clip-label">${title} <span class="math-open-image-hint">点击图片查看大图</span></p>
        <button class="math-zoom" type="button" data-math-zoom="${zoomLabel}" aria-pressed="false">放大${zoomLabel}</button>
      </div>
      <div class="math-image-strip">${imageLinks(clips, label)}</div>
    </div>`;
  }

  function sourceLine(item, role, label, extra = '') {
    const pages = [...new Set(item[role].map(clip => clip.page))].join('、');
    return `<p class="signal-source">${label}　${escape(item[role + 'Source'])} · PDF 第 ${pages} 页${extra}</p>`;
  }

  function exercise(item, open = false) {
    const label = itemLabel(item);
    const questionUrl = `#math-question/${escape(item.id)}`;
    return `<details class="signal-exercise math-exercise" ${open ? 'open ' : ''}id="math-${escape(item.id)}">
      <summary class="signal-exercise-summary">
        <span class="signal-exercise-text">
          <span class="signal-exercise-ref">${escape(label)}</span>
          ${open ? '' : `<strong>${escape(item.title)}</strong>`}
        </span>
        <span class="signal-exercise-action" aria-hidden="true"></span>
      </summary>
      <div class="signal-exercise-body">
        ${imageArea(item.question, label + '原题', '原题', '题图')}
        ${item.questionNote ? `<p class="signal-answer-note">${escape(item.questionNote)}</p>` : ''}
        ${sourceLine(item, 'question', '题面来源', open ? '' : ` <a href="${questionUrl}">单题页</a>`)}
        <details class="signal-answer">
          <summary><span class="signal-answer-open">展开参考答案</span><span class="signal-answer-close">收起参考答案</span></summary>
          <div class="signal-answer-body">
            ${item.answer.length ? imageArea(item.answer, label + '参考答案', '参考解析', '解析图') : ''}
            ${item.note ? `<p class="signal-answer-note">${escape(item.note)}</p>` : ''}
            ${item.answer.length ? sourceLine(item, 'answer', '解析来源') : ''}
            ${item.answerText ? `<div class="math-supplement"><h3>整理补解</h3><p>${escape(item.answerText)}</p></div>` : ''}
            ${item.tags.length ? `<p class="signal-source">相关考点　${escape(item.tags.join('、'))}</p>` : ''}
          </div>
        </details>
      </div>
    </details>`;
  }

  function option(value, name) {
    return `<option value="${escape(value)}">${escape(name)}</option>`;
  }

  function readFilters(id) {
    const [path, query] = (id || '').split('?');
    const parameters = new URLSearchParams(query);
    const chapter = chapters.get(path);
    const subject = chapter?.subject || (subjectById.has(path) ? path : '');
    const kind = Object.hasOwn(kinds, parameters.get('kind')) ? parameters.get('kind') : '';
    return {
      subject, kind, chapter: chapter?.id || '', type: parameters.get('type') || '',
      paper: parameters.get('paper') || '', q: parameters.get('q') || ''
    };
  }

  function renderBank(main, id) {
    const state = readFilters(id);
    main.innerHTML = `<div class="signal-desk math-desk">
      <div class="page-heading study-heading math-heading">
        <h1>考研数学一</h1>
        <p>${escape(describe())}</p>
      </div>
      <nav class="math-subjects" aria-label="数学一科目">
        ${[{id:'', name:'全部科目'}, ...subjects].map(subject => `<a data-math-subject="${subject.id}" href="${bankHref({subject: subject.id})}">
          <span>${escape(subject.name)}</span>
          <small>${items.filter(item => !subject.id || item.chapter.startsWith(subject.id)).length} 题</small>
        </a>`).join('')}
      </nav>
      <form class="signal-tools math-tools" aria-label="筛选数学题">
        <label><span id="math-chapter-label">章节</span><select name="chapter" aria-labelledby="math-chapter-label"></select></label>
        <label><span id="math-type-label">细题型</span><select name="type" aria-labelledby="math-type-label"></select></label>
        <label><span id="math-kind-label">题源</span><select name="kind" aria-labelledby="math-kind-label">${option('', '真题和模拟题')}${Object.entries(kinds).map(([key, label]) => option(key, label)).join('')}</select></label>
        <label><span id="math-paper-label">试卷</span><select name="paper" aria-labelledby="math-paper-label"></select></label>
        <label class="math-search"><span id="math-search-label">搜题</span><input name="q" aria-labelledby="math-search-label" type="search" placeholder="例如：格林公式、2024 第19题" autocomplete="off"></label>
      </form>
      <div class="math-status">
        <p class="signal-result-count" role="status"></p>
        <a href="#math" class="math-reset">清空筛选</a>
      </div>
      <div class="math-results"></div>
      <button class="signal-more" type="button" hidden>显示更多题目</button>
      <details class="signal-source-note"><summary>分类依据与资料说明</summary>
        <ul>${(bank?.notes || []).map(note => `<li>${escape(note)}</li>`).join('')}
          ${bank?.syllabus ? `<li><a href="${escape(bank.syllabus.url)}" target="_blank" rel="noopener">${escape(bank.syllabus.name)}</a></li>` : ''}
        </ul>
      </details>
    </div>`;
    const controls = main.querySelector('.math-tools').elements;
    const results = main.querySelector('.math-results');
    const count = main.querySelector('[role="status"]');
    const more = main.querySelector('.signal-more');
    const reset = main.querySelector('.math-reset');
    const subjectLinks = main.querySelectorAll('[data-math-subject]');
    const chapterOrder = new Map([...chapters.keys()].map((chapter, index) => [chapter, index]));
    let groups, total, shown;

    function appendPage() {
      let remaining = pageSize;
      for (const group of groups) {
        if (!remaining) break;
        if (group.shown === group.items.length) continue;
        if (!group.node) {
          const node = document.createElement('section');
          node.className = 'signal-result-section math-result-group';
          const chapter = chapters.get(group.chapter).name;
          const href = bankHref({...state, chapter: group.chapter, type: group.type, q: ''});
          node.innerHTML = `<p class="math-chapter-name">${escape(chapter)}</p>
            <h2><a href="${escape(href)}">${escape(group.type)}</a> <small>${group.items.length} 题</small></h2>`;
          results.append(node);
          group.node = node;
        }
        const batch = group.items.slice(group.shown, group.shown + remaining);
        group.node.insertAdjacentHTML('beforeend', batch.map(item => exercise(item)).join(''));
        group.shown += batch.length;
        shown += batch.length;
        remaining -= batch.length;
      }
      count.textContent = shown < total ? `共 ${total} 题 · 已显示 ${shown} 题` : `共 ${total} 题`;
      more.hidden = shown >= total;
    }

    function updateOptions() {
      for (const link of subjectLinks) {
        const subject = link.dataset.mathSubject;
        if (subject === state.subject) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
        link.href = bankHref({subject, kind: state.kind, paper: state.paper, q: state.q});
      }
      const withinSubject = [...chapters.values()].filter(chapter => !state.subject || chapter.subject === state.subject);
      controls.chapter.innerHTML = option('', '全部章节') + withinSubject.map(
        chapter => option(chapter.id, `${chapter.name}（${chapterCounts.get(chapter.id) || 0}）`)
      ).join('');
      controls.chapter.value = state.chapter;
      controls.kind.value = state.kind;
      const paperOptions = papers.filter(paper => !state.kind || paper.kind === state.kind).sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'real' ? -1 : 1;
        return a.kind === 'real' ? b.id.localeCompare(a.id) : a.id.localeCompare(b.id);
      });
      if (!paperOptions.some(paper => paper.id === state.paper)) state.paper = '';
      controls.paper.innerHTML = option('', '全部试卷') + paperOptions.map(paper => option(paper.id, paper.label)).join('');
      controls.paper.value = state.paper;
      const scoped = items.filter(item => (!state.chapter || item.chapter === state.chapter) &&
        (!state.subject || item.chapter.startsWith(state.subject)) &&
        (!state.kind || item.paper.kind === state.kind) &&
        (!state.paper || item.paper.id === state.paper));
      const typeCounts = new Map();
      for (const item of scoped) typeCounts.set(item.type, (typeCounts.get(item.type) || 0) + 1);
      if (!typeCounts.has(state.type)) state.type = '';
      controls.type.innerHTML = option('', '全部细题型') + [...typeCounts.keys()].sort(byType.compare).map(
        name => option(name, `${name}（${typeCounts.get(name)}）`)
      ).join('');
      controls.type.value = state.type;
      return scoped;
    }

    function applyFilters() {
      const scoped = updateOptions();
      const words = state.q.trim().split(/\s+/).filter(Boolean).map(plain);
      const matching = scoped.filter(item => (!state.type || item.type === state.type) &&
        words.every(word => searchable.get(item.id).includes(word)));
      const index = new Map();
      for (const item of matching) {
        const key = `${item.chapter}/${item.type}`;
        if (!index.has(key)) index.set(key, {chapter: item.chapter, type: item.type, items: [], shown: 0});
        index.get(key).items.push(item);
      }
      groups = [...index.values()].sort((a, b) =>
        chapterOrder.get(a.chapter) - chapterOrder.get(b.chapter) ||
        b.items.length - a.items.length || byType.compare(a.type, b.type));
      total = matching.length;
      shown = 0;
      results.innerHTML = total ? '' : '<p class="signal-empty">没有符合筛选条件的题目。</p>';
      reset.hidden = !Object.values(state).some(Boolean);
      appendPage();
    }

    function syncUrl() {
      const url = bankHref(state);
      if (location.hash !== url) history.replaceState(null, '', url);
    }

    main.querySelector('.math-tools').addEventListener('submit', event => event.preventDefault());
    for (const key of ['chapter', 'type', 'kind', 'paper']) {
      controls[key].addEventListener('change', () => {
        state[key] = controls[key].value;
        if (key === 'chapter') {
          if (state.chapter) state.subject = chapters.get(state.chapter).subject;
          state.type = '';
        }
        applyFilters();
        syncUrl();
      });
    }
    controls.q.value = state.q;
    controls.q.addEventListener('input', () => {
      state.q = controls.q.value;
      applyFilters();
      syncUrl();
    });
    more.addEventListener('click', appendPage);
    applyFilters();
  }

  function render(main, page, id) {
    if (page === 'math') {
      renderBank(main, id);
      return;
    }
    const item = itemById.get(id);
    if (!item) {
      main.innerHTML = '<div class="empty-state"><h1>未找到这道题</h1><a href="#math">返回数学一题库</a></div>';
      return;
    }
    const chapter = chapters.get(item.chapter);
    main.innerHTML = `<div class="signal-desk signal-single math-desk">
      <a class="back-link" href="${bankHref({chapter: item.chapter})}">返回${escape(chapter.name)}</a>
      <div class="page-heading study-heading"><h1>${escape(item.title)}</h1>
        <p>${escape(itemLabel(item))}</p>
      </div>
      ${exercise(item, true)}
      <a class="signal-related-link" href="${escape(bankHref({chapter: item.chapter, type: item.type}))}">
        查看同型题 · ${escape(item.type)}
      </a>
    </div>`;
  }

  window.StudyMath = {describe, render};

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-math-zoom]');
    if (!button) return;
    const area = button.closest('.math-image-area');
    const zoomed = button.getAttribute('aria-pressed') === 'false';
    button.setAttribute('aria-pressed', String(zoomed));
    button.textContent = zoomed ? '还原大小' : '放大' + button.dataset.mathZoom;
    area.classList.toggle('is-zoomed', zoomed);
    if (!zoomed) area.querySelector('.math-image-strip').scrollLeft = 0;
  });
})();
