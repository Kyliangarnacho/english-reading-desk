'use strict';
(() => {
  const bank = window.STUDY_SIGNALS_DATA;
  const topics = bank?.topics || [];
  const papers = bank?.papers || [];
  const topicMap = new Map(topics.map(topic => [topic.id, topic]));
  const items = [...papers].reverse().flatMap(paper => paper.items.map(item => ({...item, paper})));
  const itemMap = new Map(items.map(item => [item.id, item]));
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => (
    {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]
  ));
  const questionLabel = number => {
    if (/^\d+$/.test(number)) return `第 ${number} 题`;
    if (/^[一二三四五六七八九十]+$/.test(number)) return `第${number}题`;
    return number;
  };
  const itemLabel = item => `${item.paper.year} 年 · ${questionLabel(item.number)}`;
  const pageSize = 20;
  const groupCounts = new Map();
  const topicCounts = new Map();
  for (const item of items) {
    topicCounts.set(item.topic, (topicCounts.get(item.topic) || 0) + 1);
    if (item.group) {
      const key = `${item.topic}/${item.group}`;
      groupCounts.set(key, (groupCounts.get(key) || 0) + 1);
    }
  }
  const repeatedGroup = item => groupCounts.get(`${item.topic}/${item.group}`) > 1 ? item.group : '';
  const describe = () => papers.length
    ? `华南理工大学 · ${papers[0].year}–${papers.at(-1).year} 年 · ${items.length} 道真题`
    : '华南理工大学历年真题';
  const sourcePages = clips => [...new Set(clips.map(clip => clip.page))].join('、');

  function figures(clips, label) {
    return clips.map((clip, index) => `
      <a class="signal-image-link" href="./signal-assets/${escape(clip.file)}" target="_blank" rel="noopener" aria-label="${escape(label)}，第 ${index + 1} 张，打开大图">
        <img src="./signal-assets/${escape(clip.file)}" width="${clip.width}" height="${clip.height}" loading="lazy" decoding="async" alt="${escape(label)}，PDF 第 ${clip.page} 页">
      </a>`).join('');
  }

  function exercise(item, open = false) {
    const label = itemLabel(item);
    const group = repeatedGroup(item);
    return `<details class="signal-exercise"${open ? ' open' : ''} id="signal-${escape(item.id)}">
      <summary class="signal-exercise-summary">
        <span class="signal-exercise-text"><span class="signal-exercise-ref">${escape(label)}</span>${open ? '' : `<strong>${escape(item.title)}</strong>`}</span>
        <span class="signal-exercise-action" aria-hidden="true"></span>
      </summary>
      <div class="signal-exercise-body">
        <p class="signal-clip-label">原题 <span>点击图片查看大图</span></p>
        ${figures(item.question, label + '原题')}
        ${item.questionNote ? `<p class="signal-answer-note">${escape(item.questionNote)}</p>` : ''}
        <p class="signal-source">题面来源　${escape(item.paper.questionSource)} · PDF 第 ${sourcePages(item.question)} 页${!open ? ` <a href="#signal/${encodeURIComponent(item.id)}">单题页</a>` : ''}</p>
        ${item.answer.length ? `<details class="signal-answer">
          <summary><span class="signal-answer-open">展开参考答案</span><span class="signal-answer-close">收起参考答案</span></summary>
          <div class="signal-answer-body">
            ${figures(item.answer, label + '参考答案')}
            ${item.note ? `<p class="signal-answer-note">${escape(item.note)}</p>` : ''}
            <p class="signal-source">答案来源　${escape(item.answerSource || item.paper.answerSource)} · PDF 第 ${sourcePages(item.answer)} 页</p>
          </div>
        </details>` : `<p class="signal-unavailable">${escape(item.note || '现有资料中未找到本题的对应答案。')}</p>`}
        ${open && group ? `<a class="signal-related-link" href="#signals/${escape(item.topic)}?group=${encodeURIComponent(group)}">查看同型题 · ${escape(group)}</a>` : ''}
      </div>
    </details>`;
  }

  function sections(list) {
    const categories = new Map();
    for (const item of list) {
      const group = repeatedGroup(item);
      const key = `${item.topic}/${group}`;
      if (!categories.has(key)) categories.set(key, {topic: item.topic, group, items: []});
      categories.get(key).items.push(item);
    }
    return [...categories.values()].sort((left, right) => {
      const byTopic = topicMap.get(left.topic).order - topicMap.get(right.topic).order;
      return byTopic || Number(Boolean(right.group)) - Number(Boolean(left.group)) || right.items.length - left.items.length;
    });
  }

  function topicLinks(active) {
    return `<nav class="signal-topic-grid" aria-label="题型">
      ${topics.filter(topic => topicCounts.has(topic.id)).map(topic => `<a class="signal-topic${active === topic.id ? ' active' : ''}" href="#signals/${escape(topic.id)}"${active === topic.id ? ' aria-current="page"' : ''}>
        <span>${escape(topic.title)}</span><small>${topicCounts.get(topic.id)} 题</small>
      </a>`).join('')}
    </nav>`;
  }

  function renderBank(main, id, group) {
    const active = topicMap.get(id);
    main.innerHTML = `<div class="signal-desk">
      <div class="page-heading study-heading">
        <h1>信号与系统</h1>
        <p>${escape(describe())}${papers.length ? ` · ${papers.length} 份试卷` : ''}</p>
      </div>
      <div class="signal-topics-heading"><h2>按题型练习</h2>${active ? '<a href="#signals">查看全部题型</a>' : ''}</div>
      ${topicLinks(id)}
      <div class="signal-tools">
        <label>年份<select id="signal-year"><option value="">所有年份</option>${[...papers].reverse().map(paper => `<option value="${paper.year}">${paper.year} 年</option>`).join('')}</select></label>
        <label>搜题<input type="search" id="signal-search" placeholder="题意、关键词或题号" autocomplete="off"></label>
      </div>
      <div class="signal-result-count" role="status"></div>
      <div class="signal-results"></div>
      <button class="signal-more" type="button" hidden>显示更多题目</button>
      ${bank?.notes?.length ? `<details class="signal-source-note"><summary>资料范围与说明</summary><ul>${bank.notes.map(note => `<li>${escape(note)}</li>`).join('')}</ul></details>` : ''}
    </div>`;
    const year = main.querySelector('#signal-year');
    const search = main.querySelector('#signal-search');
    search.value = group || '';
    const results = main.querySelector('.signal-results');
    const count = main.querySelector('.signal-result-count');
    const more = main.querySelector('.signal-more');
    let queue = [];
    let total = 0;
    let shown = 0;

    function appendPage() {
      let remaining = pageSize;
      for (const section of queue) {
        if (!remaining) break;
        if (section.shown === section.items.length) continue;
        if (!section.shown) {
          const node = document.createElement('section');
          node.className = 'signal-result-section';
          const title = section.group || (active ? '本类其他题目' : topicMap.get(section.topic).title);
          const prefix = section.group && !active ? `${topicMap.get(section.topic).title} · ` : '';
          node.innerHTML = `<h2>${escape(prefix + title)} <small>${section.items.length} 题</small></h2>`;
          results.append(node);
          section.node = node;
        }
        const batch = section.items.slice(section.shown, section.shown + remaining);
        section.node.insertAdjacentHTML('beforeend', batch.map(item => exercise(item)).join(''));
        section.shown += batch.length;
        shown += batch.length;
        remaining -= batch.length;
      }
      count.textContent = shown === total ? `共 ${total} 题` : `已显示 ${shown} / ${total} 题`;
      more.hidden = shown >= total;
    }

    function filter() {
      const words = search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
      const matching = items.filter(item => {
        if (active && item.topic !== active.id) return false;
        if (year.value && item.paper.year !== Number(year.value)) return false;
        if (!words.length) return true;
        const text = [item.title, itemLabel(item), item.number, item.group, topicMap.get(item.topic).title].join(' ').toLocaleLowerCase();
        return words.every(word => text.includes(word));
      });
      queue = sections(matching).map(section => ({...section, shown: 0}));
      total = matching.length;
      shown = 0;
      results.innerHTML = total ? '' : '<p class="signal-empty">没有符合筛选条件的题目。</p>';
      appendPage();
    }
    year.addEventListener('change', filter);
    search.addEventListener('input', filter);
    more.addEventListener('click', appendPage);
    filter();
  }

  function render(main, page, id) {
    if (page !== 'signal') {
      const [topic, parameters] = (id || '').split('?');
      renderBank(main, topic, new URLSearchParams(parameters).get('group'));
      return;
    }
    let item;
    try { item = itemMap.get(decodeURIComponent(id)); } catch (error) {
      if (!(error instanceof URIError)) throw error;
    }
    main.innerHTML = item
      ? `<div class="signal-desk signal-single"><a class="back-link" href="#signals/${escape(item.topic)}">返回${escape(topicMap.get(item.topic).title)}</a><div class="page-heading study-heading"><h1>${escape(item.title)}</h1><p>华南理工大学信号与系统</p></div>${exercise(item, true)}</div>`
      : '<div class="empty-state"><h1>未找到这道题</h1><a href="#signals">返回信号与系统题库</a></div>';
  }

  window.StudySignals = {describe, render};
})();
