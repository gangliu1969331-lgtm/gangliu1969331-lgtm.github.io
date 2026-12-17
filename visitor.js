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
  const guides = {
    daily: [
      '门店日常自检总览', '店长每日岗前自检', '店内每日设备维护检测', '洗护质量检测',
      '店面形象规范', '前台服务规范', '每周卫生大扫除', '三种规模的洗衣店配置对比'
    ],
    roles: [
      '生产店店长每日管理检查表', '每日管理检查表说明', '前台岗位自检表',
      '熨烫岗位自检表', '干洗岗位自检表', '水洗岗位自检表', '前台操作规范口诀'
    ],
    dry: ['多溶剂干洗机维护保养', '干洗标准作业流程'],
    washer: [
      '保养前的安全准备', '每日清洁门封', '每周清洗皂液盒', '每月检查进水阀（竖版）',
      '每月检查进水阀（横版）', '蒸汽气动阀检查', '商用水洗机保养打卡表',
      '每月清洗滚筒', '滚筒清洗四步法（卡通版）', '水洗化料配套与成本示例'
    ]
  };
  const manual = document.getElementById('manual');
  const viewer = document.getElementById('lesson-viewer');
  const frame = viewer.querySelector('.plate-frame');
  const image = frame.querySelector('img');
  const zoom = viewer.querySelector('[data-zoom]');
  const saveImage = viewer.querySelector('[data-save]');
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
    saveImage.href = slide.href;
    saveImage.download = slide.textContent + '.' + slide.dataset.format;
    // Browsers can ignore download for file: URLs. Keep the viewer open in that case.
    if (slide.protocol === 'file:') {
      saveImage.target = '_blank';
      saveImage.title = '若浏览器直接打开原图，可右键或长按图片保存';
    }
  }
  function addGallery(lesson, labels, prefix, extension) {
    const group = document.createElement('div');
    group.className = 'lesson-images';
    labels.forEach((caption, i) => {
      const path = prefix + (i + 1);
      const link = document.createElement('a');
      link.dataset.format = extension(i);
      link.href = path + '.' + link.dataset.format;
      link.setAttribute('aria-haspopup','dialog');
      link.setAttribute('aria-label','放大查看' + caption);
      const thumb = new Image();
      thumb.alt = '';
      thumb.loading = 'lazy';
      thumb.decoding = 'async';
      thumb.src = path + (lesson.classList.contains('guide') ? '-sm.jpg' : '-sm.webp');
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
    const summary = lesson.querySelector('summary');
    if (lesson.classList.contains('guide')) {
      const cover = group.querySelector('img').cloneNode();
      const count = document.createElement('small');
      count.textContent = labels.length + ' 张';
      summary.prepend(cover);
      summary.append(count);
      summary.after(group);
    } else {
      lesson.append(group);
    }
  }
  manual.querySelectorAll('details').forEach((lesson, chapter) => {
    addGallery(lesson, captions[chapter], 'manual-' + (chapter + 1) + '-', () => 'webp');
  });
  for (const [id, labels] of Object.entries(guides)) {
    // Both equipment sets end with a landscape JPEG. The other equipment plates are PNGs.
    const equipment = id === 'dry' || id === 'washer';
    addGallery(document.getElementById(id), labels, 'guides-' + id + '-',
      index => equipment && index < labels.length - 1 ? 'png' : 'jpeg');
  }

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
    zoom.textContent = '还原';
    zoom.setAttribute('aria-pressed','true');
    frame.scrollTo(image.offsetWidth * x - frame.clientWidth / 2, image.offsetHeight * y - frame.clientHeight / 2);
  }
  zoom.onclick = toggleZoom;
  image.onclick = toggleZoom;

  // Deep links can point inside an initially hidden tool panel.
  function openResource() {
    const id = location.hash.slice(1);
    if (id !== 'manual' && !Object.hasOwn(guides, id)) return;
    const target = document.getElementById(id);
    const panel = target.closest('section');
    document.querySelector('[aria-controls="' + panel.id + '"]').click();
    if (target !== manual) {
      panel.querySelectorAll('.guide').forEach(group => group.open = group === target);
    }
    document.getElementById('workbench').scrollIntoView({behavior:'instant'});
  }
  window.addEventListener('hashchange', openResource);
  window.addEventListener('load', openResource);
  document.querySelectorAll('.manual-link[href="#manual"], .guide-links a').forEach(link => {
    link.addEventListener('click', event => {
      if (link.hash !== location.hash) return;
      event.preventDefault();
      openResource();
    });
  });
})();
