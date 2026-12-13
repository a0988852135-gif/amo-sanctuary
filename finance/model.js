export function seed(cat) {
 const by=id=>cat.find(c=>c.id===id), rows=[];
 const groups=[['2026-10',['cat','wolf','fox','rabbit','deer','bear','raven','dragon']],['2026-11',['dragon','cat','fox','bear','wolf','raven','deer','rabbit']],['2026-12',['bear','deer','dragon','raven','cat','fox','rabbit','wolf']]];
 for(const [m,keys] of groups){
   keys.forEach((key,i)=>{
      const target=['feeder','gaming','keyboard','chair','pod','fountain','feeder','gaming'][i];
      const p=by(key+'-'+target)||by(key+'-companion');
      rows.push({id:'demo-'+m+'-'+i,date:m+'-'+String(i+2).padStart(2,'0'),kind:'sale',product:p.id,price:p.price,cost:p.cost,qty:i%3+1,note:['日常照護','整套訂製','配件加購','尺寸訂製'][i%4]});
   });
   for(const [i,category,amount] of [[10,'推廣',18800],[11,'物流',7800],[12,'行政',9800]])rows.push({id:'demo-'+m+'-'+i,date:m+'-'+(i+1),kind:'expense',category,amount:amount+(m.endsWith('11')?1500:0),note:'課堂示範'});
   rows.push({id:'demo-'+m+'-r',date:m+'-13',kind:'refund',parent:'demo-'+m+'-2',qty:1,note:'退回一件'});
 }
 return rows;
}
export function validate(row,rows,cat) {
 const others=rows.filter(x=>x.id!==row.id);
 const int=(x,min,max=1e7)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(row.date)||Number.isNaN(new Date(row.date+'T00:00:00Z').valueOf()))return '請輸入有效日期。';
 const deps=others.filter(x=>x.kind==='refund'&&x.parent===row.id);
 if(deps.length&&row.kind!=='sale')return '這筆銷售已有退款，不能改成另一個類型。';
 if(row.kind==='sale'){
  if(!cat.some(p=>p.id===row.product)||!int(row.qty,1,1000)||!int(row.price,1)||!int(row.cost,0))return '請填寫有效的商品、數量、單價和單件成本。';
  if(deps.some(x=>x.date<row.date)||deps.reduce((a,x)=>a+x.qty,0)>row.qty)return '訂單數量與日期必須涵蓋已登記的退款。';
 }
 if(row.kind==='expense'&&(!int(row.amount,1)||!['推廣','物流','行政','其他'].includes(row.category)))return '請選支出分類並填入正整數金額。';
 if(row.kind==='refund'){
  const s=others.find(x=>x.id===row.parent&&x.kind==='sale');
  if(!s)return '請先選一筆原銷售。';
  if(row.date<s.date)return '退款日期不能早於原銷售。';
  const count=others.filter(x=>x.kind==='refund'&&x.parent===s.id).reduce((a,x)=>a+x.qty,0);
  if(!int(row.qty,1,s.qty-count))return '退款量超過這筆訂單剩餘可退數量。';
 }
 return '';
}
export function enrich(rows,cat){
 const by=new Map(cat.map(p=>[p.id,p])), sale=new Map(rows.filter(x=>x.kind==='sale').map(x=>[x.id,x]));
 return rows.map(r=>{
  const o=r.kind==='refund'?sale.get(r.parent):r, p=by.get(o?.product);
  const sign=r.kind==='sale'?1:r.kind==='refund'?-1:0;
  return {...r,series:p?.series||'',productName:p?.name||'',productKey:p?.id||'',label:p? p.series+'・'+p.name:r.category,
   revenue:sign*(o?.price||0)*(r.qty||0), cogs:sign*(o?.cost||0)*(r.qty||0), op:r.kind==='expense'?r.amount:0, units:sign*(r.qty||0)};
 });
}
export function totals(rows){
 return rows.reduce((a,r)=>{a.net+=r.revenue;a.cogs+=r.cogs;a.op+=r.op;a.units+=r.units;a.orders+=r.kind==='sale';a.sold+=r.kind==='sale'?(r.qty||0):0;a.returned+=r.kind==='refund'?(r.qty||0):0;return a;},{net:0,cogs:0,op:0,units:0,orders:0,sold:0,returned:0});
}
export function dateGroup(date,grain){
 if(grain==='day')return date;
 if(grain==='year')return date.slice(0,4);
 if(grain==='week'){
  const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10);
 }
 return date.slice(0,7);
}
export function csvEscape(value) {
 if(typeof value==='number')return String(value);
 let text=String(value??'');if(/^\s*[=+@-]|^[\r\n\t]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';
}
