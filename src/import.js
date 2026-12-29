// Patreon CSV import. The uploaded file stays in the browser.
function parseCSV(text) {
  text = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], field = '', quoted = false, ended = false;
  function finishField() { row.push(field.trim()); field = ''; ended = false; }
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i+1] === '"') { field += '"'; i++; }
      else { quoted = false; ended = true; }
    } else if (c === ',') finishField();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i+1] === '\n') i++;
      finishField();
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else if (c === '"' && !field && !ended) quoted = true;
    else if (ended || c === '"') throw Error('Unexpected quote in CSV record ' + (rows.length+1) + '.');
    else field += c;
  }
  if (quoted) throw Error('The CSV ends inside a quoted field.');
  finishField();
  if (row.some(Boolean)) rows.push(row);
  return rows;
}
function importRoster(text, mode = 'pledge') {
  const [header, ...rows] = parseCSV(text);
  if (!header || !rows.length) throw Error('Choose a Patreon members CSV with at least one member.');
  const columns = header.map(x => x.toLowerCase());
  if (new Set(columns).size !== columns.length) throw Error('The CSV contains duplicate column headings.');
  const needed = ['name', mode === 'lifetime' ? 'lifetime amount' : 'pledge amount'];
  for (const key of needed) if (!columns.includes(key)) throw Error('Missing column "' + key + '". Choose the Patreon members export.');
  const members = [], currencies = new Set(), seen = new Map();
  let duplicates = 0;
  for (const [index,row] of rows.entries()) {
    const fail = msg => {throw Error('Record ' + (index+2) + '. ' + msg);};
    if (row.length !== header.length) fail('The column count differs from the header.');
    const get = k => row[columns.indexOf(k)] || '';
    const money = k => {
      const v=get(k);
      if (!v) return 0;
      if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(v)) fail('Check the number in "'+k+'".');
      const cents = Math.round(Number(v.replaceAll(',',''))*100);
      if (!Number.isSafeInteger(cents)) fail('Amount is too large.');
      return cents;
    };
    const name=get('name'); if (!name) fail('A display name is missing.');
    const id=get('user id');
    const pledge=money('pledge amount'), paid=money('lifetime amount');
    const state=get('patron status').toLowerCase(), frequency=get('charge frequency').toLowerCase();
    const inactive=/former|cancel|declin|pending|free|inactive/.test(state);
    if (mode==='pledge' && pledge && !inactive && state && !['active','active patron','paid member'].includes(state)) fail('Unrecognized patron status "'+state+'". Check this record.');
    let monthly=inactive ? 0 : pledge;
    if (mode==='pledge' && monthly) {
      if (/^(annual|annually|annual membership|yearly|year)$/.test(frequency)) monthly/=12;
      else if (frequency && !['monthly','month'].includes(frequency)) fail('Unknown billing frequency "'+frequency+'".');
    }
    if ((mode==='lifetime'?paid:monthly)>0) currencies.add(get('currency').toUpperCase() || '(unspecified)');
    const member = {name,monthly,paid,tier:get('tier').replace(/\s+/g,' ').replace(/ tier$/i,'')};
    if (id && seen.has(id)) {
      if (seen.get(id)!==JSON.stringify(member)) fail('The same member ID has conflicting credit details.');
      duplicates++; continue;
    }
    if (id) seen.set(id,JSON.stringify(member));
    members.push(member);
  }
  if(currencies.size>1) throw Error('Multiple currencies appear in this file. Import one currency at a time or convert the amounts to a common currency first.');
  const score = m => mode==='lifetime' ? m.paid : m.monthly;
  members.sort((a,b)=>score(b)-score(a) || b.paid-a.paid || a.name.localeCompare(b.name));
  const groups=[], bands=new Map(), community=[];
  const highest=score(members[0]);
  for(const member of members) {
    const amount=score(member);
    if (!amount) {community.push(member.name);continue;}
    const first=amount===highest;
    const tier=/^free$/i.test(member.tier) ? '' : member.tier;
    const label=mode==='lifetime' ? (first?'Top supporters':'Patrons') : tier || 'Patrons';
    // Annual discounts and extra pledges can give the same tier several prices.
    const key=mode==='lifetime' ? first : tier.toLowerCase() || amount;
    if(!bands.has(key)) {
      const group={label,names:[],kind:'paid',featured:first};
      bands.set(key,group);
      groups.push(group);
    }
    bands.get(key).names.push(member.name);
  }
  if(community.length) groups.push({label:'Also with thanks to...',names:community.sort((a,b)=>a.localeCompare(b)),kind:'community'});
  return {groups,count:members.length,duplicates};
}
if(typeof module!=='undefined' && module.exports) module.exports={importRoster,parseCSV};
