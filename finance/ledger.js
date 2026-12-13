import{catalog}from './catalog.js';
import{seed,validate,enrich,totals,dateGroup,csvEscape}from './model.js';
const $=id=>document.getElementById(id),fmt=new Intl.NumberFormat('zh-TW',{maximumFractionDigits:0}),num=id=>Number($(id).value),val=id=>$(id).value;
const money=x=>'NT$ '+fmt.format(x),label={sale:'銷售',refund:'退款',expense:'營運支出'},storeKey='moon-demo-ledger-v1',goalKey='moon-demo-goal-v1';
const E=(tag,text='',className='')=>{const n=document.createElement(tag);n.textContent=String(text);if(className)n.className=className;return n;};
const tb=new Map(catalog.map(p=>[p.id,p]));
const demo=()=>seed(catalog);
let editing=null,rows=demo();
try{const x=JSON.parse(localStorage.getItem(storeKey));if(Array.isArray(x)&&x.every(v=>v.id&&v.date&&label[v.kind]))rows=x;const g=+localStorage.getItem(goalKey);if(g>0)$('goal').value=g;}catch{}
function save(){try{localStorage.setItem(storeKey,JSON.stringify(rows));return true;}catch{return false;}}
const opt=(v,x)=>{const n=E('option',x);n.value=v;return n};
for(const name of new Set(catalog.map(x=>x.series)))$('series').append(opt(name,name));
for(const p of catalog)$('product').append(opt(p.id,p.series+'・'+p.name));
const filtered=()=>enrich(rows,catalog).filter(x=>(!val('from')||x.date>=val('from'))&&(!val('to')||x.date<=val('to'))&&(!val('series')||x.series===val('series'))&&(!val('type')||x.kind===val('type'))&&(!val('category')||x.category===val('category'))&&(!val('search')||[x.label,x.note,x.date,label[x.kind]].join(' ').toLowerCase().includes(val('search').trim().toLowerCase()))).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
function bars(id,items){
 const root=$(id);root.replaceChildren();
 if(!items.length){root.append(E('p','沒有符合的紀錄。','panel-note'));return;}
 const max=Math.max(1,...items.flatMap(x=>x[1].map(Math.abs)));
 for(const [n,values] of items){
   const div=E('div','','statbar');
   div.append(E('span',n+'　'+values.map(money).join(' ／ ')));
   values.forEach((v,j)=>{const b=E('div','',j?'rbar costbar':'rbar');b.style.width=Math.abs(v)/max*100+'%';div.append(b);});root.append(div);
 }
}
function groups(rs,key,measure){
 const m=new Map();for(const r of rs){const k=key(r);if(!k)continue;m.set(k,(m.get(k)||0)+measure(r));}return [...m];
}
const svg=(t,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',t);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);return n};
function trend(item){
 const root=$('trend');root.replaceChildren();
 if(!item.length){root.append(E('p','沒有符合的紀錄。','panel-note'));return;}
 const all=item.flatMap(([m,t])=>[t.net,t.net-t.cogs-t.op]);
 const lo=Math.min(0,...all),hi=Math.max(1,...all),y=n=>122-101*(n-lo)/(hi-lo),x=i=>item.length===1?174:22+305*i/(item.length-1);
 const g=svg('svg',{viewBox:'0 0 350 145',role:'img','aria-label':'依序顯示各期間淨營收與淨利'});
 g.append(svg('path',{d:'M22 '+y(0)+' H328',stroke:'#75657d','stroke-width':1}));
 for(const [fn,color]of [[t=>t.net,'#e8bd70'],[t=>t.net-t.cogs-t.op,'#bca5dd']]){
  const pts=item.map(([m,t],i)=>x(i)+','+y(fn(t))).join(' ');
  g.append(svg('polyline',{points:pts,stroke:color,'stroke-width':2,fill:'none'}));
  item.forEach(([m,t],i)=>{const c=svg('circle',{cx:x(i),cy:y(fn(t)),r:3,fill:color});const ti=svg('title',{});ti.textContent=m+'：'+money(fn(t));c.append(ti);g.append(c);});
 }
 root.append(g,E('p','金線：淨營收　紫線：淨利','chart-scale'),E('p',item[0][0]+' ～ '+item[item.length-1][0]+'｜範圍 '+money(lo)+' 至 '+money(hi),'chart-scale'));
}
function render(){
 const rs=filtered(),t=totals(rs),gross=t.net-t.cogs,net=gross-t.op, margin=t.net>0?(100*gross/t.net).toFixed(1)+'%':'—',rate=t.sold?(100*t.returned/t.sold).toFixed(1)+'%':'—';
 const metadata=[['淨營收',money(t.net)],['總支出',money(t.cogs+t.op)],['毛利',money(gross)],['淨利',money(net)],['毛利率',margin],['淨售件數',fmt.format(t.units)],['訂單數',fmt.format(t.orders)],['退款率（按件）',rate],['每單平均淨營收',t.orders?money(t.net/t.orders):'—']];
 $('kpis').replaceChildren(...metadata.map(([key,content])=>{const el=E('div');el.append(E('span',key),E('strong',content));return el;}));
 const per=new Map();for(const r of rs){const g=dateGroup(r.date,val('grain'));if(!per.has(g))per.set(g,[]);per.get(g).push(r);}
 const series=[...per.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,totals(v)]);
 $('bars').replaceChildren();bars('bars',series.map(([k,x])=>[k,[x.net,x.cogs+x.op]]));if(series.length)$('bars').prepend(E('p','金：淨營收 ／ 紫：總支出','chart-scale'));
 trend(series);
 bars('expenses',groups(rs,x=>x.category,x=>x.op).map(([n,v])=>[n,[v]]));
 const soldBy=groups(rs,x=>x.series,x=>x.revenue).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]),total=soldBy.reduce((a,[,v])=>a+v,0),palette=['#e6bd73','#bda4df','#95baca','#d994a3','#9eb69d','#f4d8a9','#c8996f','#b2b6e0'];
 $('share').replaceChildren();
 if(total){
   let position=0;const r=E('div','','ring');r.setAttribute('aria-hidden','true');r.style.background='conic-gradient('+soldBy.map(([n,v],i)=>{const prev=position;position+=v/total*100;return palette[i]+' '+prev+'% '+position+'%';}).join(',')+')';
   $('share').append(r,...soldBy.map(([n,v],i)=>E('div','● '+n+'　'+(100*v/total).toFixed(1)+'%','statbar')));
 }else $('share').append(E('p','目前沒有正向系列銷售額。','panel-note'));
 const rank=groups(rs,x=>x.productKey,x=>x.units).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,6);
 $('ranking').replaceChildren(...rank.map(([key,v])=>E('li',tb.get(key).series+'・'+tb.get(key).name+'　'+v+' 件')));
 if(!rank.length)$('ranking').append(E('li','目前沒有淨售出商品。'));
 const target=Math.max(1,num('goal')),ratio=t.net/target;
 const p=E('progress');p.max=target;p.value=Math.max(0,Math.min(target,t.net));p.setAttribute('aria-label','營收目標達成進度');
 $('progress').replaceChildren(p,E('p',money(t.net)+' ／ '+money(target)+'（'+(ratio*100).toFixed(1)+'%）','panel-note'));
 $('records').replaceChildren(...rs.map(r=>{
 const tr=E('tr');for(const s of [r.date,label[r.kind],r.label||'—',r.qty??'—',money(r.revenue),money(r.cogs+r.op),r.note||''])tr.append(E('td',s));
 const td=E('td'), edit=E('button','編輯'),del=E('button','刪除');edit.type=del.type='button';
 edit.onclick=()=>editRow(r.id);del.onclick=()=>deleteRow(r.id);td.append(edit,' ',del);tr.append(td);return tr;
 }));
 if(!rs.length){const tr=E('tr'),td=E('td','沒有符合的交易。');td.colSpan=8;tr.append(td);$('records').append(tr);}
}
function yes(message){return window.confirm(message);}
function deleteRow(id){
 if(rows.some(r=>r.kind==='refund'&&r.parent===id)){$('notice').textContent='這筆銷售已有退款，請先刪除對應退款。';return;}
 if(!yes('刪除這筆模擬交易？'))return;
 rows=rows.filter(r=>r.id!==id);$('notice').textContent=save()?'已刪除。':'已刪除，但此瀏覽器未能保存變更。';render();
}
function product(setDefaults){const c=tb.get(val('product'));if(!c)return;$('productImg').src=c.image;if(setDefaults){$('price').value=c.price;$('cost').value=c.cost;}}
function mode(){
 const k=val('kind');for(const[id,show]of [['saleFields',k==='sale'],['refundFields',k==='refund'],['qtyField',k!=='expense'],['expenseFields',k==='expense']]){
  const a=$(id);a.hidden=!show;for(const c of a.querySelectorAll('input,select')){c.disabled=!show;}
 }
}
function editRow(id){
 const r=rows.find(o=>o.id===id), day=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Taipei'});
 editing=r?.id??null;$('form').reset();$('error').textContent='';$('kind').value=r?.kind||'sale';$('formTitle').textContent=r?'編輯交易':'新增交易';
 $('date').value=r?.date||day;$('note').value=r?.note||'';$('qty').value=r?.qty||1;
 $('origin').replaceChildren(opt('','選擇原銷售'),...rows.filter(s=>s.kind==='sale'&&s.id!==id).sort((a,b)=>b.date.localeCompare(a.date)).map(s=>opt(s.id,s.date+'・'+tb.get(s.product)?.series+' '+tb.get(s.product)?.name+' × '+s.qty)));
 if(r?.product)$('product').value=r.product;product(true);
 if(r?.kind==='sale'){$('price').value=r.price;$('cost').value=r.cost;}
 if(r?.parent)$('origin').value=r.parent;
 if(r?.category)$('expCategory').value=r.category;
 if(r?.amount)$('amount').value=r.amount;
 mode();$('dialog').showModal();
}
$('form').addEventListener('submit',e=>{
 e.preventDefault();const k=val('kind'),r={id:editing??crypto.randomUUID(),date:val('date'),kind:k,note:val('note').trim()};
 if(k==='sale')Object.assign(r,{product:val('product'),qty:num('qty'),price:num('price'),cost:num('cost')});
 if(k==='refund')Object.assign(r,{parent:val('origin'),qty:num('qty')});
 if(k==='expense')Object.assign(r,{category:val('expCategory'),amount:num('amount')});
 const err=validate(r,rows,catalog);$('error').textContent=err;if(err)return;
 rows=rows.filter(o=>o.id!==r.id).concat(r);$('notice').textContent=save()?'已儲存模擬交易。':'已更新，但此瀏覽器未能保存變更。';render();$('dialog').close();
});
$('kind').onchange=mode;$('product').onchange=()=>product(true);$('cancel').onclick=()=>$('dialog').close();$('new').onclick=()=>editRow(null);
$('reset').onclick=()=>{if(!yes('把這個瀏覽器的模擬帳簿重設為示範資料？'))return;rows=demo();$('notice').textContent=save()?'已重設示範資料。':'已重設，但此瀏覽器未能保存變更。';render();};
$('print').onclick=()=>window.print();
$('csv').onclick=()=>{
 const rows=[['日期','類型','系列','商品','支出分類','數量','收入變動','銷貨成本變動','營運支出','備註'],...filtered().map(r=>[r.date,label[r.kind],r.series,r.productName,r.category??'',r.qty??'',r.revenue,r.cogs,r.op,r.note])];
 const href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(x=>x.map(csvEscape).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=E('a');a.href=href;a.download='月光中堂-模擬收支.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),1000);
};
for(const id of ['from','to','series','type','category','search','grain','goal'])$(id).addEventListener('input',()=>{if(id==='goal')try{localStorage.setItem(goalKey,val('goal'));}catch{}render();});
render();
