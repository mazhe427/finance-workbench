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
  var revRun=cur.rev, revFull=revRun/ Math.max(done,1) * 12;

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
        ['已入账民数',cur.n+' / 12']
      ].map(function(x){return '<div class="res" style="margin-top:8px"><div class="line"><span>'+x[0]+'</span><b>'+x[1]+'</b></div></div>';}).join('')+'</div>'+
      '<div class="card"><h3>现金与应收</h3>'+[
        ['期初现金',fm(num(DB.meta.cashOpen),2)+' 万元'],
        ['经营净额',fm(cash.op,2)+' 万元'],
        ['投资净额',fm(cash.inv,2)+' 万元'],
        ['筹资净额',fm(cash.fin,2)+' 万元'],
        ['应收余额',fm(ar.bal,2)+' 万元'],
        ['坏账准备',fm(ar.prov,2)+' 万元']
      ].map(function(x){return '<div class="res" style="margin-top:6px"><div class="line"><span>'+x[0]+'</span><b>'+x[1]+'</b></div></div>';}).join('')+'</div>'+
      '<div class="card"><h3>费用结构</h3>'+stackBar([
        {label:'人工成本',val:num(DB.budgets[0].actual),color:COLOR.blue},
        {label:'外协服务',val:num(DB.budgets[1].actual),color:COLOR.green},
        {label:'原材料',val:num(DB.budgets[2].actual),color:COLOR.amber},
        {label:'期间费用',val:expenseAgg().total,color:COLOR.purple}
      ])+'</div>'+
      '<div class="card"><h3>本年度台账概况</h3>'+[
        ['费用报销',expenseAgg().n+' 笔'],
        ['待审批金额',fm(expenseAgg().pending,2)+' 万元'],
        ['应收客户',ar.rows.length+' 家'],
        ['预算科目',br.length+' 个'],
        ['超预算科目',over.length+' 个']
      ].map(function(x){return '<div class="res" style="margin-top:6px"><div class="line"><span>'+x[0]+'</span><b>'+x[1]+'</b></div></div>';}).join('')+'</div>'+
    '</div>';
}
