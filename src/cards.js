// Each renderer uses the same credit groups and destination.
window.cardData = JSON.parse(document.getElementById('card-data').textContent);
const art = JSON.parse(document.getElementById('card-art').textContent);
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function webUrl(value) {
  try { const url = new URL(value); return /^(https?:)$/.test(url.protocol) ? escapeText(url.href) : '#'; } catch { return '#'; }
}
function imageTag(src, cls, alt = '') {
  return '<img class="' + cls + '" src="' + escapeText(src) + '" alt="' + escapeText(alt) + '" draggable="false">';
}
function honorNames(group) {
  return group.names.map(n => '<span class="token" data-patron>' + escapeText(n) + '</span>').join('<span aria-hidden="true" class="name-sep"> · </span>');
}
function groupLabel(group) { return '<div class="credit-label">' + escapeText(group.label) + '</div>'; }
function paidLine(group, cls) {
  const list = group.names.map((n,i) => '<span class="token"><span data-patron>' + escapeText(n) + '</span>' + (i < group.names.length-1 ? ',' : '') + '</span>').join(' ');
  return '<div class="paidline '+cls+'">'+groupLabel(group)+'<div class="name-line">'+list+'</div></div>';
}
function roster(group) {
  const items = group.names.map(n=>'<li data-patron>'+escapeText(n)+'</li>').join('');
  return '<div class="roster"><div class="community-title">'+escapeText(group.label)+'<span class="line"></span></div><ul class="members" style="--rows:'+Math.ceil(group.names.length/3)+'">'+items+'</ul></div>';
}
function invite(key) {
  const d=window.cardData;
  return '<a class="cta" href="'+webUrl(d.url)+'" target="_blank" rel="noreferrer">'+escapeText(d.designs[key].cta)+'</a>';
}
function urlLabel(){return '<span class="address-text">'+escapeText(window.cardData.displayUrl)+'</span>';}
function credits(groups, omitLead=false) {
  const paid=groups.filter(g=>g.kind!=='community' && !(omitLead && g.lead));
  const others=groups.filter(g=>g.kind==='community');
  return '<div class="tier-list" style="--subrows:'+Math.max(1,paid.length-1)+'">'+paid.map(g=>'<div class="tier-row '+(g.lead?'first-tier':'')+'">'+groupLabel(g)+'<div class="name-line">'+honorNames(g)+'</div></div>').join('')+'</div>'+others.map(roster).join('');
}
function comicPage(d,groups) {
  return '<section class="page comic-pg"><div class="invite-row">'+invite('comic')+urlLabel()+'</div>'+imageTag(d.comicImage || art[d.comicPreset],'comic-picture','Goosnav comic')+credits(groups)+'</section>';
}
function systemPage(d,groups) {
  return '<section class="page system-pg"><div class="system-hero">'+imageTag(art.printer,'printer','Pixel printer')+'<div class="job">'+invite('system')+'<div class="progress" aria-hidden="true">'+'<i></i>'.repeat(14)+'</div>'+urlLabel()+'</div></div><div class="paper">'+credits(groups)+'</div></section>';
}
function solitaireTrail() {
  const positions = [];
  // The descending deck follows the stepped arc of a completed Solitaire game.
  for (let i=0; i<14; i++) positions.push([-40+i*11, -153+i*15+i*i*.42, 140, 'back']);
  for (let i=0; i<5; i++) positions.push([111+i*7, 112+i*10-i*i*.75, 140, 'heart']);
  positions.push([269,94,140,'spade']);
  return positions.map(([x,y,w,face])=>'<img alt="" src="'+art[face]+'" class="playing" style="left:'+x+'px;top:'+Math.round(y)+'px;width:'+w+'px">').join('');
}
function gamePage(d,groups) {
  const lead=groups.find(g=>g.lead);
  const ace=groups.filter(g=>g.lead).length===1 && lead && lead.names.length===1 && lead.names[0].length<24 && lead.label.length<22;
  const face=ace ? '<div class="winning"><span class="suit-top">A<br>♥</span><div class="names" data-patron>'+escapeText(lead.names[0])+'</div>'+groupLabel(lead)+'<span class="suit-bottom">A<br>♥</span></div>' : imageTag(art.spade,'plain-ace');
  return '<section class="page credits-pg"><div class="game-table"><div class="game-call">'+invite('credits')+'</div><div class="trail" aria-hidden="true">'+solitaireTrail()+'</div>'+face+'</div><div class="game-content">'+urlLabel()+credits(groups,ace)+'</div></section>';
}
function scroll() {return '<div class="scrollbar" aria-hidden="true"><div class="scrollbutton first"><b></b></div><div class="thumb"><b></b></div><div class="scrollbutton last"><b></b></div></div>';}
function titlebar(caption) {
  return '<div class="xp-title">'+imageTag(art.mark,'mark')+'<span>Goosnav® Shop</span><div class="win-btns" aria-hidden="true"><span class="min"><b></b></span><span class="max"><b></b></span><span class="close"><b>×</b></span></div></div>';
}
function toolbar() {
  return '<div class="xp-toolbar"><span class="handle"></span><span>Home</span><span>Shop</span><span>Comics</span><span class="tab-sel">Patreon</span><span class="address">'+imageTag(art.globe,'globe')+'goosnav.shop<i>⌄</i></span></div>';
}
function renderPage(key,groups) {
  const render={comic:comicPage,system:systemPage,credits:gamePage}[key];
  document.getElementById('cards').innerHTML='<article class="card" data-design="'+key+'">'+titlebar()+toolbar()+'<div class="xp-window">'+render(window.cardData,groups)+scroll()+'</div></article>';
}
function pageGroups(entries) {
  const groups=[];
  for(const {group,name,lead} of entries) {
    if (!groups.length || groups.at(-1).source!==group) groups.push({...group,names:[],source:group,lead});
    groups.at(-1).names.push(name);
  }
  return groups;
}
// Refit the credits after a roster edit or a design switch.
window.fitVisibleCard = function() {
  const card = document.querySelector('.card:not([hidden])');
  if (!card) return;
  const page = card.querySelector('.page');

  const fits = () => {
    const frame=page.getBoundingClientRect();
    return Array.from(card.querySelectorAll('[data-patron],.address-text,.cta,.credit-label')).every(node=>{
      const rect=node.getBoundingClientRect();
      return rect.left>=frame.left-1 && rect.right<=frame.right+1 && rect.bottom<=frame.bottom+1 && rect.top>=frame.top-1;
    }) && page.scrollHeight <= page.clientHeight+1;
  };
  let complete=false;
  for (let step=0; step<=4; step++) {
    card.dataset.fit=String(step);
    if (fits()) { complete=true; break; }
  }
  return complete;
};
