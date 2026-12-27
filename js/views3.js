/* =========================================================
   14. 视图：数据管理
   ========================================================= */
function viewData(){
  var m=DB.meta, t=m.targets;
  var years=[];
  DB.months.forEach(function(x){var y=String(x.ym||'').slice(0,4);if(y&&years.indexOf(y)<0)years.push(y);});
  var rel=[
    ['经营指标','营业收入、成本、利润、资产、负债 → 驾驶舱一利五率、运营分析同比与盈亏平衡'],
    ['预算台账','人工、外协、材料等手工实绩；差旅等费用取报销台账；研发费用取研发归集'],
    ['费用报销','台账按类别、部门汇总，待审批金额在驾驶舱提示'],
    ['应收账款','开票日期算账龄 → 按政策计提坏账 → 影响净利润与应收净值'],
    ['现金流','经营／投资／筹资三类归集 → 期末现金与安全线比较'],
    ['研发投入','五类费用归集 → 研发强度、加计扣除与节税测算'],
    ['税务测算','增值税按销售额分档；所得税按利润±调整；个税按累计预扣']
  ];
  return '<div class="grid g2" style="margin-bottom:13px">'+
    '<div class="card"><h3>基础参数</h3><div class="form">'+
      '<div class="fld"><label>企业名称</label><input type="text" data-path="meta.company" value="'+esc(m.company||'')+'"></div>'+
      '<div class="fld"><label>所属行业</label><input type="text" data-path="meta.industry" value="'+esc(m.industry||'')+'"></div>'+
      '<div class="fld"><label>基准职工人数（人）</label><input type="number" step="1" data-path="meta.headcount" value="'+Number(m.headcount||0)+'"></div>'+
      '<div class="fld"><label>现金安全线（万元）</label><input type="number" step="1" data-path="meta.cashFloor" value="'+Number(m.cashFloor||0)+'"></div>'+
      '<div class="fld"><label>期初现金余额（万元）</label><input type="number" step="1" data-path="meta.cashOpen" value="'+Number(m.cashOpen||0)+'"></div>'+
    '</div></div>'+
    '<div class="card"><h3>考核目标值</h3><div class="form">'+
      '<div class="fld"><label>利润总额（万元）</label><input type="number" step="1" data-path="meta.targets.profit" value="'+Number(t.profit)+'"></div>'+
      '<div class="fld"><label>资产负债率（%）</label><input type="number" step="0.1" data-path="meta.targets.debtRatio" value="'+Number(t.debtRatio)+'"></div>'+
      '<div class="fld"><label>净资产收益率（%）</label><input type="number" step="0.1" data-path="meta.targets.roe" value="'+Number(t.roe)+'"></div>'+
      '<div class="fld"><label>研发投入强度（%）</label><input type="number" step="0.1" data-path="meta.targets.rdIntensity" value="'+Number(t.rdIntensity)+'"></div>'+
      '<div class="fld"><label>全员劳动生产率（万元/人）</label><input type="number" step="0.1" data-path="meta.targets.productivity" value="'+Number(t.productivity)+'"></div>'+
      '<div class="fld"><label>营业收现率（%）</label><input type="number" step="0.1" data-path="meta.targets.cashRate" value="'+Number(t.cashRate)+'"></div>'+
    '</div><div class="note">目标值只影响驾驶舱的“达标／未达标”判定与预览预警，不改变账面数据。</div></div>'+
    '</div>'+
    '<div class="card" style="margin-bottom:13px"><h3>数据备份与恢复</h3>'+
      '<div class="row"><button class="btn pri" data-act="backup">导出备份 JSON</button>'+
      '<button class="btn" data-act="import">导入备份 JSON</button>'+
      '<button class="btn danger" data-act="reset">恢复示例数据</button>'+
      '<span style="font-size:12px;color:#6b7b8d">数据保存在当前浏览器本地，换设备或清缓存前请先导出备份。</span></div>'+
      '<div class="note">备份文件包含全部台账与参数，可复制到其他电脑导入恢复；导入会覆盖当前全部数据。</div></div>'+
    '<div class="card" style="margin-bottom:13px"><h3>分表导出 <span class="tag">CSV·可用 Excel 打开</span></h3><div class="row">'+
      '<button class="btn sm" data-act="csv" data-kind="ind">经营指标</button>'+
      '<button class="btn sm" data-act="csv" data-kind="budget">预算执行</button>'+
      '<button class="btn sm" data-act="csv" data-kind="exp">费用报销</button>'+
      '<button class="btn sm" data-act="csv" data-kind="ar">应收账款账龄表</button>'+
      '<button class="btn sm" data-act="csv" data-kind="cash">现金流明细</button>'+
      '<button class="btn sm" data-act="csv" data-kind="rd">研发投入</button>'+
    '</div></div>'+
    '<div class="card"><h3>模块数据关系</h3><div class="tw" style="max-height:none"><table><thead><tr><th class="l">模块</th><th class="l">取数与去向</th></tr></thead><tbody>'+
      rel.map(function(r){return '<tr><td class="l" style="font-weight:600">'+r[0]+'</td><td class="l" style="white-space:normal;color:#54687d">'+r[1]+'</td></tr>';}).join('')+
    '</tbody></table></div></div>';
}

/* =========================================================
   15. 导航与主渲染
   ========================================================= */
var NAV=[
  {k:'dash',t:'经营驾驶舱'},
  {k:'ind',t:'经营指标'},
  {k:'budget',t:'预算执行'},
  {k:'exp',t:'费用报销'},
  {k:'ar',t:'应收账款'},
  {k:'cash',t:'现金流'},
  {k:'rd',t:'研发投入'},
  {k:'ops',t:'运营分析'},
  {k:'tax',t:'税务测算'},
  {k:'data',t:'数据管理'}
];
var VIEWS={dash:viewDash,ind:viewInd,budget:viewBudget,exp:viewExp,ar:viewAR,cash:viewCash,rd:viewRD,ops:viewOps,tax:viewTax,data:viewData};
var SUBS={
  dash:'面向管理层的经营总览：一利五率、预警与趋势',
  ind:'月度基础数据录入，比率自动计算（万元）',
  budget:'预算总额、台账归集与执行率监控',
  exp:'费用报销台账与类别、部门汇总',
  ar:'账龄、坏账计提与清收提醒',
  cash:'经营、投资、筹资三类现金流与安全线',
  rd:'研发项目归集、强度与加计扣除测算',
  ops:'同比增长、成本结构、盈亏平衡与结论',
  tax:'增值税、企业所得税与个税测算',
  data:'参数、备份恢复与分表导出'
};

function render(){
  var nav=NAV.map(function(n){
    return '<div class="nav-item'+(CUR===n.k?' on':'')+'" data-nav="'+n.k+'"><span class="dot"></span><b>'+n.t+'</b></div>';
  }).join('');
  $('#nav').innerHTML=nav;
  var item=null;
  NAV.forEach(function(n){ if(n.k===CUR) item=n; });
  $('#pageTitle').textContent=item?item.t:'经营驾驶舱';
  $('#pageSub').textContent=SUBS[CUR]||'';
  var ys={};
  DB.months.forEach(function(m){var y=String(m.ym||'').slice(0,4);if(y)ys[y]=1;});
  var list=Object.keys(ys).sort();
  if(!list.length) list=[String(DB.meta.viewYear)];
  $('#yearSel').innerHTML=list.map(function(y){
    return '<option value="'+y+'"'+(String(DB.meta.viewYear)===y?' selected':'')+'>'+y+' 年</option>';
  }).join('');
  var fn=VIEWS[CUR]||viewDash;
  $('#view').innerHTML=fn();
}

/* =========================================================
   16. 交互：输入绑定 / 按钮 / 新增删除
   ========================================================= */
function getPath(path){
  var parts=path.split('.'), node=DB;
  for(var i=0;i<parts.length;i++){
    if(node==null) return undefined;
    node=node[parts[i]];
  }
  return node;
}
function setPath(path,val){
  var parts=path.split('.'), node=DB;
  for(var i=0;i<parts.length-1;i++){
    var k=parts[i];
    if(node[k]==null) node[k]={};
    node=node[k];
  }
  node[parts[parts.length-1]]=val;
}
function writeInput(el){
  var path=el.getAttribute('data-path');
  if(!path) return;
  var val;
  if(el.tagName==='SELECT'){ val=el.value; }
  else if(el.type==='number'){ val=el.value===''?'':num(el.value); }
  else { val=el.value; }
  setPath(path,val);
  save();
  return val;
}

function addRow(kind){
  if(kind==='exp'){
    DB.expenses.push({id:uid(),date:today(),dept:'综合部',cat:'差旅费',memo:'新增报销',amount:0,applicant:'',status:'待审批'});
  }else if(kind==='ar'){
    DB.receivables.push({id:uid(),customer:'新客户',project:'',invoice:today(),amount:0,received:0});
  }else if(kind==='flow'){
    DB.flows.push({id:uid(),date:today(),act:'经营',item:'',inflow:0,outflow:0});
  }else if(kind==='rd'){
    DB.rd.push({id:uid(),project:'新研发项目',period:DB.meta.viewYear+'年度',labor:0,investment:0,depreciation:0,outsourced:0,other:0});
  }else if(kind==='budget'){
    DB.budgets.push({id:uid(),subject:'新科目',dept:'综合部',budget:0,actual:0});
  }else if(kind==='month'){
    var y=DB.meta.viewYear;
    var ms=monthsOf(y);
    var last=ms.length?ms[ms.length-1]:null;
    var next=last?Number(last.ym.slice(5))+1:1;
    if(next>12){ y=Number(y)+1; next=1; }
    DB.months.push({ym:y+'-'+pad2(next),revenue:0,cost:0,sellExp:0,admExp:0,finExp:0,profitTotal:0,profitNet:0,assets:last?last.assets:0,liab:last?last.liab:0,equity:0,opCashIn:0,valueAdded:0,rdSpend:0,headcount:last?last.headcount:DB.meta.headcount});
  }
  save();
}

function download(name,text,type){
  var blob=new Blob([text],{type:type||'text/plain;charset=utf-8'});
  var a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=name;
  document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); document.body.removeChild(a); },1000);
}
function csvCell(v){
  var s=String(v==null?'':v);
  if(/[",\n]/.test(s)) return '"'+s.replace(/"/g,'""')+'"';
  return s;
}
function exportCSV(kind){
  var head=[],rows=[];
  if(kind==='ind'){
    head=['月份','营业收入','营业成本','销售费用','管理费用','财务费用','利润总额','净利润','资产总额','负债总额','销售收现','增加值','研发投入','人数','毛利率','费用率','净利率','负债率','收现率','研发强度','劳产率'];
    monthsOf(DB.meta.viewYear).forEach(function(m){
      var c=computed(m);
      rows.push([m.ym,m.revenue,m.cost,m.sellExp,m.admExp,m.finExp,m.profitTotal,m.profitNet,m.assets,m.liab,m.opCashIn,m.valueAdded,m.rdSpend,m.headcount,pc(c.gm,2),pc(c.exr,2),pc(c.nm,2),pc(c.dr,2),pc(c.cashr,2),pc(c.rd,2),fm(c.lp,2)]);
    });
  }else if(kind==='budget'){
    head=['预算科目','责任部门','预算金额','台账归集','手工补录','已执行','执行率','剩余','状态'];
    budgetRows().forEach(function(r){
      rows.push([r.b.subject,r.b.dept,r.b.budget,fm(r.ledger,2),r.b.actual,fm(r.act,2),pc(r.rate,1),fm(r.left,2),r.rate>1?'超支':(r.rate>0.9?'临界':'正常')]);
    });
  }else if(kind==='exp'){
    head=['日期','部门','类别','事由','报销人','金额(万元)','状态'];
    DB.expenses.forEach(function(e){ rows.push([e.date,e.dept,e.cat,e.memo,e.applicant,e.amount,e.status]); });
  }else if(kind==='ar'){
    head=['客户','项目','开票日期','开票金额','已回款','未收余额','账龄(天)','账龄区间','计提比例','坏账准备','净值'];
    arRows().forEach(function(r){ rows.push([r.customer,r.project,r.invoice,r.amount,r.received,fm(r.bal,2),r.days,r.bucket,pc(r.rate,0),fm(r.provision,2),fm(r.net,2)]); });
  }else if(kind==='cash'){
    head=['日期','类别','项目','流入','流出','净额'];
    DB.flows.forEach(function(f){ rows.push([f.date,f.act,f.item,f.inflow,f.outflow,num(f.inflow)-num(f.outflow)]); });
  }else if(kind==='rd'){
    head=['研发项目','期间','人员人工','直接投入','折旧摊销','委外研发','其他','合计'];
    rdTotal();
    DB.rd.forEach(function(r){ rows.push([r.project,r.period,r.labor,r.investment,r.depreciation,r.outsourced,r.other,r._total]); });
  }
  var names={ind:'经营指标',budget:'预算执行',exp:'费用报销',ar:'应收账款账龄表',cash:'现金流明细',rd:'研发投入'};
  var txt='\ufeff'+head.map(csvCell).join(',')+'\n'+rows.map(function(r){return r.map(csvCell).join(',');}).join('\r\n')+'\n';
  download((names[kind]||'导出')+'.csv',txt,'text/csv;charset=utf-8');
}

function bind(){
  document.addEventListener('change',function(e){
    var t=e.target;
    if(t.getAttribute && t.getAttribute('data-path')){
      writeInput(t); render();
    }
    if(t.id==='yearSel'){ DB.meta.viewYear=Number(t.value); save(); render(); }
  });
  document.addEventListener('input',function(e){
    var t=e.target;
    if(t.getAttribute && t.getAttribute('data-path')){ writeInput(t); }
  });
  document.addEventListener('click',function(e){
    var nav=e.target.closest?e.target.closest('[data-nav]'):null;
    if(nav){ CUR=nav.getAttribute('data-nav'); render(); window.scrollTo(0,0); return; }
    var btn=e.target.closest?e.target.closest('[data-act]'):null;
    if(!btn) return;
    var act=btn.getAttribute('data-act');
    if(act==='backup'){
      download('财务工作平台备份_'+today()+'.json',JSON.stringify(DB,null,2),'application/json');
    }else if(act==='import'){
      var f=$('#importFile'); if(f) f.click();
    }else if(act==='reset'){
      if(window.confirm('确定恢复示例数据？当前录入的数据将被覆盖。')){ DB=seedData(); save(); render(); }
    }else if(act==='csv'){
      exportCSV(btn.getAttribute('data-kind'));
    }else if(act==='exp-add'){ addRow('exp'); render(); }
    else if(act==='ar-add'){ addRow('ar'); render(); }
    else if(act==='flow-add'){ addRow('flow'); render(); }
    else if(act==='rd-add'){ addRow('rd'); render(); }
    else if(act==='budget-add'){ addRow('budget'); render(); }
    else if(act==='month-add'){ addRow('month'); render(); }
    else if(act==='ar-csv'){ exportCSV('ar'); }
    else if(act==='exp-del'){ delById('expenses',btn.getAttribute('data-id')); }
    else if(act==='ar-del'){ delById('receivables',btn.getAttribute('data-id')); }
    else if(act==='flow-del'){ delById('flows',btn.getAttribute('data-id')); }
    else if(act==='rd-del'){ delById('rd',btn.getAttribute('data-id')); }
    else if(act==='budget-del'){ delById('budgets',btn.getAttribute('data-id')); }
  });
  var fi=$('#importFile');
  if(fi){
    fi.addEventListener('change',function(){
      var f=fi.files&&fi.files[0];
      if(!f) return;
      var rd=new FileReader();
      rd.onload=function(){
        try{
          var d=JSON.parse(rd.result);
          if(!d||!d.months) throw new Error('bad');
          DB=d;
          if(!DB.meta) DB.meta={};
          if(!DB.meta.targets) DB.meta.targets={profit:380,debtRatio:65,roe:6,rdIntensity:4,productivity:16,cashRate:95};
          save(); render();
          window.alert('导入成功。');
        }catch(err){ window.alert('文件格式不正确，请选择本平台导出的备份 JSON。'); }
      };
      rd.readAsText(f,'utf-8');
      fi.value='';
    });
  }
}
function delById(list,id){
  DB[list]=DB[list].filter(function(x){return x.id!==id;});
  save(); render();
}

/* =========================================================
   17. 启动
   ========================================================= */
if(!storageOK){
  setTimeout(function(){
    var d=document.createElement('div');
    d.className='warnbox';
    d.style.margin='12px 22px 0';
    d.innerHTML='当前浏览器禁用了本地存储，数据只能临时保存在本次打开期间。请导出备份，或换用普通浏览器窗口打开。';
    document.querySelector('main').insertBefore(d,document.querySelector('#view'));
  },0);
}
render();
bind();
