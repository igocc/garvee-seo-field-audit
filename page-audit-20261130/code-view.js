'use strict';
const CodeEvidence=(()=>{
 let pack=null,loadError='',catalog=null,schemaAnalysis=null;
 const delivery={observed_direct:'已观察文字／链接均直出',partial_direct:'部分内容直出',js_only_observed:'JS 内容未在对应源码正文中找到',transport_only:'源码内容位于隐藏传输容器',changed_content:'源码有内容，但与 JS 内容不同',unpaired:'板块对应关系待确认',different_document:'不同文档，不能比较',no_comparable_content:'缺少可比较的正文内容'};
 const names={head:'Head 元信息',body:'Body 页面内容',footer:'Footer 页脚',source:'查看源代码',js:'JS 渲染后'};
 const issueNames={'duplicate-attribute':'同一标签重复声明属性','duplicate-id':'同一文档重复使用 ID','missing-doctype':'未声明 doctype','unexpected-null-character':'出现空字符','non-void-html-element-start-tag-with-trailing-solidus':'非空元素使用自闭合写法'};
 const normalize=p=>p.split('/').map(s=>!s||s.includes('[')?s:s+'[1]').join('/');
 async function load(meta){pack=null;schemaAnalysis=null;loadError='';try{catalog=await readGzip('catalog.json.gz');const r=await fetch('code-index.json');if(!r.ok)throw Error('代码索引 HTTP '+r.status);const config=await r.json();const entry=config.pages[meta.id];if(!entry)throw Error('该样本的代码包尚未生成');pack=await readGzip(config.base_url+entry.file);if(pack.sample_id!==meta.id)throw Error('代码包样本身份不匹配');}catch(e){loadError=e.message;}}
 function prepare(data){if(pack){pack.module_comparisons=DeliveryAnalysis.compare(data,pack.module_comparisons);data.delivery_comparisons=pack.module_comparisons;schemaAnalysis=SchemaRegions.analyze(data,pack);data.schema_module_checks=SchemaRegions.project(schemaAnalysis);data.module_issues=SchemaRegions.moduleIssues(schemaAnalysis,data);}}
 function rawCode(layer,span){return pack.layers[layer].html.slice(...span.range);}
 function codeBox(code,caption,issues=[]){const box=el('div',undefined,'code-box');box.append(el('small',caption,'code-caption'));const preview=code.length>650?code.slice(0,650)+'\n…（代码预览，完整内容见下方）':code;const pre=el('pre',undefined,'html-code');pre.append(el('code',preview));pre.tabIndex=0;pre.setAttribute('aria-label',caption);box.append(pre);
  if(code.includes('[REDACTED:'))box.append(el('small','本段内部标识已脱敏；其余字符与归档一致。'));
  if(code.length>650)box.append(detail('展开完整代码 · '+code.length.toLocaleString()+' 字符',d=>{const p=el('pre',undefined,'html-code');p.append(el('code',code));p.tabIndex=0;d.append(p);}));
  if(issues.length){box.append(el('p','本区域发现 '+issues.length+' 条解析/标识诊断','diff'));const ul=el('ul');for(const x of issues){ul.append(el('li',(issueNames[x.code]||x.code)+(x.line?'（文档第 '+x.line+' 行）':'')+(x.count?' · 同 ID '+x.count+' 处':'')));}box.append(detail('查看代码检查依据',d=>d.append(ul)));}
  else box.append(el('small','HTML 解析：未检出本轮规则问题。'));
  return box;
 }
 function record(r,layer){if(!layer)return el('span');if(!pack)return el('p','真实代码暂不可用：'+loadError,'notice');const l=pack.layers[layer];if(typeof r.value==='string'&&/^<!doctype\b/i.test(r.value)){const match=l.html.match(/^\s*(<!doctype\b[^>]*>)/i);if(match)return codeBox(match[1],names[layer]+' · 文档类型声明');return el('p','未绑定到原文中的文档类型声明。');}if(r.script!==undefined){const s=l.scripts.find(x=>x.number===r.script);if(s)return detail('对应 JSON-LD 真实 script · 声明 '+s.number,d=>d.append(codeBox(rawCode(layer,s),names[layer]+' · 完整 script 标签')));}
  if(r.path?.startsWith('/html')){const p=normalize(r.path),s=l.spans[p];if(s){const openingOnly=p==='/html[1]';const shown=openingOnly?{range:[s.range[0],s.opening_end]}:s;return codeBox(rawCode(layer,shown),names[layer]+(openingOnly?' · 实际 html 起始标签':' · 实际 HTML'),s.issues);}return el('p','代码绑定未完成：'+(l.unbound[p]||'该位置没有可验证的代码映射'),'notice');}
  const nested=[];function visit(v){if(Array.isArray(v)){for(const x of v)visit(x);}else if(v&&typeof v==='object'){if(typeof v.path==='string'&&v.path.startsWith('/html')&&(v.attributes||v.tag||v.visibility))nested.push(v);else for(const x of Object.values(v))visit(x);}}visit(r.value);if(nested.length)return detail('对应实际 HTML 标签 · '+nested.length+' 处',d=>{for(const n of nested)d.append(record(n,layer));});
  return el('small',r.origin_url?'此项是 HTTP / 站点文件证据，没有对应的页面 HTML 标签。':'本记录尚未绑定 HTML 标签；不能用提取值重建原始代码。');
 }
 function modules(data){return ModuleReport.body(data,pack);}
 function summary(){const box=el('section',undefined,'delivery-summary');box.append(el('h2','本页诊断概览'));if(!pack){box.append(el('p','代码证据未加载：'+loadError));return box;}const rows=pack.module_comparisons.filter(r=>!r.mode);const changed=[...new Set(rows.filter(r=>['partial_direct','js_only_observed','changed_content','transport_only'].includes(r.state)).map(r=>r.name))];box.append(el('p',changed.length?'源码与JS有差异的模块：'+changed.join('、')+'。':'本轮未检出已配对板块的正文或链接差异。'));const uncertain=[...new Set(rows.filter(r=>r.state==='unpaired').map(r=>r.name))];if(uncertain.length)box.append(el('p','存在容器对应关系待确认的模块：'+uncertain.join('、')+'。'));if(schemaAnalysis){const nav=schemaAnalysis.groups.find(g=>g.key==='navigation');if(nav&&[...nav.source,...nav.js].some(n=>n.breadcrumb?.matches.some(m=>!m.match)))box.append(el('p','分类导航：结构化面包屑与页面实际路径不一致，应核对缺失层级、名称和地址。','diff'));}return box;}
 function importance(r){
  const f=(r.field||r.property||'').toLowerCase();const meaning=r.meaning||'';let level='辅助／条件项',why='按业务用途或特定功能决定是否采用，未输出不自动构成错误。';
  if(r.kind==='head'&&['title','canonical','robots','googlebot','html.lang','hreflang'].includes(f)||r.kind==='protocol'&&/robots|status|canonical|redirect|index/i.test(r.id)||r.kind==='body'&&/主标题|核心|主价格|商品名称|正文|主导航|重要导航|面包屑/.test(meaning)){level='核心';why='影响页面身份、主要内容理解、链接发现或抓取索引控制，优先检查。';}
  else if(r.kind==='head'&&['description','charset','viewport','og:title','og:description','og:image','og:url','og:type'].includes(f)||r.kind==='body'&&/导航|链接|图片|替代文本|规格|参数|问答|评论|评分|政策|联系方式/.test(meaning)){level='重要';why='帮助理解页面内容、发现页面或正确展示分享信息，需结合对应功能核验。';}
  if(r.kind==='schema'&&['name','url','image','offers','price','pricecurrency','availability','sku','description'].includes(f)){level='重要';why='帮助识别当前实体及其关键属性；应与真实正文、商品或业务参考一致。';}
  const ids=new Set(r.google_property_rule_ids||[]);const rules=(catalog?.google_properties||[]).filter(x=>ids.has(x.id));const required=rules.filter(x=>/required/i.test(x.published_tier));if(required.length){level='重要';why='涉及 Google 特定搜索展示功能的条件要求；只有适用该功能时才据此验收。';}
  return {level,why,rules};
 }
 function priorityView(r){const x=importance(r),b=el('div',undefined,'importance');b.append(el('strong','重要性：'+x.level+'（工程分级）'),el('small',x.why));
  if(x.rules.length)b.append(detail('Google 功能要求与适用条件',d=>{for(const rule of x.rules){d.append(el('p',(/required/i.test(rule.published_tier)?'该功能下的必需属性':'该功能下的推荐／条件属性')+' · '+rule.type+'.'+rule.label),el('p',rule.condition_text),link('核对官方条件',rule.url));}d.append(el('small','不是 Schema.org 对所有页面的统一必填要求；替代条件以官方条文为准。'));}));return b;
 }
 function schema(data){return SchemaRegions.view(data,pack,schemaAnalysis);}
 function fieldModules(rows,data){return ModuleReport.fields(rows,data,pack);}
 return {load,prepare,record,modules,summary,schema,fieldModules,importance,priorityView};
})();
