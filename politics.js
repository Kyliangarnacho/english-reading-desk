'use strict';
(() => {
  const sets = window.POLITICS_DATA || [];
  const categories = [
    { name: '单项选择题', first: 1, last: 16 },
    { name: '多项选择题', first: 17, last: 33 },
    { name: '分析题', first: 34, last: 38 }
  ];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => (
    {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]
  ));
  // Keep existing Xiao 8 bookmarks valid.
  const paperId = (set, paper) => set.id === 'xiao8' ? String(paper.number) : `${set.id}-${paper.number}`;
  const questionId = number => `politics-question-${number}`;
  const paperName = paper => paper.title || `第 ${paper.number} 卷`;

  function describe() {
    const papers = sets.flatMap(set => set.papers);
    const total = papers.reduce((sum, paper) => sum + paper.questions.length, 0);
    return total ? `肖四、肖八 · ${papers.length} 卷 · ${total} 题` : '政治逐题练习';
  }

  function clipsHtml(clips, label) {
    return clips.map((clip, index) => {
      const url = './' + escape(clip.file);
      return `<a class="signal-image-link politics-image" href="${url}" target="_blank" rel="noopener"
        aria-label="${label}，打开第 ${index + 1} 张大图">
        <img src="${url}" width="${clip.width}" height="${clip.height}" loading="lazy" decoding="async"
          alt="${label}，PDF 第 ${clip.page} 页">
      </a>`;
    }).join('');
  }

  function sourceLine(name, clips) {
    const pages = [...new Set(clips.map(clip => clip.page))].join('、');
    return `<p class="signal-source">${escape(name)} · PDF 第 ${pages} 页</p>`;
  }

  function exercise(question, answerSource) {
    const label = `第 ${question.number} 题`;
    const id = questionId(question.number);
    return `<article class="politics-exercise" id="${id}" aria-labelledby="${id}-heading">
      <h3 id="${id}-heading" tabindex="-1">${label}</h3>
      ${clipsHtml(question.questionClips, label + '原题')}
      <details class="signal-answer politics-answer">
        <summary><span class="signal-answer-open">展开答案及解析</span><span class="signal-answer-close">收起答案及解析</span></summary>
        <div class="signal-answer-body">
          ${question.answer ? `<p class="politics-key">参考答案 <strong>${escape(question.answer)}</strong></p>` : ''}
          ${clipsHtml(question.answerClips, label + '参考答案及解析')}
          ${sourceLine(answerSource, question.answerClips)}
        </div>
      </details>
    </article>`;
  }

  function catalog(main) {
    main.innerHTML = `<section class="politics-desk">
      <a class="back-link" href="#home">‹ 学科总览</a>
      <header class="page-heading">
        <h1>政治试卷</h1>
        <p>${sets.length ? '选卷后按原题号练习，每题下方可随时展开答案及解析。' : '试卷资料暂不可用。'}</p>
      </header>
      ${sets.map(set => `<section class="politics-category">
        <header><h2>${escape(set.title)}</h2></header>
        <nav class="politics-catalog" aria-label="${escape(set.title)}">
          ${set.papers.map(paper => `<a href="#politics/${paperId(set, paper)}">
            <strong>${escape(paperName(paper))}</strong><span>${paper.questions.length} 题</span>
          </a>`).join('')}
        </nav>
      </section>`).join('')}
    </section>`;
  }

  function render(main, id) {
    const set = sets.find(group => group.papers.some(item => paperId(group, item) === id));
    const paper = set?.papers.find(item => paperId(set, item) === id);
    if (!paper) {
      catalog(main);
      return;
    }
    const grouped = categories.map(category => ({
      ...category,
      questions: paper.questions.filter(item => item.number >= category.first && item.number <= category.last)
    }));
    const adjacent = set.papers.filter(item => Math.abs(item.number - paper.number) === 1);
    main.innerHTML = `<section class="politics-desk">
      <a class="back-link" href="#politics">‹ 政治试卷目录</a>
      <header class="page-heading politics-paper-heading">
        <h1>${escape(set.title)} · ${escape(paperName(paper))}</h1>
        <p>${paper.questions.length} 题 · 点图可放大</p>
      </header>
      <form class="politics-jump" aria-label="题号定位">
        <label class="visually-hidden" for="politics-jump">选择题号</label>
        <select id="politics-jump" required>
          <option value="" selected disabled>选择题号</option>
          ${grouped.map(category => `<optgroup label="${category.name}">
            ${category.questions.map(item => `<option value="${item.number}">第 ${item.number} 题</option>`).join('')}
          </optgroup>`).join('')}
        </select>
        <button class="btn-quiet" type="submit">跳转</button>
      </form>
      ${grouped.map(category => `<section class="politics-category" aria-labelledby="politics-category-${category.first}">
        <header><h2 id="politics-category-${category.first}">${category.name}</h2><span>${category.first}–${category.last} 题</span></header>
        ${category.questions.map(question => exercise(question, set.answerSource)).join('')}
      </section>`).join('')}
      <p class="politics-sources">题面来源　${escape(set.questionSource)}</p>
      <nav class="politics-paper-nav" aria-label="换卷">
        <a class="btn-quiet" href="#politics">试卷目录</a>
        ${adjacent.map(item => `<a class="btn-quiet" href="#politics/${paperId(set, item)}">${escape(paperName(item))}</a>`).join('')}
      </nav>
    </section>`;
    main.querySelector('.politics-jump').addEventListener('submit', event => {
      event.preventDefault();
      const id = questionId(event.currentTarget.querySelector('select').value);
      const target = document.getElementById(id);
      target.querySelector('h3').focus({preventScroll: true});
      target.scrollIntoView({block: 'start'});
    });
  }

  window.StudyPolitics = { describe, render };
})();
