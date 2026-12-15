// 只保存此浏览器内的访客工具数据，不读取个人工作台。
(() => {
  const tools = document.getElementById('workbench');
  const buttons = tools.querySelectorAll('.tool-nav button');
  buttons.forEach(button => button.addEventListener('click', () => {
    buttons.forEach(item => {
      const selected = item === button;
      item.setAttribute('aria-pressed', String(selected));
      document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
    });
    tools.querySelector('.store-info').hidden = button.getAttribute('aria-controls') === 'manual';
  }));

  const info = tools.querySelector('.store-info');
  const storageWarning = '浏览器无法保存数据。本次填写仅在当前页面有效，请及时导出保养记录。';
  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(value) ? value : [];
    } catch {
      info.textContent = storageWarning;
      return [];
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      info.textContent = storageWarning;
    }
  }

  const checksKey = 'lg.visitor.opening.v1';
  const checked = new Set(read(checksKey));
  const inputs = [...tools.querySelectorAll('.checklist input')];
  const meter = document.getElementById('ready-progress');
  meter.max = inputs.length;
  function updateChecks() {
    const complete = inputs.filter(input => input.checked).map(input => input.value);
    meter.value = complete.length;
    document.getElementById('ready-count').textContent = '已完成 ' + complete.length + ' / ' + inputs.length;
    return complete;
  }
  inputs.forEach(input => {
    input.checked = checked.has(input.value);
    input.addEventListener('change', () => save(checksKey, updateChecks()));
  });
  updateChecks();

  const logKey = 'lg.visitor.upkeep.v1';
  const records = read(logKey).filter(row => row && ['date','machine','note'].every(key => typeof row[key] === 'string'));
  const form = document.getElementById('maintenance');
  const fields = form.elements;
  const now = new Date();
  fields.date.value = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0,10);
  const download = document.getElementById('download-log');
  const entries = document.getElementById('log-entries');
  function renderLog() {
    download.disabled = !records.length;
    entries.replaceChildren();
    for (const {date, machine, note} of records) {
      const article = document.createElement('article');
      for (const [tag, value] of [['time',date], ['strong',machine], ['p',note]]) {
        const el = document.createElement(tag);
        el.textContent = value;
        article.append(el);
      }
      entries.append(article);
    }
  }
  renderLog();
  form.addEventListener('submit', event => {
    event.preventDefault();
    fields.machine.value = fields.machine.value.trim();
    fields.note.value = fields.note.value.trim();
    if (!form.reportValidity()) return;
    records.unshift(Object.fromEntries(new FormData(form)));
    save(logKey, records);
    renderLog();
    fields.note.value = '';
  });
  function csvField(value) {
    const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"','""') + '"';
  }
  download.addEventListener('click', () => {
    const rows = [['保养日期','设备名称或编号','保养项目及结果'], ...records.map(row => [row.date,row.machine,row.note])];
    const csv = '\ufeff' + rows.map(row => row.map(csvField).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
    link.download = '洗衣设备保养记录.csv';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  });
})();

// Open the full-size teaching plate only on request.
(() => {
  const captions = [
    ["纺织纤维分类","常见纤维特性","纤维鉴别方法"],
    ["熨烫基础","衬衫与西服质检","熨烫岗位流程"],
    ["洗护标识速查","水洗适用范围","干洗适用范围"],
    ["洗鞋设备与工具","鞋靴洗护流程","去渍与漂白"],
    ["前台接待与质检","收衣检查要点","取衣交付流程"],
    ["洗涤设备概览","工位与设备配置","洗涤岗位流程"],
    ["皮革种类","皮衣收件记录","皮衣存放与保养"],
    ["洗护常见问答","污渍与客诉问答","新员工跟岗练习"],
    ["干洗机系统图","报警案例复盘","设备维护记录"]
  ];
  const manual = document.getElementById('manual');
  const viewer = document.getElementById('lesson-viewer');
  const frame = viewer.querySelector('.plate-frame');
  const image = frame.querySelector('img');
  const zoom = viewer.querySelector('[data-zoom]');
  let slides, current;

  function fit() {
    frame.classList.remove('magnified');
    zoom.textContent = '放大';
    zoom.setAttribute('aria-pressed', 'false');
    frame.scrollTo(0, 0);
  }
  function show(index) {
    current = (index + slides.length) % slides.length;
    const slide = slides[current];
    fit();
    viewer.querySelector('h2').textContent = slide.textContent;
    viewer.querySelector('output').textContent = (current + 1) + ' / ' + slides.length;
    image.alt = slide.textContent + '教学图';
    image.src = slide.href;
  }
  manual.querySelectorAll('details').forEach((lesson, chapter) => {
    const group = document.createElement('div');
    group.className = 'lesson-images';
    captions[chapter].forEach((caption, i) => {
      const path = 'manual-' + (chapter + 1) + '-' + (i + 1);
      const link = document.createElement('a');
      link.href = path + '.webp';
      link.setAttribute('aria-haspopup','dialog');
      link.setAttribute('aria-label','放大查看' + caption);
      const thumb = new Image();
      thumb.alt = '';
      thumb.loading = 'lazy';
      thumb.decoding = 'async';
      thumb.src = path + '-sm.webp';
      const name = document.createElement('span');
      name.textContent = caption;
      link.append(thumb, name);
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        slides = group.children;
        show(i);
        viewer.showModal();
      });
      group.append(link);
    });
    lesson.append(group);
  });

  viewer.querySelector('[data-prev]').onclick = () => show(current - 1);
  viewer.querySelector('[data-next]').onclick = () => show(current + 1);
  viewer.addEventListener('keydown', event => {
    if (frame.classList.contains('magnified')) return;
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const box = viewer.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) viewer.close();
  });
  function toggleZoom(event) {
    if (frame.classList.contains('magnified')) return fit();
    const bounds = image.getBoundingClientRect();
    const x = event.target === image ? (event.clientX - bounds.left) / bounds.width : 0.5;
    const y = event.target === image ? (event.clientY - bounds.top) / bounds.height : 0.5;
    frame.classList.add('magnified');
    zoom.textContent = '适应窗口';
    zoom.setAttribute('aria-pressed','true');
    frame.scrollTo(image.offsetWidth * x - frame.clientWidth / 2, image.offsetHeight * y - frame.clientHeight / 2);
  }
  zoom.onclick = toggleZoom;
  image.onclick = toggleZoom;

  const manualButton = document.querySelector('[aria-controls="manual"]');
  function openManual() {
    if (location.hash !== '#manual') return;
    manualButton.click();
    document.getElementById('workbench').scrollIntoView({behavior:'instant'});
  }
  window.addEventListener('hashchange', openManual);
  window.addEventListener('load', openManual);
  document.querySelector('a[href="#manual"]').addEventListener('click', openManual);
})();
