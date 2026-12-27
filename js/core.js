var KEY='fin_workbench_v1';
var CATS=['差旅费','办公费','业务招待费','车辆使用费','维修费','培训费','劳保用品','其他'];
var DEPTS=['综合部','财务部','市场部','运营部','技术中心'];
var STATUS=['待审批','已审批','已支付','已驳回'];
var ACTS=['经营','投资','筹资'];
var COLOR={blue:'#1f5fc4',green:'#0f7a3d',amber:'#d29010',red:'#c43b3b',purple:'#6f4bb8',teal:'#0f8f8f',gray:'#8fa0b2',navy:'#0e2b4d'};
var PIE=[COLOR.blue,COLOR.green,COLOR.amber,COLOR.purple,COLOR.teal,COLOR.red,COLOR.gray,'#3f7fd0'];

function $(s){return document.querySelector(s);}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function num(v){var n=parseFloat(v);return isFinite(n)?n:0;}
function sum(a,k){var t=0;for(var i=0;i<a.length;i++)t+=num(a[i][k]);return t;}
function fm(n,d){if(d===undefined)d=2;if(!isFinite(n))return '—';return Number(n).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});}
function fm0(n){return fm(n,0);}
function pc(n,d){if(d===undefined)d=1;if(!isFinite(n))return '—';return (n*100).toFixed(d)+'%';}
function pad2(n){return n<10?'0'+n:''+n;}
function uid(){return 'r'+Math.random().toString(36).slice(2,9);}
function ymOf(d){return String(d||'').slice(0,7);}
function days(a,b){var t=new Date(b).getTime()-new Date(a).getTime();return Math.round(t/86400000);}
function today(){var d=new Date();return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());}

/* =========================================================
   1. 状态：读取 / 初始化 / 保存
   ========================================================= */
var storageOK=true;
var DB=null;
var CUR='dash';

function loadStore(){
  try{
    var s=window.localStorage.getItem(KEY);
    if(s){ return JSON.parse(s); }
  }catch(e){ storageOK=false; }
  return null;
}
function save(){
  try{ window.localStorage.setItem(KEY,JSON.stringify(DB)); }
  catch(e){ storageOK=false; }
}

/* =========================================================
   2. 示例数据（首次打开时生成，可在数据管理中清空）
   ========================================================= */
function seedData(){
  var months=[];
  var season=[0.90,0.80,1.02,1.06,1.08,1.03,0.95,0.97,1.05,1.09,1.03,1.16];
  [2025,2026].forEach(function(y){
    for(var m=1;m<=12;m++){
      var s=season[m-1];
      var g=(y===2026)?1.065:1;
      var rev=Math.round(560*s*g);
      var costR=0.812+((m%4)-1)*0.006;
      var cost=Math.round(rev*costR);
      var sell=Math.round(rev*0.019);
      var adm=Math.round(rev*0.078);
      var fin=Math.round(12+(m%3)*0.8);
      var pt=rev-cost-sell-adm-fin;
      var pn=Math.round(pt*0.852);
      var assets=11800+((y===2026)?260:0)+m*38;
      var liab=6780+((y===2026)?120:0)+m*30;
      months.push({
        ym:y+'-'+pad2(m),
        revenue:rev, cost:cost, sellExp:sell, admExp:adm, finExp:fin,
        profitTotal:pt, profitNet:pn,
        assets:assets, liab:liab, equity:assets-liab,
        opCashIn:Math.round(rev*(0.92+(m%4)*0.022)),
        valueAdded:Math.round(rev*0.352),
        rdSpend:Math.round(rev*0.043),
        headcount:(y===2026)?130:126
      });
    }
  });

  // 费用台账（按科目预置到合理执行率）
  var expenses=[];
  var plan=[['差旅费',46.8,5],['办公费',16.4,4],['业务招待费',27.6,6],['车辆使用费',12.2,3],['维修费',31.5,4],['培训费',7.8,2],['劳保用品',5.2,2]];
  var base=new Date(2026,0,9).getTime();
  var dtmp=['综合部','财务部','市场部','运营部','技术中心'];
  plan.forEach(function(p,pi){
    var cat=p[0], total=p[1], n=p[2];
    var left=total;
    for(var i=0;i<n;i++){
      var amt=(i===n-1)?Math.round(left*100)/100:Math.round(total/n*100)/100;
      left=Math.round((left-amt)*100)/100;
      var dd=new Date(base+pi*9000+i*17000);
      if(dd.getFullYear()>2026) dd=new Date(2026,11,18);
      expenses.push({
        id:uid(),
        date:dd.getFullYear()+'-'+pad2(dd.getMonth()+1)+'-'+pad2(dd.getDate()),
        dept:dtmp[(pi+i)%dtmp.length],
        cat:cat,
        memo:cat.replace('费','')+'费用报销',
        amount:amt,
        applicant:['张伟','李静','王磊','赵敏','陈刚'][(pi+i)%5],
        status:(i%5===0)?'待审批':(i%7===0?'已审批':'已支付')
      });
    }
  });
  expenses.sort(function(a,b){return a.date<b.date?-1:1;});

  // 应收账款
  var receivables=[
    {customer:'天津渤化化工发展有限公司',project:'含氟废水处理运维（2026）',invoice:'2026-08-15',amount:380.00,received:260.00},
    {customer:'天津长芦海晶集团',project:'氟化盐工艺技术服务',invoice:'2026-10-08',amount:215.50,received:100.00},
    {customer:'中石化天津分公司',project:'设备维保及耗材供应',invoice:'2026-11-20',amount:158.00,received:0},
    {customer:'河北诚信集团',project:'高纯氟化物检测服务',invoice:'2026-06-12',amount:96.80,received:60.00},
    {customer:'天津钢管制造有限公司',project:'废气治理改造工程',invoice:'2025-11-05',amount:72.40,received:0},
    {customer:'山东东岳化工',project:'电子级氟化物中试服务',invoice:'2024-09-18',amount:45.60,received:0},
    {customer:'天津滨海新区某产业园区',project:'园区安全评估',invoice:'2023-07-22',amount:33.20,received:0},
    {customer:'天津石化工程公司',project:'装置检修劳务',invoice:'2026-09-01',amount:128.00,received:128.00}
  ].map(function(r){r.id=uid();return r;});

  // 现金流明细
  var flows=[];
  [2025,2026].forEach(function(y){
    var g=(y===2026)?1.065:1;
    for(var m=1;m<=12;m++){
      var rev=560*season[m-1]*g;
      flows.push({id:uid(),date:y+'-'+pad2(m)+'-10',act:'经营',item:'销售回款',inflow:Math.round(rev*0.90),outflow:0});
      flows.push({id:uid(),date:y+'-'+pad2(m)+'-18',act:'经营',item:'采购及外协付款',inflow:0,outflow:Math.round(rev*0.46)});
      flows.push({id:uid(),date:y+'-'+pad2(m)+'-25',act:'经营',item:'职工薪酬及税费',inflow:0,outflow:Math.round(rev*0.38)});
    }
  });
  flows.push({id:uid(),date:'2026-03-16',act:'投资',item:'检测设备购置',inflow:0,outflow:186});
  flows.push({id:uid(),date:'2026-09-08',act:'投资',item:'中试线改造投入',inflow:0,outflow:92});
  flows.push({id:uid(),date:'2026-05-20',act:'筹资',item:'银行流动资金贷款',inflow:600,outflow:0});
  flows.push({id:uid(),date:'2026-11-28',act:'筹资',item:'归还贷款本息',inflow:0,outflow:214});

  // 研发项目
  var rd=[
    {project:'高纯电子级氟化物提纯工艺',period:'2026年度',labor:50,investment:58,depreciation:12,outsourced:22,other:8},
    {project:'含氟废水深度处理及资源化',period:'2026年度',labor:30,investment:32,depreciation:7,outsourced:10,other:3},
    {project:'六氟磷酸锂尾气回收技术',period:'2026年度',labor:18,investment:22,depreciation:5,outsourced:8,other:2},
    {project:'氟化盐智能产线工艺优化',period:'2026年度',labor:11,investment:9,depreciation:2,outsourced:2,other:0}
  ].map(function(r){r.id=uid();delete r.resin;return r;});

  // 预算
  var budgets=[
    {subject:'人工成本',dept:'综合部',budget:980,actual:952},
    {subject:'外协服务费',dept:'运营部',budget:2350,actual:2298},
    {subject:'原材料',dept:'运营部',budget:680,actual:662},
    {subject:'研发费用',dept:'技术中心',budget:330,actual:0},
    {subject:'差旅费',dept:'市场部',budget:60,actual:0},
    {subject:'办公费',dept:'综合部',budget:25,actual:0},
    {subject:'业务招待费',dept:'市场部',budget:24,actual:0},
    {subject:'车辆使用费',dept:'综合部',budget:18,actual:0},
    {subject:'维修费',dept:'运营部',budget:45,actual:0},
    {subject:'培训费',dept:'综合部',budget:12,actual:0},
    {subject:'劳保用品',dept:'运营部',budget:8,actual:0}
  ].map(function(b){b.id=uid();return b;});

  return {
    meta:{
      company:'天津氟业科技服务有限公司',
      industry:'氟化工技术服务',
      headcount:130,
      cashFloor:300,
      cashOpen:420,
      viewYear:2026,
      targets:{profit:380,debtRatio:65,roe:6,rdIntensity:4,productivity:16,cashRate:95}
    },
    months:months,
    expenses:expenses,
    receivables:receivables,
    flows:flows,
    rd:rd,
    budgets:budgets,
    tax:{
      vat:{s13:2400,s9:900,s6:1800,s3:0,inVat:320,carry:0,city:7},
      cit:{profit:483,add:0,less:311,loss:0,rate:'normal',prepaid:0},
      iit:{income:180000,exempt:0,special:42000,extra:36000,prepaid:1500,months:12}
    }
  };
}

DB=loadStore()||seedData();
if(!DB.meta) DB.meta={};
if(DB.meta.viewYear===undefined) DB.meta.viewYear=2026;
if(!DB.meta.targets) DB.meta.targets={profit:380,debtRatio:65,roe:6,rdIntensity:4,productivity:16,cashRate:95};

/* =========================================================
   3. 计算引擎
   ========================================================= */
function monthsOf(y){
  return DB.months.filter(function(m){return String(m.ym||'').slice(0,4)===String(y);})
    .slice().sort(function(a,b){return (a.ym||'')<(b.ym||'')?-1:1;});
}
function computed(m){
  var rev=num(m.revenue), cost=num(m.cost);
  var exp=num(m.sellExp)+num(m.admExp)+num(m.finExp);
  var gp=rev-cost;
  var hc=num(m.headcount)||num(DB.meta.headcount)||1;
  return {
    gp:gp,
    gm:rev?gp/rev:0,
    exp:exp,
    exr:rev?exp/rev:0,
    nm:rev?num(m.profitNet)/rev:0,
    dr:num(m.assets)?num(m.liab)/num(m.assets):0,
    cashr:rev?num(m.opCashIn)/rev:0,
    rd:rev?num(m.rdSpend)/rev:0,
    perRev:rev/hc,
    lp:num(m.valueAdded)/hc,
    rdPct:rev?num(m.rdSpend)/rev:0
  };
}
function yearMetrics(y){
  var ms=monthsOf(y);
  var rev=sum(ms,'revenue'), cost=sum(ms,'cost'), pt=sum(ms,'profitTotal'), pn=sum(ms,'profitNet');
  var last=ms.length?ms[ms.length-1]:{};
  var eqAvg=ms.length?sum(ms,'equity')/ms.length:num(last.equity);
  var hcAvg=ms.length?sum(ms.map(function(m){return {h:num(m.headcount)||num(DB.meta.headcount)};}),'h')/ms.length:(num(DB.meta.headcount)||1);
  var cashIn=sum(ms,'opCashIn'), rdsp=sum(ms,'rdSpend'), va=sum(ms,'valueAdded');
  return {
    ms:ms, n:ms.length, rev:rev, cost:cost, profit:pt, net:pn,
    assets:num(last.assets), liab:num(last.liab), avgEquity:eqAvg, headAvg:hcAvg,
    cashIn:cashIn, rd:rdsp, va:va,
    gm:rev?(rev-cost)/rev:0,
    dr:num(last.assets)?num(last.liab)/num(last.assets):0,
    roe:eqAvg?pn/eqAvg:0,
    rdI:rev?rdsp/rev:0,
    lp:hcAvg?va/hcAvg:0,
    cashR:rev?cashIn/rev:0,
    nm:rev?pn/rev:0,
    exr:rev?(sum(ms,'sellExp')+sum(ms,'admExp')+sum(ms,'finExp'))/rev:0
  };
}
function yearCash(y){
  var fs=DB.flows.filter(function(f){return String(f.date||'').slice(0,4)===String(y);});
  function g(a){
    var i=0,o=0;
    fs.forEach(function(f){ if(f.act===a){ i+=num(f.inflow); o+=num(f.outflow);} });
    return {i:i,o:o,net:i-o};
  }
  var op=g('经营'), inv=g('投资'), fin=g('筹资');
  return {op:op.net,inv:inv.net,fin:fin.net,net:op.net+inv.net+fin.net,opIn:op.i,opOut:op.o};
}
function agingRate(d){
  if(d<=365) return 0.05;
  var y=d/365;
  if(y<=2) return 0.10;
  if(y<=3) return 0.30;
  if(y<=4) return 0.50;
  if(y<=5) return 0.80;
  return 1.00;
}
function agingBucket(d){
  if(d<=30) return '30天内';
  if(d<=90) return '31-90天';
  if(d<=180) return '91-180天';
  if(d<=365) return '181-365天';
  var y=d/365;
  if(y<=2) return '1-2年';
  if(y<=3) return '2-3年';
  return '3年以上';
}
var AGING=['30天内','31-90天','91-180天','181-365天','1-2年','2-3年','3年以上'];
function arRows(){
  var td=today();
  return DB.receivables.map(function(r){
    var bal=num(r.amount)-num(r.received);
    var d=r.invoice?days(r.invoice,td):0;
    var rate=agingRate(d);
    return {
      id:r.id, customer:r.customer, project:r.project, invoice:r.invoice,
      amount:num(r.amount), received:num(r.received), bal:bal, days:d,
      bucket:agingBucket(d), rate:rate, provision:bal*rate, net:bal-bal*rate
    };
  });
}
function arSummary(){
  var rows=arRows();
  var bal=0,prov=0,over=0;
  rows.forEach(function(r){ bal+=r.bal; prov+=r.provision; if(r.days>180) over+=r.bal; });
  return {rows:rows,bal:bal,prov:prov,net:bal-prov,over:over};
}
function budgetRows(){
  return DB.budgets.map(function(b){
    var led=0;
    DB.expenses.forEach(function(e){ if(e.cat===b.subject) led+=num(e.amount); });
    if(b.subject==='研发费用') led+=rdTotal().total;
    var act=led+num(b.actual);
    return {b:b,ledger:led,act:act,rate:b.budget?act/num(b.budget):0,left:num(b.budget)-act};
  });
}
function rdTotal(){
  var t={labor:0,investment:0,depreciation:0,outsourced:0,other:0,total:0};
  DB.rd.forEach(function(r){
    var s=num(r.labor)+num(r.investment)+num(r.depreciation)+num(r.outsourced)+num(r.other);
    r._total=s;
    t.labor+=num(r.labor);t.investment+=num(r.investment);t.depreciation+=num(r.depreciation);
    t.outsourced+=num(r.outsourced);t.other+=num(r.other);t.total+=s;
  });
  return t;
}
function expenseAgg(){
  var byCat={},byDept={},total=0,pending=0,pendingN=0,paid=0;
  DB.expenses.forEach(function(e){
    var a=num(e.amount);
    total+=a;
    byCat[e.cat]=(byCat[e.cat]||0)+a;
    byDept[e.dept]=(byDept[e.dept]||0)+a;
    if(e.status==='待审批'){pending+=a;pendingN++;}
    if(e.status==='已支付'){paid+=a;}
  });
  return {byCat:byCat,byDept:byDept,total:total,pending:pending,pendingN:pendingN,paid:paid,n:DB.expenses.length};
}

/* 图表 */
function axisMax(max){
  if(max<=0) return 10;
  var exp=Math.floor(Math.log10(max));
  var base=Math.pow(10,exp);
  var c=[1,1.5,2,2.5,3,4,5,6,8,10];
  for(var i=0;i<c.length;i++){ var v=c[i]*base; if(v>=max*1.05) return v; }
  return 10*base;
}
function fmtAxis(v){
  if(Math.abs(v)>=1000) return fm0(v);
  if(Math.abs(v)>=10) return fm(v,0);
  return fm(v,1);
}
function legend(series){
  return '<div class="legend">'+series.map(function(s){
    return '<span><b style="background:'+(s.color||COLOR.blue)+'"></b>'+esc(s.name)+'</span>';
  }).join('')+'</div>';
}
function chartBars(labels,series,opt){
  opt=opt||{};
  var W=780,H=opt.height||250,PL=56,PR=10,PT=14,PB=30;
  var iw=W-PL-PR, ih=H-PT-PB;
  var vmax=0,vmin=0;
  series.forEach(function(s){ s.data.forEach(function(v){ v=num(v); if(v>vmax)vmax=v; if(v<vmin)vmin=v; }); });
  var top=axisMax(vmax||1), bot=vmin<0?-axisMax(-vmin):0;
  function Y(v){ return PT+ih*(top-v)/(top-bot); }
  var n=labels.length||1, gw=iw/n;
  var bw=Math.min(28, gw*0.66/Math.max(series.length,1));
  var g='';
  for(var i=0;i<=4;i++){
    var val=bot+(top-bot)*i/4, yy=Y(val);
    g+='<line x1="'+PL+'" x2="'+(W-PR)+'" y1="'+yy.toFixed(1)+'" y2="'+yy.toFixed(1)+'" stroke="#eef2f7"/>'+
       '<text x="'+(PL-8)+'" y="'+(yy+4).toFixed(1)+'" fill="#94a3b8" font-size="11" text-anchor="end">'+fmtAxis(val)+'</text>';
  }
  var bars='';
  series.forEach(function(s,si){
    s.data.forEach(function(v,i){
      v=num(v);
      var x=PL+gw*i+gw/2-(bw*series.length)/2+bw*si;
      var y0=Y(0), y1=Y(v);
      var h=Math.abs(y1-y0);
      bars+='<rect x="'+x.toFixed(1)+'" y="'+Math.min(y0,y1).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+Math.max(h,0.6).toFixed(1)+'" rx="2" fill="'+(s.color||COLOR.blue)+'"><title>'+esc(labels[i]+' '+s.name+' '+fm(v,2))+'</title></rect>';
    });
  });
  var xl=labels.map(function(l,i){
    return '<text x="'+(PL+gw*i+gw/2).toFixed(1)+'" y="'+(H-10)+'" fill="#94a3b8" font-size="11" text-anchor="middle">'+esc(l)+'</text>';
  }).join('');
  var svg='<svg viewBox="0 0 '+W+' '+H+'" width="100%" style="height:auto;display:block">'+g+
    '<line x1="'+PL+'" x2="'+(W-PR)+'" y1="'+Y(0).toFixed(1)+'" y2="'+Y(0).toFixed(1)+'" stroke="#cbd5e1"/>'+
    bars+xl+'</svg>';
  return svg+legend(series);
}
function chartLine(labels,series,opt){
  opt=opt||{};
  var W=780,H=opt.height||250,PL=56,PR=14,PT=14,PB=30;
  var iw=W-PL-PR, ih=H-PT-PB;
  var vmax=0,vmin=0;
  series.forEach(function(s){ s.data.forEach(function(v){ v=num(v); if(v>vmax)vmax=v; if(v<vmin)vmin=v; }); });
  var top=opt.pct?axisMax(vmax||0.1):axisMax(vmax||1), bot=vmin<0?-axisMax(-vmin):0;
  function Y(v){ return PT+ih*(top-v)/(top-bot); }
  var n=labels.length;
  var step=(n>1)?iw/(n-1):0;
  function X(i){ return PL+step*i; }
  var g='';
  for(var k=0;k<=4;k++){
    var val=bot+(top-bot)*k/4, yy=Y(val);
    g+='<line x1="'+PL+'" x2="'+(W-PR)+'" y1="'+yy.toFixed(1)+'" y2="'+yy.toFixed(1)+'" stroke="#eef2f7"/>'+
       '<text x="'+(PL-8)+'" y="'+(yy+4).toFixed(1)+'" fill="#94a3b8" font-size="11" text-anchor="end">'+(opt.pct?pc(val,0):fmtAxis(val))+'</text>';
  }
  var lines='';
  series.forEach(function(s){
    var d='';
    s.data.forEach(function(v,i){ d+=(i?' L':'M')+X(i).toFixed(1)+' '+Y(num(v)).toFixed(1); });
    lines+='<path d="'+d+'" fill="none" stroke="'+(s.color||COLOR.blue)+'" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>';
    s.data.forEach(function(v,i){
      lines+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(num(v)).toFixed(1)+'" r="2.6" fill="#fff" stroke="'+(s.color||COLOR.blue)+'" stroke-width="1.6"><title>'+esc(labels[i]+' '+s.name+' '+(opt.pct?pc(num(v),2):fm(num(v),2)))+'</title></circle>';
    });
  });
  var xl=labels.map(function(l,i){
    return '<text x="'+X(i).toFixed(1)+'" y="'+(H-10)+'" fill="#94a3b8" font-size="11" text-anchor="middle">'+esc(l)+'</text>';
  }).join('');
  var svg='<svg viewBox="0 0 '+W+' '+H+'" width="100%" style="height:auto;display:block">'+g+
    '<line x1="'+PL+'" x2="'+(W-PR)+'" y1="'+Y(0).toFixed(1)+'" y2="'+Y(0).toFixed(1)+'" stroke="#cbd5e1"/>'+
    lines+xl+'</svg>';
  return svg+legend(series);
}
function stackBar(items){
  var tot=0;
  items.forEach(function(it){ tot+=it.val; });
  if(tot<=0) return '<div class="empty">暂无数据</div>';
  var html='<div class="stack">';
  items.forEach(function(it){
    html+='<i style="width:'+(it.val/tot*100).toFixed(2)+'%;background:'+it.color+'" title="'+esc(it.label+' '+fm(it.val,2))+'"></i>';
  });
  html+='</div><div class="legend">';
  items.forEach(function(it){
    html+='<span><b style="background:'+it.color+'"></b>'+esc(it.label)+' '+fm(it.val,2)+'（'+pc(it.val/tot,1)+'）</span>';
  });
  return html+'</div>';
}

/* =========================================================
   4. 通用 UI 片段
   ========================================================= */
function inp(path,v,o){
  o=o||{};
  var cls='cell'+(o.txt?' txt':'');
  if(o.type==='date') return '<input class="'+cls+'" type="date" data-path="'+path+'" value="'+esc(v||'')+'" style="min-width:118px">';
  if(o.type==='text') return '<input class="'+cls+'" type="text" data-path="'+path+'" value="'+esc(v)+'" style="min-width:'+(o.w||88)+'px">';
  var val=(v===''||v===null||v===undefined)?'':Number(v);
  return '<input class="'+cls+'" type="number" step="'+(o.step||'0.01')+'" data-path="'+path+'" value="'+val+'" style="width:'+(o.w||80)+'px">';
}
function selInp(path,v,opts,o){
  o=o||{};
  return '<select class="cell-sel" data-path="'+path+'"'+(o.w?' style="min-width:'+o.w+'px"':'')+'>'+
    opts.map(function(x){return '<option value="'+esc(x)+'"'+(x===v?' selected':'')+'>'+esc(x)+'</option>';}).join('')+'</select>';
}
function selKV(path,v,opts,o){
  o=o||{};
  return '<select class="cell-sel" data-path="'+path+'"'+(o.w?' style="min-width:'+o.w+'px"':'')+'>'+
    opts.map(function(x){return '<option value="'+esc(x[0])+'"'+(String(x[0])===String(v)?' selected':'')+'>'+esc(x[1])+'</option>';}).join('')+'</select>';
}
function kpi(lab,val,deltaHTML,foot){
  return '<div class="kpi"><div class="lab">'+esc(lab)+'</div><div class="val">'+val+'</div>'+
    '<div class="foot">'+(deltaHTML||'')+(foot?' <span style="color:#8b98a6">'+esc(foot)+'</span>':'')+'</div></div>';
}
function delta(cur,prev){
  if(!prev) return '<span class="neutral">—</span>';
  var d=(cur-prev)/Math.abs(prev);
  var cls=d>0.0001?'up':(d<-0.0001?'down':'neutral');
  return '<span class="'+cls+'">'+(d>0?'▲':(d<0?'▼':''))+Math.abs(d*100).toFixed(1)+'%</span>';
}
function deltaPP(cur,prev,invert){
  var d=(cur-prev)*100;
  var good=invert?(d<0):(d>0);
  var cls=Math.abs(d)<0.005?'neutral':(good?'up':'down');
  return '<span class="'+cls+'">'+(d>0?'▲':(d<0?'▼':''))+Math.abs(d).toFixed(2)+'pp</span>';
}
function badge(text,kind){ return '<span class="badge b-'+kind+'">'+esc(text)+'</span>'; }
function passBadge(ok){ return ok?badge('达标','green'):badge('未达标','red'); }
