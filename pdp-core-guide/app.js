const el = id => document.getElementById(id);
const node = (tag,text) => { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; return n; };
function anchor(text,href){const a=node('a',text);a.href=href;return a;}
const names={six:'六模型最高票',dual:'双模型任一方'};
let data, all, results=[], current='', page=0;
const batch=12;
function termLink(term){return '?term='+encodeURIComponent(term)+'#entry';}
function termAnchor(term){
  const a=anchor(term,termLink(term));
  a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();history.pushState({},'',a.href);showEntry(term,true);drawResults();});return a;
}
function drawResults(){
  const start=page*batch;el('count').textContent=results.length.toLocaleString('en-US')+' 个匹配词形';
  const list=results.slice(start,start+batch).map(t=>{const a=termAnchor(t);if(t===current)a.setAttribute('aria-current','true');return a;});
  el('hits').replaceChildren(...(list.length?list:[node('p','无匹配词。可尝试较短的英文名词或调整来源筛选。')]));
  el('page').textContent=results.length?`${page+1} / ${Math.ceil(results.length/batch)}`:'0 / 0';
  el('prev').disabled=page===0;el('next').disabled=start+batch>=results.length;
}
function filter(){
  const q=el('q').value.trim().toLowerCase(),src=el('src').value,status=el('entity').value;
  results=all.filter(t=>t.includes(q)&&(!src||(src==='both'?data.terms[t][0].length===2:data.terms[t][0].includes(src)))&&(!status||data.terms[t][5]===status));
  if(q && results.includes(q)) results=[q,...results.filter(t=>t!==q)];page=0;drawResults();
}
function csvDownload(term,ids){
  const rows=[['核心词','字段 ID','字段名称','Schema 路径','值类型','示意值','参考单位','适用条件','字段依据','Feed 对应项','Schema.org','官方指南','业务 SKU','业务值或下限','业务上限','业务单位','配置及工况','资料链接或页码']];
  for(const id of ids){const f=data.rules[id];rows.push([term,id,f.name,f.path,f.format,f.example,f.unit,f.when,f.origin,f.feed,f.schema,f.guide,'','','','','','']);}
  const contents=rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF',contents],{type:'text/csv;charset=utf-8'}));const a=anchor('',url);a.download=term+'-fields.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function table(ids,label,extra){
  const wrap=node('div');wrap.className='table-wrap';wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label',label);
  const tbl=node('table'),head=tbl.createTHead().insertRow(),body=tbl.createTBody();
  const headings=['字段','格式与示意值','何时填写','官方落位'];
  for(const txt of headings){const h=node('th',txt);h.scope='col';head.append(h);}
  for(const id of ids){const f=data.rules[id], row=body.insertRow(),h=node('th',f.name);h.scope='row';h.append(node('small',f.label || f.key));row.append(h);
    const form=row.insertCell();form.dataset.label=headings[1];form.append(node('b',f.format),node('small',f.example+(f.unit&&f.unit!=='依含义'?' · '+f.unit:'')));
    const when=row.insertCell();when.dataset.label=headings[2];when.append(node('span',f.when));if(extra.includes(id))when.append(node('small','按词义提出的条件项；请核实本配置。'));
    const map=row.insertCell();map.dataset.label=headings[3];map.append(anchor(f.path,f.schema));if(f.feed)map.append(node('small','GMC · '+f.feed));map.append(node('small',f.origin),anchor('依据 ↗',f.guide));
  }wrap.append(tbl);return wrap;
}
function details(label,child,open=false){const d=node('details');d.open=open;d.append(node('summary',label),child);return d;}
function showEntry(term,focus){
  const a=el('entry');a.replaceChildren();current=term;const t=Object.hasOwn(data.terms,term)?data.terms[term]:null;
  if(!t){a.append(node('h2','核心词未收录'),node('p','请从左侧搜索结果选择历史词形。'));return;}
  const [sources,kind,why,specific,taxa,status,basis,inferred]=t;
  const trail=node('div','适用类型 · '+kind);trail.className='trail';a.append(trail,node('h2',term));const subtitle=node('p',sources.map(s=>names[s]).join(' / ')+'　·　'+status);subtitle.className='subtle';a.append(subtitle);
  const note=node('p',why);note.className='entry-rule';a.append(note);
  if(status!=='商品'){a.append(node('p','此词保留在历史索引。确认实际出售的实体、页面用途及目标渠道资格后，再选择规则。'),anchor('Google 商品数据规范',data.sources.feed));if(focus)a.focus();return;}
  const type=kind.split('（')[0];a.append(anchor('Schema.org · '+type,'https://schema.org/'+type));
  if(taxa.length){const tc=node('div');for(const [id,path] of taxa)tc.append(node('p',id+' · '+path));tc.append(anchor('Google 分类表',data.sources.taxonomyList));a.append(details('Google 分类候选 · '+basis,tc));}
  const ids=[...new Set([...data.base,...specific])];const actions=node('div');actions.className='actions';const dl=node('button','下载本词空白填报表');dl.type='button';dl.className='button';dl.addEventListener('click',()=>csvDownload(term,ids));const jump=anchor('查看本词 JSON-LD','#code-sample');jump.addEventListener('click',e=>{e.preventDefault();el('code-sample').open=true;el('code-sample').scrollIntoView();});actions.append(dl,jump,anchor('按类目查资质与证明','qualifications.html'));a.append(actions);
  if(specific.length)a.append(details(`该产品可选字段 · ${specific.length} 项`,table(specific,'按核心词和配置选择的字段',inferred),true));
  else a.append(node('p','该词目前仅能从通用商品和资料字段确定填报范围，专用规格需结合实际型号资料补充。'));
  for(const title of ['商品与报价','按配置填写','外观与规格']){
    const subset=data.base.filter(k=>data.rules[k].group===title);if(subset.length)a.append(details(`${title} · ${subset.length} 项`,table(subset,title,[])));
  }
  const pre=node('pre');pre.append(node('code',JSON.stringify(GuideSamples.create(term,t,data.rules),null,2)));const sample=node('div');sample.append(node('p','示意商品、URL、报价及参数均为虚构。带条件的专用类型仅用于符合上述定义的配置。'),pre,anchor('查看其他品类及文档关联示例','examples.html'));
  const box=details('本词 JSON-LD 填写示例',sample);box.id='code-sample';a.append(box);if(focus){a.focus({preventScroll:true});a.scrollIntoView({block:'start'});}
}
async function load(){
  const res=await fetch('guide.json');if(!res.ok)throw Error(String(res.status));data=await res.json();all=Object.keys(data.terms);
  el('examples').replaceChildren(...Object.keys(GuideSamples.chosen).map(termAnchor));
  const initial=()=>new URL(location.href).searchParams.get('term')||'chair cover';showEntry(initial(),false);filter();
  window.addEventListener('popstate',()=>{showEntry(initial(),false);drawResults();});
  for(const name of ['q','src','entity'])el(name).addEventListener(name==='q'?'input':'change',filter);
  el('searchform').addEventListener('submit',e=>{e.preventDefault();filter();if(results.length)el('hits').querySelector('a').click();});
  el('prev').onclick=()=>{if(page>0){page--;drawResults();}};el('next').onclick=()=>{if((page+1)*batch<results.length){page++;drawResults();}};
}
load().catch(()=>{el('count').textContent='索引加载失败，可刷新重试或下载完整工作簿。';});
