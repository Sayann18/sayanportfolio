'use strict';
const $ = (selector, scope = document) => scope.querySelector(selector);
const root = document.documentElement;
const themeButton = $('.theme');
const nav = $('#main-nav');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let switching = false;
let preference;
try { preference = localStorage.getItem('sayan-theme'); } catch {}

function renderTheme(next) {
  root.dataset.theme = next;
  const dark = next === 'dark';
  const label = 'Switch to ' + (dark ? 'light' : 'dark') + ' mode';
  themeButton.setAttribute('aria-label',label);
  themeButton.title = label;
  $('[name="theme-color"]').content = dark ? '#081024' : '#f8faff';
}
renderTheme(root.dataset.theme);
systemTheme.addEventListener('change',event=>{
  if (!preference) renderTheme(event.matches ? 'dark' : 'light');
});

const patterns = {light:'assets/day-pattern.webp', dark:'assets/night-pattern.webp'};
const backgrounds = {};
function preparePattern(theme) {
  if (!backgrounds[theme]) {
    const image = new Image();
    image.src = patterns[theme];
    backgrounds[theme] = image;
  }
  return backgrounds[theme];
}
function opposite() { return root.dataset.theme === 'dark' ? 'light' : 'dark'; }
if (!navigator.connection?.saveData) {
  window.addEventListener('load',()=>preparePattern(opposite()),{once:true});
}
themeButton.addEventListener('pointerenter',()=>preparePattern(opposite()));
themeButton.addEventListener('focus',()=>preparePattern(opposite()));
async function circularFallback(next,x,y,radius,duration) {
  if (!CSS.supports('clip-path','circle(2px at 2px 2px)') || !Element.prototype.animate) {
    renderTheme(next);
    return;
  }
  const wash = document.createElement('div');
  wash.className = 'theme-wash';
  wash.setAttribute('aria-hidden','true');
  wash.style.setProperty('--wash-color',next === 'dark' ? '#0d1933' : '#eaf1ff');
  document.body.appendChild(wash);
  try {
    await wash.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+radius+'px at '+x+'px '+y+'px)']},
        {duration:duration*.75,easing:'cubic-bezier(.22,.73,.27,1)',fill:'forwards'}).finished;
    renderTheme(next);
    await wash.animate({opacity:[1,0]}, {duration:180,fill:'forwards'}).finished;
  } finally {wash.remove();}
}
async function changeTheme() {
  if (switching) return;
  const next = opposite();
  preference=next;
  try {localStorage.setItem('sayan-theme',next);} catch {}
  if (motion.matches) {renderTheme(next); return;}
  switching = true;
  root.classList.add('changing-theme');
  try {
    const pic = preparePattern(next);
    if(pic.decode){
      await Promise.race([
        pic.decode().catch(()=>{}),
        new Promise(done=>setTimeout(done,140))
      ]);
    }
    const rect = themeButton.getBoundingClientRect();
    const x = rect.left + rect.width/2;
    const y = rect.top + rect.height/2;
    const reach = Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)))+2;
    const duration = innerWidth<=760 ? 950 : 1200;
    if (!document.startViewTransition) {
      await circularFallback(next,x,y,reach,duration);
    } else {
      root.style.setProperty('--cx',x+'px');
      root.style.setProperty('--cy',y+'px');
      root.style.setProperty('--reach',reach+'px');
      root.style.setProperty('--reveal-time',duration+'ms');
      const transition = document.startViewTransition(()=>renderTheme(next));
      transition.ready.catch(()=>{});
      await transition.finished;
    }
  } catch {renderTheme(next);}
  finally {
    if (root.dataset.theme !== next) renderTheme(next);
    root.classList.remove('changing-theme');
    switching = false;
  }
}
themeButton.addEventListener('click',changeTheme);

const homeButton = $('.back-home');
const homeTitle = $('#hero-title');
const links = [...nav.querySelectorAll('a')];
const indicator = $('.nav-highlight', nav);
const sections = [...document.querySelectorAll('main > section')];
let points = [], active, returnVisible, frame = 0;
let animation, lastTransform, resizeTimer, measuredWidth;
const indicatorWidth = 80;

function position(x, width) {
  return 'translate3d(' + x + 'px,0,0) scaleX(' + (width / indicatorWidth) + ')';
}

function measurePage() {
  frame = 0;
  const height = root.clientHeight;
  measuredWidth = root.clientWidth;
  const range = Math.max(1,root.scrollHeight - height);
  const inset = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
  const marker = Math.max(inset + 8, Math.min(height * .32, 240));
  const band = Math.min(height * .14, marker - inset, 110);
  const y = window.scrollY;
  const origin = nav.getBoundingClientRect().left + nav.clientLeft;
  points = [];
  for (const link of links) {
    const box = link.getBoundingClientRect();
    if (!box.width) continue;
    const section = document.getElementById(link.hash.slice(1));
    const top = section.getBoundingClientRect().top + y;
    const previous = points[points.length - 1];
    const end = previous ? Math.min(range, top - marker + band) : 0;
    const start = previous ? Math.max(previous.end, end - 2 * band) : 0;
    const x = box.left - origin;
    points.push({link, x, width:box.width, start, end, mid:(start + end)/2,
      transform:position(x,box.width)});
  }
  animation?.cancel();
  animation = null;
  lastTransform = null;
  updateLocation();
  if (!motion.matches && 'ScrollTimeline' in window && indicator.animate) {
    try {
      const timeline = new ScrollTimeline({source:document.scrollingElement, axis:'y'});
      const frames = [];
      points.forEach((p,i)=>{
        if (i) frames.push({offset:p.start/range, transform:points[i-1].transform});
        frames.push({offset:p.end/range, transform:p.transform});
      });
      frames.push({offset:1,transform:points[points.length-1].transform});
      const effect = indicator.animate(frames, {timeline,fill:'both',duration:'auto'});
      if (effect.timeline === timeline) animation = effect;
      else effect.cancel();
    } catch { }
  }
  nav.classList.add('has-selection');
}

function updateLocation() {
  const y = Math.max(0,window.scrollY);
  let current = points[0];
  let transform = current.transform;
  for (let i = 1; i < points.length; i++) {
    const next = points[i];
    if (y <= next.start) break;
    const prev = points[i-1];
    current = y >= next.mid ? next : prev;
    if (!animation && !motion.matches && y < next.end) {
      const t = (y - next.start) / (next.end - next.start);
      transform = position(prev.x + (next.x-prev.x)*t, prev.width + (next.width-prev.width)*t);
      break;
    }
    transform = current.transform;
  }
  if (!animation && transform !== lastTransform) {
    indicator.style.transform = transform;
    lastTransform = transform;
  }
  if (active !== current.link) {
    active?.removeAttribute('aria-current');
    active = current.link;
    active.setAttribute('aria-current','location');
  }
  const show = y > 400;
  if (returnVisible !== show) {
    returnVisible = show;
    homeButton.toggleAttribute('inert', !show);
    homeButton.classList.toggle('is-visible', show);
  }
}
function onLayout() {
  if (!frame) frame = requestAnimationFrame(measurePage);
}
function onResize() {
  clearTimeout(resizeTimer);
  if (root.clientWidth !== measuredWidth) onLayout();
  else resizeTimer = setTimeout(onLayout, 140);
}
measurePage();
window.addEventListener('scroll',updateLocation,{passive:true});
window.addEventListener('resize',onResize,{passive:true});
window.addEventListener('pageshow',onLayout);
motion.addEventListener('change',onLayout);
if (window.ResizeObserver) {
  const layout = new ResizeObserver(onLayout);
  for (const el of [document.body,nav,...sections]) layout.observe(el);
}
document.fonts?.ready.then(onLayout);

homeButton.addEventListener('click', () => {
  if (location.hash && location.hash !== '#home') {
    try { history.replaceState(history.state, '', '#home'); } catch {}
  }
  homeTitle.focus({preventScroll:true});
  window.scrollTo({top:0, left:0, behavior:motion.matches ? 'instant' : 'smooth'});
});

const showcase = $('#project-showcase');
const tabs = [...showcase.querySelectorAll('[role=tab]')];
const slides = tabs.map(tab=> document.getElementById(tab.getAttribute('aria-controls')));
let selected = 0;
function chooseProject(idx,focus){
  const next = (idx + tabs.length) % tabs.length;
  if (next === selected) return;
  selected = next;
  tabs.forEach((tab,i)=>{
    tab.setAttribute('aria-selected',String(i===selected));
    tab.tabIndex = i===selected ? 0 : -1;
    slides[i].hidden = i!==selected;
    slides[i].classList.toggle('appearing',i===selected);
  });
  if (focus) tabs[selected].focus({preventScroll:true});
  onLayout();
}
tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>chooseProject(i,false));
  tab.addEventListener('keydown',e=>{
    const actions={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1};
    if (Object.hasOwn(actions,e.key)){
      e.preventDefault();
      chooseProject(actions[e.key],true);
    }
  });
});
let swipe;
showcase.addEventListener('pointerdown',e=>{
  swipe = e.isPrimary && e.pointerType === 'touch' && !e.target.closest('button,a')
    ? {x:e.clientX,y:e.clientY,id:e.pointerId}:null;
});
showcase.addEventListener('pointercancel',()=>{swipe=null;});
showcase.addEventListener('pointerup',e=>{
  if(!swipe || e.pointerId !== swipe.id) return;
  const dx = e.clientX - swipe.x;
  const dy = e.clientY - swipe.y;
  if(Math.abs(dx)>45 && Math.abs(dx)>1.7*Math.abs(dy)) chooseProject(selected+(dx<0?1:-1),false);
  swipe=null;
});

const address = $('.email').textContent.trim();
const copyButton = $('#copy');
const copyStatus = $('.copy-status');
let copyTimer;
copyButton.addEventListener('click', async () => {
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(address);
    copyButton.classList.add('copied');
    copyStatus.textContent = 'Email copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('.email'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyStatus.textContent = 'Email selected. Copy it now.';
  }
  copyTimer = setTimeout(() => {
    copyStatus.textContent = '';
    copyButton.classList.remove('copied');
  }, 2600);
});

const emailSettings = {
  service_id: import.meta.env.VITE_EMAILJS_SERVICE_ID,
  template_id: import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
  user_id: import.meta.env.VITE_EMAILJS_PUBLIC_KEY
};
const form = $('#message-form');
const submit = $('button[type=submit]', form);
const message = form.elements.message;
const statusText = $('#send-status');
const backup = $('#email-backup');
function displayCount() {
  $('#count').textContent = message.value.length + ' / ' + message.maxLength;
}
displayCount();
form.addEventListener('input', () => {
  message.setCustomValidity('');
  displayCount();
  backup.hidden = true;
  backup.removeAttribute('href');
  statusText.textContent = '';
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  const fields = new FormData(form);
  const from_name = fields.get('name').trim();
  const from_email = fields.get('email').trim();
  const body = fields.get('message').trim();
  if (!body) {
    message.setCustomValidity('Write a message before sending.');
    message.reportValidity();
    return;
  }
  submit.disabled = true;
  const inputs = [...form.querySelectorAll('input,textarea')];
  inputs.forEach(el => { el.readOnly = true; });
  $('span', submit).textContent = 'Sending…';
  backup.hidden = true;
  statusText.textContent = '';
  statusText.className = '';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const data = {
      ...emailSettings,
      template_params: {from_name, from_email, message:body, to_name:'Sayan Chakraborty'}
    };
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data), signal:controller.signal
    });
    if (!res.ok || (await res.text()).trim() !== 'OK') throw new Error('Unconfirmed delivery');
    statusText.className = 'success';
    statusText.textContent = 'Thanks for getting in touch. Your message was sent.';
    form.reset();
    displayCount();
  } catch {
    statusText.textContent = 'I couldn’t confirm delivery. Your message is still here. You can also send it by email.';
    const subject = encodeURIComponent('Portfolio enquiry from ' + from_name);
    const text = encodeURIComponent(body + '\n\n' + from_name + '\n' + from_email);
    backup.href = 'mailto:' + address + '?subject=' + subject + '&body=' + text;
    backup.hidden = false;
  } finally {
    clearTimeout(timeout);
    inputs.forEach(el => { el.readOnly = false; });
    submit.disabled = false;
    $('span', submit).textContent = 'Send Message';
  }
});
