const year = new Date().getFullYear();
document.querySelector('#years').textContent = year - 1998;
document.querySelector('#year').textContent = year;

const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
const links = [...nav.querySelectorAll('a')];
const visitorLink = document.querySelector('.work[href="#workbench"]');
if (visitorLink) {
  links.push(visitorLink);
  const order = [...document.querySelectorAll('main > section')];
  links.sort((a,b) => order.indexOf(document.querySelector(a.hash)) - order.indexOf(document.querySelector(b.hash)));
}
const sections = links.map(link => document.querySelector(link.hash));
const header = document.querySelector('header');

function toggleMenu(show) {
  menu.setAttribute('aria-expanded', String(show));
  nav.classList.toggle('open', show);
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
function highlightNavigation() {
  const line = header.offsetHeight + Math.min(140, innerHeight / 4);
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const target = sections.findIndex(section => '#' + section.id === location.hash);
  const targetAtEnd = target >= 0 && sections[target].getBoundingClientRect().top >= header.offsetHeight - 2;
  let current = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= line) current = i;
  });
  if (atEnd) current = targetAtEnd ? target : links.length - 1;
  links.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', highlightNavigation, {passive:true});
window.addEventListener('resize', highlightNavigation);
window.addEventListener('hashchange', highlightNavigation);
highlightNavigation();

const dialog = document.querySelector('dialog');
const detail = document.querySelector('#detail');
const title = document.querySelector('#dialog-title');
const materials = {
  stain: ['去渍图解', 'course-stain.webp'],
  reception: ['前台接待图解', 'course-reception.webp'],
  machine: ['设备图解', 'course-equipment.webp']
};
const contacts = {
  weixin: ['扫码添加微信', 'wechat-qr.jpg', '刘钢', '13381677008', '手机号'],
  douyin: ['扫码关注抖音', 'contact-douyin-qr.jpg', '刘老师讲干洗', 'xiyijiededuo', '抖音号']
};

function showContact(key) {
  const [heading, src, label, value, type] = contacts[key];
  title.textContent = heading;
  detail.innerHTML = `
    <div class="qr ${key}"><img src="${src}" alt="${heading}，${label}"></div>
    <p>${label} · <span>${value}</span></p>
    <button class="button primary">复制${type}</button>`;
  const copy = detail.querySelector('button');
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(value);
      copy.textContent = '已复制';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(detail.querySelector('span'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = '已选中，请手动复制';
    }
  };
}

function openDialog() {
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('form button').focus({preventScroll:true});
}

document.addEventListener('click', event => {
  const video = event.target.closest('[data-video]');
  if (video) {
    detail.replaceChildren();
    dialog.classList.add('gallery');
    title.textContent = video.querySelector('strong').textContent;
    const player = document.createElement('video');
    player.src = video.dataset.video;
    player.controls = true;
    player.autoplay = true;
    player.playsInline = true;
    detail.append(player);
    openDialog();
    return;
  }
  const button = event.target.closest('[data-open]');
  if (!button) return;
  const key = button.dataset.open;
  detail.replaceChildren();
  dialog.classList.toggle('gallery', key in materials);
  if (key in contacts) {
    showContact(key);
    if (button.classList.contains('video')) {
      const topic = button.querySelector('strong').textContent;
      const prompt = document.createElement('p');
      prompt.className = 'topic-hint';
      prompt.textContent = '在抖音主页查找「' + topic + '」相关视频。';
      detail.prepend(prompt);
    }
  }
  else if (key in materials) {
    const [heading, src] = materials[key];
    title.textContent = heading;
    const img = new Image();
    img.src = src;
    img.alt = heading;
    detail.append(img);
  } else {
    title.textContent = button.querySelector('strong').textContent;
    detail.append(document.getElementById(key).content.cloneNode(true));
  }
  openDialog();
});
dialog.addEventListener('close', () => detail.querySelector('video')?.pause());

// 在线留言：复制后加微信发送，或用邮件发送
const messageForm = document.querySelector('#message');
const messageNote = messageForm.querySelector('.form-note');
const DRAFT_KEY = 'liugang.message-draft.v1';
function validMessage() {
  for (const el of messageForm.querySelectorAll('[required]')) {
    el.setCustomValidity(el.value && !el.value.trim() ? '请填写有效内容' : '');
  }
  return messageForm.reportValidity();
}
function messageText() {
  const data = new FormData(messageForm);
  return `【${data.get('topic')}】\n称呼：${data.get('name').trim()}\n联系方式：${data.get('contact').trim()}\n留言：${data.get('text').trim()}`;
}
try {
  const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}');
  for (const [name, value] of Object.entries(draft)) {
    if (messageForm.elements[name]) messageForm.elements[name].value = value;
  }
} catch {}
messageForm.addEventListener('reset', () => {
  try { sessionStorage.removeItem(DRAFT_KEY); } catch {}
  messageForm.querySelectorAll('[required]').forEach(el => el.setCustomValidity(''));
  messageNote.textContent = '已清空草稿。';
});
messageForm.addEventListener('input', event => {
  event.target.setCustomValidity('');
  messageNote.textContent = '';
  try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(Object.fromEntries(new FormData(messageForm)))); } catch {}
});
messageForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!validMessage()) return;
  const text = messageText();
  let copied = true;
  try { await navigator.clipboard.writeText(text); } catch { copied = false; }
  detail.replaceChildren();
  dialog.classList.remove('gallery');
  showContact('weixin');
  const tip = document.createElement('p');
  tip.className = 'copy-tip';
  tip.textContent = copied ? '留言已复制。扫码添加微信后，粘贴发送给我即可。' : '自动复制失败，请手动复制下面的留言：';
  detail.prepend(tip);
  // Keep the user's message on the clipboard while they add the contact.
  if (copied) detail.querySelector('button').remove();
  if (!copied) {
    const pre = document.createElement('pre');
    pre.className = 'copy-text';
    pre.textContent = text;
    tip.after(pre);
  }
  messageNote.textContent = copied ? '留言已复制，加微信后粘贴发送。' : '请手动复制留言并在微信中发送。';
  openDialog();
});
messageForm.querySelector('[data-mail]').addEventListener('click', () => {
  if (!validMessage()) return;
  const topic = new FormData(messageForm).get('topic');
  location.href = `mailto:liugang1969331@aliyun.com?subject=${encodeURIComponent('网站留言：' + topic)}&body=${encodeURIComponent(messageText())}`;
  messageNote.textContent = '已尝试打开邮件客户端。如果没有反应，请改用微信发送。';
});

dialog.addEventListener('click', event => {
  if (event.target.closest('a')) dialog.close();
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
