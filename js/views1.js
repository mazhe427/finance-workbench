/* =========================================================
   5. 视图：经营驾驶舱
   ========================================================= */
function viewDash(){
  var y=DB.meta.viewYear;
  var cur=yearMetrics(y), prev=yearMetrics(y-1);
  var cash=yearCash(y);
  var ar=arSummary();
  var br=budgetRows();
  var over=br.filter(function(r){return r.rate>1;});
  var near=br.filter(function(r){return r.rate>0.9&&r.rate<=1;});
  var t=DB.meta.targets;
  var kpis=[
    {lab:'利润总额',v:fm(cur.profit,2),u:'万元',ok:cur.profit>=t.profit,d:delta(cur.profit,prev.profit),foot:'目标 '+fm0(t.profit)+' 万元'},
    {lab:'资产负债率',v:pc(cur.dr,2),u:'',ok:cur.dr<=t.debtRatio/100,d:deltaPP(cur.dr,prev.dr,true),foot:'控制线 '+t.debtRatio+'%'},
    {lab:'净资产收益率',v:pc(cur.roe,2),u:'',ok:cur.roe>=t.roe/100,d:deltaPP(cur.roe,prev.roe),foot:'目标 '+t.roe+'%'},
    {lab:'研发投入强度',v:pc(cur.rdI,2),u:'',ok:cur.rdI>=t.rdIntensity/100,d:deltaPP(cur.rdI,prev.rdI),foot:'目标 '+t.rdIntensity+'%'},
    {lab:'全员劳动生产率',v:fm(cur.lp,2),u:'万元/人',ok:cur.lp>=t.productivity,d:delta(cur.lp,prev.lp),foot:'目标 '+t.productivity+' 万元/人'},
    {lab:'营业收现率',v:pc(cur.cashR,2),u:'',ok:cur.cashR>=t.cashRate/100,d:deltaPP(cur.cashR,prev.cashR),foot:'目标 '+t.cashRate+'%'}
  ];

  // 预警
  var alerts=[];
  if(cur.profit<t.profit) alerts.push({k:'red',t:'利润总额 '+fm(cur.profit,2)+' 万元，低于年度目标 '+fm0(t.profit)+' 万元，缺口 '+fm(t.profit-cur.profit,2)+' 万元。'});
  if(cur.dr>t.debtRatio/100) alerts.push({k:'red',t:'资产负债率 '+pc(cur.dr,2)+' 已超过控制线 '+t.debtRatio+'%，注意负债规模与新增投资节奏。'});
  if(cur.cashR<t.cashRate/100) alerts.push({k:'amber',t:'营业收现率 '+pc(cur.cashR,2)+' 低于目标 '+t.cashRate+'%，回款偏慢，需盯应收账款清收。'});
  if(ar.over>0) alerts.push({k:'amber',t:'账龄超过 180 天的应收余额 '+fm(ar.over,2)+' 万元，建议列入专项清收名单。'});
  if(cash.net<0) alerts.push({k:'red',t:'本年现金净流入为负（'+fm(cash.net,2)+' 万元），需关注资金链。'});
  br.forEach(function(r){
    if(r.rate>1) alerts.push({k:'red',t:'预算「'+r.b.subject+'」已执行 '+fm(r.act,2)+' 万元，超出预算 '+fm(r.act-num(r.b.budget),2)+' 万元（'+pc(r.rate,1)+'）。'});
  });
  if(near.length) alerts.push({k:'amber',t:'预算执行率已超 90% 的科目 '+near.length+' 个：'+near.map(function(r){return r.b.subject;}).join('、')+'。'});
  if(ar.prov>0 && ar.bal>0) alerts.push({k:'blue',t:'按账龄政策应计提坏账准备 '+fm(ar.prov,2)+' 万元，应收净值 '+fm(ar.net,2)+' 万元（计提率 '+pc(ar.prov/ar.bal,1)+'）。'});
  if(!alerts.length) alerts.push({k:'green',t:'当前各项指标均在目标范围内，无预警事项。'});

  var ms=cur.ms;
  var labs=ms.map(function(m){return m.ym.slice(5)+'月';});
  var revS=ms.map(function(m){return m.revenue;});
  var costS=ms.map(function(m){return m.cost;});
  var gmS=ms.map(function(m){return computed(m).gm;});
  var exS=ms.map(function(m){return computed(m).exr;});
  var cashS=ms.map(function(m){
    var s=0;
    DB.flows.forEach(function(f){ if(ymOf(f.date)===m.ym && f.act==='经营'){ s+=num(f.inflow)-num(f.outflow); } });
    return s;
  });

  var done=ms.length;
  var revFull=cur.rev/ Math.max(done,1) * 12;

  return '<div class="grid g6" style="margin-bottom:13px">'+kpis.map(function(k){
      return '<div class="kpi"><div class="lab">'+esc(k.lab)+'</div><div class="val">'+k.v+(k.u?'<small>'+k.u+'</small>':'')+'</div>'+
        '<div class="foot">'+k.d+' '+passBadge(k.ok)+'</div><div class="foot" style="margin-top:2px">'+esc(k.foot)+'</div></div>';
    }).join('')+'</div>'+

    '<div class="grid g23" style="margin-bottom:13px">'+
      '<div class="card"><h3>收入与成本 <span class="tag">'+y+' 年逐月（万元）</span></h3>'+chartBars(labs,[
          {name:'营业收入',color:COLOR.blue,data:revS},
          {name:'营业成本',color:COLOR.gray,data:costS}
        ],{height:250})+'</div>'+
      '<div class="card"><h3>经营预警 <span class="tag">共 '+alerts.length+' 条</span></h3>'+alerts.map(function(a){
        return '<div class="alert a-'+a.k+'"><i>'+({red:'!',amber:'!',blue:'i',green:'✓'}[a.k])+'</i><span>'+esc(a.t)+'</span></div>';
      }).join('')+'</div>'+
    '</div>'+

    '<div class="grid g2" style="margin-bottom:13px">'+
      '<div class="card"><h3>毛利率与期间费用率 <span class="tag">%</span></h3>'+chartLine(labs,[
          {name:'毛利率',color:COLOR.green,data:gmS},
          {name:'期间费用率',color:COLOR.amber,data:exS}
        ],{height:230,pct:true})+'</div>'+
      '<div class="card"><h3>经营现金净额 <span class="tag">万元</span></h3>'+chartBars(labs,[
          {name:'经营现金净额',color:COLOR.teal,data:cashS}
        ],{height:230})+'</div>'+
    '</div>'+

    '<div class="grid g4">'+
      '<div class="card"><h3>年度进度</h3>'+[
        ['年度收入',fm(cur.rev,2)+' 万元'],
        ['月度均值',fm(cur.n?cur.rev/cur.n:0,2)+' 万元'],
        ['简单年化',fm(revFull,0)+' 万元'],
        ['已入账月数',cur.n+' / 12']
      ].map(function(x){return '<div class="res" style="margin-top:8px"><div class="line"><span>'+x[0]+'</span><b>'+x[1]+'</b></div></div>';}).join('')+'</div>'+
      '<div class="card"><h3>现金与应收</h3>'+[
        ['期初现金',fm(num(DB.meta.cashOpen),2)+' 万元'],
        ['经营净额',fm(cash.op,2)+' 万元'],
        ['投资净额',fm(cash.inv,2)+' 万元'],
        ['筹资净额',fm(cash.fin,2)+' 万元'],
        ['应收余额',fm(ar.bal,2)+' 万元'],
        ['坏账准备',fm(ar.prov,2)+' 万元']
      ].map(function(x){return '<div class="res" style="margin-top:6px"><div class="line"><span>'+x[0]+'</span><b>'+x[1]+'</b></div></div>';}).join('')+'</div>'+
      '<div class="card"><h3>成本费用结构</h3>'+stackBar([
        {label:'人工成本',val:num(DB.budgets[0].actual),color:COLOR.blue},
        {label:'外协服务',val:num(DB.budgets[1].actual),color:COLOR.green},
        {label:'原材料',val:num(DB.budgets[2].actual),color:COLOR.amber},
        {label:'期间费用台账',val:expenseAgg().total,color:COLOR.purple}
      ])+'</div>'+
      '<div class="card"><h3>台账概况</h3>'+[
        ['费用报销',expenseAgg().n+' 笔'],
        ['待审批金额',fm(expenseAgg().pending,2)+' 万元'],
        ['应收客户',ar.rows.length+' 家'],
        ['预算科目',br.length+' 个'],
        ['超预算科目',over.length+' 个']
      ].map(function(x){return '<div class="res" style="margin-top:6px"><div class="line"><span>'+x[0]+'</span><b>'+x[1]+'</b></div></div>';}).join('')+'</div>'+
    '</div>';
}

/* =========================================================
   6. 视图：经营指标（口径与测算）
   ========================================================= */
function viewInd(){
  var y=DB.meta.viewYear;
  var ms=monthsOf(y);
  var rows=ms.map(function(m){
    var c=computed(m);
    var i=DB.months.indexOf(m);
    return '<tr>'+
      '<td class="l"><input class="cell txt" type="text" data-path="months.'+i+'.ym" value="'+esc(m.ym)+'" style="width:74px"></td>'+
      '<td>'+inp('months.'+i+'.revenue',m.revenue,{w:72})+'</td>'+
      '<td>'+inp('months.'+i+'.cost',m.cost,{w:72})+'</td>'+
      '<td>'+inp('months.'+i+'.sellExp',m.sellExp,{w:58})+'</td>'+
      '<td>'+inp('months.'+i+'.admExp',m.admExp,{w:58})+'</td>'+
      '<td>'+inp('months.'+i+'.finExp',m.finExp,{w:48})+'</td>'+
      '<td>'+inp('months.'+i+'.profitTotal',m.profitTotal,{w:64})+'</td>'+
      '<td>'+inp('months.'+i+'.profitNet',m.profitNet,{w:64})+'</td>'+
      '<td>'+inp('months.'+i+'.assets',m.assets,{w:68})+'</td>'+
      '<td>'+inp('months.'+i+'.liab',m.liab,{w:68})+'</td>'+
      '<td>'+inp('months.'+i+'.opCashIn',m.opCashIn,{w:68})+'</td>'+
      '<td>'+inp('months.'+i+'.valueAdded',m.valueAdded,{w:68})+'</td>'+
      '<td>'+inp('months.'+i+'.rdSpend',m.rdSpend,{w:58})+'</td>'+
      '<td>'+inp('months.'+i+'.headcount',m.headcount,{w:48})+'</td>'+
      '<td class="mono">'+pc(c.gm,1)+'</td>'+
      '<td class="mono">'+pc(c.exr,1)+'</td>'+
      '<td class="mono">'+pc(c.nm,1)+'</td>'+
      '<td class="mono">'+pc(c.dr,1)+'</td>'+
      '<td class="mono">'+pc(c.cashr,1)+'</td>'+
      '<td class="mono">'+pc(c.rd,1)+'</td>'+
      '<td class="mono">'+fm(c.lp,2)+'</td>'+
    '</tr>';
  }).join('');

  var sumRow='<tr class="sum"><td class="l">合计 / 均值</td>'+
    '<td>'+fm(sum(ms,'revenue'),1)+'</td><td>'+fm(sum(ms,'cost'),1)+'</td>'+
    '<td>'+fm(sum(ms,'sellExp'),1)+'</td><td>'+fm(sum(ms,'admExp'),1)+'</td><td>'+fm(sum(ms,'finExp'),1)+'</td>'+
    '<td>'+fm(sum(ms,'profitTotal'),1)+'</td><td>'+fm(sum(ms,'profitNet'),1)+'</td>'+
    '<td colspan="2" class="l" style="color:#8b98a6">期末余额见右列</td>'+
    '<td>'+fm(sum(ms,'opCashIn'),1)+'</td><td>'+fm(sum(ms,'valueAdded'),1)+'</td><td>'+fm(sum(ms,'rdSpend'),1)+'</td>'+
    '<td>'+fm0(ms.length?sum(ms,'headcount')/ms.length:0)+'</td>'+
    '<td colspan="7" class="l" style="color:#8b98a6">—</td></tr>';

  return '<div class="card" style="margin-bottom:13px"><h3>月度经营指标录入 <span class="tag">'+y+' 年 · 金额单位：万元</span>'+
      '<span class="right"><button class="btn sm pri" data-act="month-add">新增月份</button></span></h3>'+
    '<div style="margin-bottom:9px;color:#6b7b8d;font-size:12px">左侧单元格可直接修改，右侧比率列自动重算并保存。带 <b>*</b> 的列为“一利五率”取数基础。</div>'+
    '<div class="tw"><table><thead><tr>'+
      '<th class="l">月份</th><th>营业收入*</th><th>营业成本*</th><th>销售费用</th><th>管理费用</th><th>财务费用</th>'+
      '<th>利润总额*</th><th>净利润*</th><th>资产总额</th><th>负债总额</th><th>销售收现*</th><th>增加值*</th><th>研发投入*</th><th>人数*</th>'+
      '<th>毛利率</th><th>费用率</th><th>净利率</th><th>负债率</th><th>收现率</th><th>研发强度</th><th>劳产率</th>'+
    '</tr></thead><tbody>'+rows+sumRow+'</tbody></table></div>'+
    '<div class="note">'+
      '<b>口径说明：</b><br>'+
      '· 毛利率＝（营业收入－营业成本）／营业收入，营业成本不含期间费用；<br>'+
      '· 期间费用率＝（销售费用＋管理费用＋财务费用）／营业收入；<br>'+
      '· 资产负债率＝负债总额／资产总额（月末口径）；<br>'+
      '· 营业收现率＝销售商品、提供劳务收到的现金／营业收入；<br>'+
      '· 研发投入强度＝研发投入／营业收入；全员劳动生产率＝增加值／职工人数（万元/人）。<br>'+
      '· 以上口径均按国务院国资委“一利五率”考核口径抽取，可按本企业实际调整。'+
    '</div></div>';
}

/* =========================================================
   7. 视图：预算执行
   ========================================================= */
function viewBudget(){
  var br=budgetRows();
  var totalB=0,totalA=0;
  br.forEach(function(r){ totalB+=num(r.b.budget); totalA+=r.act; });
  var rows=br.map(function(r,i){
    var cls=r.rate>1?'over':(r.rate>0.9?'warn':'');
    var tag=r.rate>1?badge('超支','red'):(r.rate>0.9?badge('临界','amber'):badge('正常','green'));
    return '<tr><td class="l"><input class="cell txt" type="text" data-path="budgets.'+i+'.subject" value="'+esc(r.b.subject)+'" style="width:104px"></td>'+
      '<td class="l">'+selInp('budgets.'+i+'.dept',r.b.dept,DEPTS,{w:86})+'</td>'+
      '<td>'+inp('budgets.'+i+'.budget',r.b.budget,{w:74})+'</td>'+
      '<td>'+fm(r.ledger,2)+'</td>'+
      '<td>'+inp('budgets.'+i+'.actual',r.b.actual,{w:64})+'</td>'+
      '<td class="mono">'+fm(r.act,2)+'</td>'+
      '<td><div class="bar"><i class="'+cls+'" style="width:'+Math.min(r.rate*100,100).toFixed(1)+'%"></i></div> '+pc(r.rate,1)+'</td>'+
      '<td class="mono">'+fm(r.left,2)+'</td>'+
      '<td>'+tag+'</td>'+
      '<td><button class="btn sm danger" data-act="budget-del" data-id="'+esc(r.b.id)+'">删</button></td></tr>';
  }).join('');

  var deptMap={};
  br.forEach(function(r){ deptMap[r.b.dept]=(deptMap[r.b.dept]||0)+r.act; });
  var deptItems=Object.keys(deptMap).map(function(k,i){return {label:k,val:deptMap[k],color:PIE[i%PIE.length]};});

  return '<div class="warnbox">预算执行＝预算台账归集（费用报销、研发投入自动取数）＋手工补录实绩，两项相加为“已执行”。执行率超 100% 标红，90% 以上为临界预警。</div>'+
    '<div class="grid g4" style="margin-bottom:13px">'+
    kpi('预算总额',fm(totalB,0)+'<small>万元</small>','',null)+
    kpi('已执行',fm(totalA,0)+'<small>万元</small>','<span class="neutral">'+pc(totalB?totalA/totalB:0,1)+'</span>','执行率')+
    kpi('剩余',fm(totalB-totalA,0)+'<small>万元</small>','',null)+
    kpi('超支科目',br.filter(function(r){return r.rate>1;}).length+'<small>个</small>','<span class="neutral">临界 '+br.filter(function(r){return r.rate>0.9&&r.rate<=1;}).length+' 个</span>',null)+
    '</div>'+
    '<div class="card" style="margin-bottom:13px"><h3>预算执行台账 <span class="tag">'+DB.meta.viewYear+' 年 · 万元</span>'+
    '<span class="right"><button class="btn sm pri" data-act="budget-add">新增科目</button></span></h3>'+
    '<div class="tw"><table><thead><tr><th class="l">预算科目</th><th class="l">责任部门</th><th>预算金额</th><th>台账归集</th><th>手工补录</th><th>已执行</th><th>执行率</th><th>剩余</th><th>状态</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
    '<div class="note">「研发费用」科目自动取研发投入合计，无需手工填写台账归集。</div></div>'+
    '<div class="card"><h3>各部门执行额分布</h3>'+stackBar(deptItems)+'</div>';
}

/* =========================================================
   8. 视图：费用报销
   ========================================================= */
function viewExp(){
  var agg=expenseAgg();
  var rows=DB.expenses.map(function(e,i){
    var stCls=e.status==='待审批'?'amber':(e.status==='已支付'?'green':(e.status==='已驳回'?'red':'blue'));
    return '<tr><td>'+inp('expenses.'+i+'.date',e.date,{type:'date'})+'</td>'+
      '<td class="l">'+selInp('expenses.'+i+'.dept',e.dept,DEPTS,{w:84})+'</td>'+
      '<td class="l">'+selInp('expenses.'+i+'.cat',e.cat,CATS,{w:92})+'</td>'+
      '<td class="l"><input class="cell txt" type="text" data-path="expenses.'+i+'.memo" value="'+esc(e.memo)+'" style="width:170px"></td>'+
      '<td><input class="cell" type="text" data-path="expenses.'+i+'.applicant" value="'+esc(e.applicant)+'" style="width:56px;text-align:left"></td>'+
      '<td>'+inp('expenses.'+i+'.amount',e.amount,{w:76})+'</td>'+
      '<td class="l">'+selInp('expenses.'+i+'.status',e.status,STATUS,{w:76})+' '+badge(e.status,stCls)+'</td>'+
      '<td><button class="btn sm danger" data-act="exp-del" data-id="'+esc(e.id)+'">删</button></td></tr>';
  }).join('');

  var catItems=CATS.map(function(c,i){ return {label:c,val:agg.byCat[c]||0,color:PIE[i%PIE.length]}; }).filter(function(x){return x.val>0;});
  var deptItems=DEPTS.map(function(d,i){ return {label:d,val:agg.byDept[d]||0,color:PIE[i%PIE.length]}; }).filter(function(x){return x.val>0;});

  return '<div class="grid g4" style="margin-bottom:13px">'+
    kpi('报销合计',fm(agg.total,2)+'<small>万元</small>','',agg.n+' 笔')+
    kpi('待审批',fm(agg.pending,2)+'<small>万元</small>','<span class="neutral">'+agg.pendingN+' 笔</span>',null)+
    kpi('已支付',fm(agg.paid,2)+'<small>万元</small>','',null)+
    kpi('最大科目',(function(){var m='—',v=0;CATS.forEach(function(c){if((agg.byCat[c]||0)>v){v=agg.byCat[c];m=c;}});return m;})()+'<small>'+(function(){var v=0;CATS.forEach(function(c){v=Math.max(v,agg.byCat[c]||0);});return fm(v,1);})()+' 万元</small>','',null)+
    '</div>'+
    '<div class="card" style="margin-bottom:13px"><h3>费用报销台账 <span class="tag">共 '+DB.expenses.length+' 笔</span>'+
    '<span class="right"><button class="btn sm pri" data-act="exp-add">新增一笔</button></span></h3>'+
    '<div class="tw"><table><thead><tr><th>报销日期</th><th class="l">部门</th><th class="l">费用类别</th><th class="l">事由</th><th class="l">报销人</th><th>金额(万元)</th><th class="l">状态</th><th></th></tr></thead><tbody>'+(rows||'<tr><td colspan="8" class="empty">暂无报销记录</td></tr>')+'</tbody></table></div>'+
    '<div class="note">金额单位统一为万元（如 1,200 元请录 0.12）。待审批条目会在驾驶舱“台账概况”中提示。</div></div>'+
    '<div class="grid g2">'+
    '<div class="card"><h3>按费用类别汇总</h3>'+stackBar(catItems)+'</div>'+
    '<div class="card"><h3>按部门汇总</h3>'+stackBar(deptItems)+'</div>'+
    '</div>';
}

/* =========================================================
   9. 视图：应收账款
   ========================================================= */
function viewAR(){
  var s=arSummary();
  var rows=s.rows.map(function(r,i){
    var idx=DB.receivables.findIndex(function(x){return x.id===r.id;});
    var late=r.days>180;
    return '<tr'+(late?' style="background:#fdf5f5"':'')+'>'+
      '<td class="l"><input class="cell txt" type="text" data-path="receivables.'+idx+'.customer" value="'+esc(r.customer)+'" style="width:148px"></td>'+
      '<td class="l"><input class="cell txt" type="text" data-path="receivables.'+idx+'.project" value="'+esc(r.project)+'" style="width:138px"></td>'+
      '<td>'+inp('receivables.'+idx+'.invoice',r.invoice,{type:'date'})+'</td>'+
      '<td>'+inp('receivables.'+idx+'.amount',r.amount,{w:66})+'</td>'+
      '<td>'+inp('receivables.'+idx+'.received',r.received,{w:66})+'</td>'+
      '<td class="mono">'+fm(r.bal,2)+'</td>'+
      '<td class="mono">'+r.days+'</td>'+
      '<td class="l">'+badge(r.bucket,late?'red':'gray')+'</td>'+
      '<td class="mono">'+pc(r.rate,0)+'</td>'+
      '<td class="mono">'+fm(r.provision,2)+'</td>'+
      '<td class="mono">'+fm(r.net,2)+'</td>'+
      '<td><button class="btn sm danger" data-act="ar-del" data-id="'+esc(r.id)+'">删</button></td></tr>';
  }).join('');

  var buckets={};
  AGING.forEach(function(b){buckets[b]=0;});
  s.rows.forEach(function(r){ buckets[r.bucket]=(buckets[r.bucket]||0)+r.bal; });
  var items=AGING.map(function(b,i){return {label:b,val:buckets[b]||0,color:PIE[i%PIE.length]};}).filter(function(x){return x.val>0;});

  return '<div class="grid g4" style="margin-bottom:13px">'+
    kpi('应收余额',fm(s.bal,2)+'<small>万元</small>','',s.rows.length+' 家客户')+
    kpi('逾期 180 天以上',fm(s.over,2)+'<small>万元</small>',(s.bal?'<span class="down">▲'+pc(s.over/s.bal,1)+'</span>':''),'占比')+
    kpi('坏账准备',fm(s.prov,2)+'<small>万元</small>','<span class="neutral">计提率 '+pc(s.bal?s.prov/s.bal:0,1)+'</span>',null)+
    kpi('应收净值',fm(s.net,2)+'<small>万元</small>','',null)+
    '</div>'+
    '<div class="card" style="margin-bottom:13px"><h3>应收账款账龄明细 <span class="tag">账龄按开票日算至今日</span>'+
    '<span class="right"><button class="btn sm" data-act="ar-csv">导出账龄表</button><button class="btn sm pri" data-act="ar-add">新增客户</button></span></h3>'+
    '<div class="tw"><table style="min-width:1070px"><thead><tr><th class="l">客户</th><th class="l">项目</th><th>开票日期</th><th>开票金额</th><th>已回款</th><th>未收余额</th><th>账龄(天)</th><th class="l">账龄区间</th><th>计提比例</th><th>坏账准备</th><th>净值</th><th></th></tr></thead><tbody>'+(rows||'<tr><td colspan="12" class="empty">暂无应收记录</td></tr>')+'</tbody></table></div>'+
    '<div class="note">'+
      '<b>坏账计提政策（账龄法）：</b>1 年以内 5%，1—2 年 10%，2—3 年 30%，3—4 年 50%，4—5 年 80%，5 年以上 100%。'+
      '计提金额＝未收余额×计提比例，建议按此口径在月结时计提坏账准备，影响利润表“信用减值损失”。<br>'+
      '超过 180 天的行已标红，纳入定向清收。'+
    '</div></div>'+
    '<div class="card"><h3>账龄分布</h3>'+stackBar(items)+'</div>';
}
