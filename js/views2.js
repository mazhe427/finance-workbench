/* =========================================================
   10. 视图：现金流
   ========================================================= */
function viewCash(){
  var y=DB.meta.viewYear;
  var c=yearCash(y);
  var open=num(DB.meta.cashOpen);
  var end=open+c.net;
  var floor=num(DB.meta.cashFloor);
  var fs=DB.flows.filter(function(f){return String(f.date||'').slice(0,4)===String(y);})
    .slice().sort(function(a,b){return (a.date||'')<(b.date||'')?-1:1;});

  var rows=fs.map(function(f){
    var idx=DB.flows.indexOf(f);
    return '<tr><td>'+inp('flows.'+idx+'.date',f.date,{type:'date'})+'</td>'+
      '<td class="l">'+selInp('flows.'+idx+'.act',f.act,ACTS,{w:64})+'</td>'+
      '<td class="l"><input class="cell txt" type="text" data-path="flows.'+idx+'.item" value="'+esc(f.item)+'" style="width:200px"></td>'+
      '<td>'+inp('flows.'+idx+'.inflow',f.inflow,{w:72})+'</td>'+
      '<td>'+inp('flows.'+idx+'.outflow',f.outflow,{w:72})+'</td>'+
      '<td class="mono">'+fm(num(f.inflow)-num(f.outflow),2)+'</td>'+
      '<td><button class="btn sm danger" data-act="flow-del" data-id="'+esc(f.id)+'">删</button></td></tr>';
  }).join('');

  var warn=end<floor?'<div class="alert a-red"><i>!</i><span>期末现金 '+fm(end,2)+' 万元，低于安全线 '+fm0(floor)+' 万元，缺口 '+fm(floor-end,2)+' 万元，请提前安排融资或压降支出。</span></div>'
    :'<div class="alert a-green"><i>✓</i><span>期末现金 '+fm(end,2)+' 万元，高于安全线 '+fm0(floor)+' 万元，安全垫 '+fm(end-floor,2)+' 万元。</span></div>';

  var months=[1,2,3,4,5,6,7,8,9,10,11,12];
  var inS=months.map(function(m){var s=0;var ym=y+'-'+pad2(m);DB.flows.forEach(function(f){if(ymOf(f.date)===ym)s+=num(f.inflow);});return s;});
  var outS=months.map(function(m){var s=0;var ym=y+'-'+pad2(m);DB.flows.forEach(function(f){if(ymOf(f.date)===ym)s+=num(f.outflow);});return s;});

  return '<div class="grid g4" style="margin-bottom:13px">'+
    kpi('经营净额',fm(c.op,2)+'<small>万元</small>','',null)+
    kpi('投资净额',fm(c.inv,2)+'<small>万元</small>','',null)+
    kpi('筹资净额',fm(c.fin,2)+'<small>万元</small>','',null)+
    kpi('期末现金',fm(end,2)+'<small>万元</small>','<span class="'+(end<floor?'down':'up')+'">'+(end<floor?'低于安全线':'高于安全线')+'</span>','期初 '+fm0(open))+
    '</div>'+warn+
    '<div class="card" style="margin-bottom:13px"><h3>现金流入流出 <span class="tag">'+y+' 年逐月（万元）</span></h3>'+chartBars(months.map(function(m){return m+'月';}),[
      {name:'流入',color:COLOR.green,data:inS},
      {name:'流出',color:COLOR.red,data:outS}
    ],{height:240})+'</div>'+
    '<div class="card"><h3>现金流明细 <span class="tag">共 '+fs.length+' 笔</span>'+
    '<span class="right"><button class="btn sm pri" data-act="flow-add">新增一笔</button></span></h3>'+
    '<div class="tw"><table><thead><tr><th>日期</th><th class="l">类别</th><th class="l">项目</th><th>流入</th><th>流出</th><th>净额</th><th></th></tr></thead><tbody>'+(rows||'<tr><td colspan="7" class="empty">暂无现金流记录</td></tr>')+'</tbody></table></div>'+
    '<div class="note">按“经营／投资／筹资”三类归集，净额＝流入－流出；期末现金＝期初现金＋三类净额。安全线在数据管理中调整。</div></div>';
}

/* =========================================================
   11. 视图：研发投入
   ========================================================= */
function viewRD(){
  var t=rdTotal();
  var y=DB.meta.viewYear;
  var acc=yearMetrics(y).rd;
  var diff=t.total-acc;
  var rows=DB.rd.map(function(r,i){
    return '<tr><td class="l"><input class="cell txt" type="text" data-path="rd.'+i+'.project" value="'+esc(r.project)+'" style="width:190px"></td>'+
      '<td class="l"><input class="cell txt" type="text" data-path="rd.'+i+'.period" value="'+esc(r.period)+'" style="width:76px"></td>'+
      '<td>'+inp('rd.'+i+'.labor',r.labor,{w:56})+'</td>'+
      '<td>'+inp('rd.'+i+'.investment',r.investment,{w:56})+'</td>'+
      '<td>'+inp('rd.'+i+'.depreciation',r.depreciation,{w:56})+'</td>'+
      '<td>'+inp('rd.'+i+'.outsourced',r.outsourced,{w:56})+'</td>'+
      '<td>'+inp('rd.'+i+'.other',r.other,{w:56})+'</td>'+
      '<td class="mono">'+fm(r._total,2)+'</td>'+
      '<td><button class="btn sm danger" data-act="rd-del" data-id="'+esc(r.id)+'">删</button></td></tr>';
  }).join('');

  var items=[
    {label:'人员人工',val:t.labor,color:COLOR.blue},
    {label:'直接投入',val:t.investment,color:COLOR.green},
    {label:'折旧与摊销',val:t.depreciation,color:COLOR.amber},
    {label:'委外研发',val:t.outsourced,color:COLOR.purple},
    {label:'其他费用',val:t.other,color:COLOR.teal}
  ];
  var deduct=t.total*1.0;
  var save=deduct*0.25;

  return '<div class="grid g4" style="margin-bottom:13px">'+
    kpi('研发投入合计',fm(t.total,2)+'<small>万元</small>','',DB.rd.length+' 个项目')+
    kpi('研发投入强度',pc(yearMetrics(y).rev?t.total/yearMetrics(y).rev:0,2),'<span class="neutral">目标 '+DB.meta.targets.rdIntensity+'%</span>','占营业收入')+
    kpi('账表口径',fm(acc,2)+'<small>万元</small>','<span class="'+(Math.abs(diff)<1?'up':'down')+'">'+(Math.abs(diff)<1?'已勾稽':(diff>0?'明细多 ':'明细少 ')+fm(Math.abs(diff),2))+'</span>','账表研发数')+
    kpi('加计扣除（测算）',fm(deduct,2)+'<small>万元</small>','<span class="up">节税约 '+fm(save,2)+'</span>','按 100% 加计')+
    '</div>'+
    (Math.abs(diff)>1?'<div class="warnbox">研发明细合计 '+fm(t.total,2)+' 万元与账表研发数 '+fm(acc,2)+' 万元不一致，差 '+fm(diff,2)+' 万元。建议先对平再用于加计扣除申报。</div>':'')+
    '<div class="card" style="margin-bottom:13px"><h3>研发项目归集表 <span class="tag">万元 · 五类费用</span>'+
    '<span class="right"><button class="btn sm pri" data-act="rd-add">新增项目</button></span></h3>'+
    '<div class="tw"><table><thead><tr><th class="l">项目名称</th><th class="l">期间</th><th>人员人工</th><th>直接投入</th><th>折旧摊销</th><th>委外研发</th><th>其他</th><th>项目合计</th><th></th></tr></thead><tbody>'+(rows||'<tr><td colspan="9" class="empty">暂无研发项目</td></tr>')+'</tbody></table></div></div>'+
    '<div class="grid g2">'+
    '<div class="card"><h3>费用构成</h3>'+stackBar(items)+'</div>'+
    '<div class="card"><h3>加计扣除测算</h3>'+
      [['研发费用合计',fm(t.total,2)+' 万元'],['加计扣除比例','100%'],['加计扣除额',fm(deduct,2)+' 万元'],['适用税率','25%'],['预计节税',fm(save,2)+' 万元']]
        .map(function(x){return '<div class="res"><div class="line"><span>'+x[0]+'</span><b>'+x[1]+'</b></div></div>';}).join('')+
      '<div class="note">加计扣除需按项目设置辅助账，留存立项决议、人员工时、材料领用等凭证；委外研发按实际发生额的 80% 计入。</div></div>'+
    '</div>';
}

/* =========================================================
   12. 视图：运营分析
   ========================================================= */
function viewOps(){
  var y=DB.meta.viewYear;
  var a=yearMetrics(y), b=yearMetrics(y-1);
  var rowsY=[['营业收入',a.rev,b.rev],['营业成本',a.cost,b.cost],['利润总额',a.profit,b.profit],['净利润',a.net,b.net]];
  var tbl=rowsY.map(function(r){
    return '<tr><td class="l">'+r[0]+'</td><td class="mono">'+fm(r[2],2)+'</td><td class="mono">'+fm(r[1],2)+'</td><td>'+delta(r[1],r[2])+'</td></tr>';
  }).join('');

  var crow=[['毛利率',a.gm,b.gm],['期间费用率',a.exr,b.exr],['净利率',a.nm,b.nm],['研发强度',a.rdI,b.rdI]]
    .map(function(r){return '<tr><td class="l">'+r[0]+'</td><td>'+pc(r[2],2)+'</td><td>'+pc(r[1],2)+'</td><td>'+deltaPP(r[1],r[2])+'</td></tr>';}).join('');

  var fixed=sum(a.ms,'sellExp')+sum(a.ms,'admExp')+sum(a.ms,'finExp')+num(DB.budgets[0].actual);
  var varc=a.rev?(a.cost-num(DB.budgets[0].actual))/a.rev:0;
  var cm=1-varc;
  var bep=cm>0?fixed/cm:0;
  var margin=a.rev-bep;

  var conc=[];
  conc.push('收入规模 '+fm(a.rev,2)+' 万元，同比 '+(b.rev?delta(a.rev,b.rev).replace(/<[^>]+>/g,''):'—')+'，'+(a.rev>=b.rev?'保持增长':'出现下降')+'。');
  conc.push('毛利率 '+pc(a.gm,2)+'，较上年 '+(a.gm>=b.gm?'提升':'下降')+' '+Math.abs((a.gm-b.gm)*100).toFixed(2)+' 个百分点，'+(a.gm>=b.gm?'成本控制有效':'需核查采购与外协价格')+'。');
  conc.push('期间费用率 '+pc(a.exr,2)+'，费用总额 '+fm(fixed,2)+' 万元，'+(a.exr<=b.exr?'费用率下降，管理效率改善':'费用率上升，需压缩非必要支出')+'。');
  conc.push('盈亏平衡收入约 '+fm(bep,2)+' 万元，当前收入高于平衡点 '+fm(margin,2)+' 万元，安全边际率 '+pc(a.rev?margin/a.rev:0,1)+'。');
  conc.push('研发投入 '+fm(a.rd,2)+' 万元、强度 '+pc(a.rdI,2)+'，'+(a.rdI>=DB.meta.targets.rdIntensity/100?'达到':'低于')+'考核目标，'+(a.rdI>=DB.meta.targets.rdIntensity/100?'可继续争取加计扣除':'建议加大立项与归集')+'。');
  conc.push('应收账款余额 '+fm(arSummary().bal,2)+' 万元，营业收现率 '+pc(a.cashR,2)+'，'+(a.cashR>=DB.meta.targets.cashRate/100?'回款质量较好':'回款偏慢，应加快清收')+'。');

  return '<div class="grid g2" style="margin-bottom:13px">'+
    '<div class="card"><h3>两年收入与利润 <span class="tag">万元</span></h3>'+chartBars([String(y-1),String(y)],[
      {name:'营业收入',color:COLOR.blue,data:[b.rev,a.rev]},
      {name:'利润总额',color:COLOR.green,data:[b.profit,a.profit]}
    ],{height:240})+'</div>'+
    '<div class="card"><h3>同比分析 <span class="tag">'+(y-1)+' → '+y+'</span></h3>'+
      '<div class="tw" style="max-height:none"><table><thead><tr><th class="l">项目</th><th>'+(y-1)+' 年</th><th>'+y+' 年</th><th>变动</th></tr></thead><tbody>'+tbl+'</tbody></table></div>'+
      '<div class="tw" style="max-height:none;margin-top:10px"><table><thead><tr><th class="l">比率</th><th>'+(y-1)+' 年</th><th>'+y+' 年</th><th>变动</th></tr></thead><tbody>'+crow+'</tbody></table></div></div>'+
    '</div>'+
    '<div class="grid g2" style="margin-bottom:13px">'+
    '<div class="card"><h3>成本费用结构 <span class="tag">'+y+' 年</span></h3>'+stackBar([
      {label:'营业成本',val:a.cost,color:COLOR.blue},
      {label:'销售费用',val:sum(a.ms,'sellExp'),color:COLOR.green},
      {label:'管理费用',val:sum(a.ms,'admExp'),color:COLOR.amber},
      {label:'财务费用',val:sum(a.ms,'finExp'),color:COLOR.purple}
    ])+'</div>'+
    '<div class="card"><h3>盈亏平衡测算</h3>'+
      [['固定成本（期间费用+人工）',fm(fixed,2)+' 万元'],['变动成本率',pc(varc,2)],['边际贡献率',pc(cm,2)],['盈亏平衡收入',fm(bep,2)+' 万元'],['当前收入',fm(a.rev,2)+' 万元'],['安全边际额',fm(margin,2)+' 万元']]
      .map(function(x){return '<div class="res"><div class="line"><span>'+x[0]+'</span><b>'+x[1]+'</b></div></div>';}).join('')+'</div>'+
    '</div>'+
    '<div class="card"><h3>分析结论 <span class="tag">自动生成</span></h3>'+
      conc.map(function(t,i){return '<div class="alert a-blue"><i>'+(i+1)+'</i><span>'+esc(t)+'</span></div>';}).join('')+'</div>';
}

/* =========================================================
   13. 视图：税务测算
   ========================================================= */
var IIT_BRACKETS=[
  {up:36000,rate:0.03,ded:0},
  {up:144000,rate:0.10,ded:2520},
  {up:300000,rate:0.20,ded:16920},
  {up:420000,rate:0.25,ded:31920},
  {up:660000,rate:0.30,ded:52920},
  {up:960000,rate:0.35,ded:85920},
  {up:Infinity,rate:0.45,ded:181920}
];
function viewTax(){
  var t=DB.tax;
  var v=t.vat, c=t.cit, i=t.iit;
  var out=(num(v.s13)*0.13+num(v.s9)*0.09+num(v.s6)*0.06+num(v.s3)*0.03);
  var monthlyPay=out-num(v.inVat);
  var netPay=monthlyPay-num(v.carry);
  var actPay=netPay>0?netPay:0;
  var carryOut=netPay<0?-netPay:0;
  var city=actPay*num(v.city)/100;
  var edu=actPay*0.03;
  var edu2=actPay*0.02;
  var vatTotal=actPay+city+edu+edu2;

  var taxable=num(c.profit)+num(c.add)-num(c.less)-num(c.loss);
  var citRate=c.rate==='small'?0.05:(c.rate==='hitech'?0.15:0.25);
  var citTax=taxable>0?taxable*citRate:0;
  var citDue=citTax-num(c.prepaid);

  var gross=num(i.income)-num(i.exempt);
  var baseY=Math.max(gross-num(i.special)-num(i.extra)-5000*12,0);
  var cum=0,rowsIIT='',prev=0;
  for(var k=1;k<=num(i.months);k++){
    var cumBase=baseY*k/num(i.months);
    var tx=0;
    for(var j=0;j<IIT_BRACKETS.length;j++){
      if(cumBase<=IIT_BRACKETS[j].up){ tx=cumBase*IIT_BRACKETS[j].rate-IIT_BRACKETS[j].ded; break; }
    }
    if(tx<0) tx=0;
    var due=tx-prev;
    prev=tx;
    rowsIIT+='<tr><td>'+k+' 月</td><td class="mono">'+fm(cumBase,2)+'</td><td class="mono">'+fm(tx,2)+'</td><td class="mono">'+fm(due,2)+'</td></tr>';
  }
  var iitTotal=prev;
  var iitDue=iitTotal-num(i.prepaid);

  return '<div class="grid g3" style="margin-bottom:13px">'+
    kpi('增值税及附加',fm(vatTotal,2)+'<small>万元</small>','<span class="neutral">增值税 '+fm(actPay,2)+'</span>','附加 '+fm(city+edu+edu2,2))+
    kpi('企业所得税',fm(citDue,2)+'<small>万元</small>','<span class="neutral">应纳税所得额 '+fm(taxable,2)+'</span>','税率 '+pc(citRate,0))+
    kpi('个人所得税',fm(iitDue,2)+'<small>元</small>','<span class="neutral">全年累计 '+fm(iitTotal,2)+'</span>','已预缴 '+fm0(i.prepaid))+
    '</div>'+
    '<div class="card" style="margin-bottom:13px"><h3>增值税测算 <span class="tag">万元</span></h3>'+
    '<div class="form">'+
      '<div class="fld"><label>13% 税率销售额</label><input type="number" step="0.01" data-path="tax.vat.s13" value="'+Number(v.s13)+'"></div>'+
      '<div class="fld"><label>9% 税率销售额</label><input type="number" step="0.01" data-path="tax.vat.s9" value="'+Number(v.s9)+'"></div>'+
      '<div class="fld"><label>6% 税率销售额</label><input type="number" step="0.01" data-path="tax.vat.s6" value="'+Number(v.s6)+'"></div>'+
      '<div class="fld"><label>3% 征收率销售额</label><input type="number" step="0.01" data-path="tax.vat.s3" value="'+Number(v.s3)+'"></div>'+
      '<div class="fld"><label>进项税额</label><input type="number" step="0.01" data-path="tax.vat.inVat" value="'+Number(v.inVat)+'"></div>'+
      '<div class="fld"><label>上期留抵</label><input type="number" step="0.01" data-path="tax.vat.carry" value="'+Number(v.carry)+'"></div>'+
      '<div class="fld"><label>城建税税率</label>'+selKV('tax.vat.city',v.city,[['7','市区 7%'],['5','县城/镇 5%'],['1','其他 1%']])+'</div>'+
    '</div>'+
    '<div class="res">'+
      '<div class="line"><span>销项税额</span><b>'+fm(out,2)+'</b></div>'+
      '<div class="line"><span>应纳增值税（销项－进项）</span><b>'+fm(monthlyPay,2)+'</b></div>'+
      '<div class="line"><span>本期应缴（抵减留抵后）</span><b>'+fm(actPay,2)+'</b></div>'+
      '<div class="line"><span>期末留抵</span><b>'+fm(carryOut,2)+'</b></div>'+
      '<div class="line"><span>城建税 / 教育费附加 / 地方教育附加</span><b>'+fm(city,2)+' / '+fm(edu,2)+' / '+fm(edu2,2)+'</b></div>'+
      '<div class="line total"><span>税负合计</span><b>'+fm(vatTotal,2)+'</b></div>'+
    '</div>'+
    '<div class="note">销项按各档销售额×税率计算；附加税以实际缴纳的增值税为计税依据（城建 7%、教育 3%、地方教育 2%）。小型微利、留抵退税等优惠需按最新政策核对。</div></div>'+

    '<div class="grid g2" style="margin-bottom:13px">'+
    '<div class="card"><h3>企业所得税测算 <span class="tag">万元</span></h3>'+
    '<div class="form">'+
      '<div class="fld"><label>利润总额</label><input type="number" step="0.01" data-path="tax.cit.profit" value="'+Number(c.profit)+'"></div>'+
      '<div class="fld"><label>纳税调增</label><input type="number" step="0.01" data-path="tax.cit.add" value="'+Number(c.add)+'"></div>'+
      '<div class="fld"><label>纳税调减（研发加计等）</label><input type="number" step="0.01" data-path="tax.cit.less" value="'+Number(c.less)+'"></div>'+
      '<div class="fld"><label>弥补以前年度亏损</label><input type="number" step="0.01" data-path="tax.cit.loss" value="'+Number(c.loss)+'"></div>'+
      '<div class="fld"><label>适用税率</label>'+selKV('tax.cit.rate',c.rate,[['small','小型微利 5%'],['hitech','高新技术 15%'],['normal','一般企业 25%']])+'</div>'+
      '<div class="fld"><label>已预缴税额</label><input type="number" step="0.01" data-path="tax.cit.prepaid" value="'+Number(c.prepaid)+'"></div>'+
    '</div>'+
    '<div class="res">'+
      '<div class="line"><span>应纳税所得额</span><b>'+fm(taxable,2)+'</b></div>'+
      '<div class="line"><span>应纳所得税额</span><b>'+fm(citTax,2)+'</b></div>'+
      '<div class="line total"><span>应补（退）税额</span><b>'+fm(citDue,2)+'</b></div>'+
    '</div>'+
    '<div class="note">应纳税所得额＝利润总额＋调增－调减－弥补亏损。资产总额 1.2 亿元已不满足小型微利条件（需同时满足从业人数≤300 人、资产总额≤5000 万元、应纳税所得额≤300 万元），故示例采用一般企业 25%。</div></div>'+

    '<div class="card"><h3>个人所得税（工资薪金累计预扣） <span class="tag">元</span></h3>'+
    '<div class="form">'+
      '<div class="fld"><label>年工资收入</label><input type="number" step="1" data-path="tax.iit.income" value="'+Number(i.income)+'"></div>'+
      '<div class="fld"><label>免税收入</label><input type="number" step="1" data-path="tax.iit.exempt" value="'+Number(i.exempt)+'"></div>'+
      '<div class="fld"><label>专项扣除（三险一金）</label><input type="number" step="1" data-path="tax.iit.special" value="'+Number(i.special)+'"></div>'+
      '<div class="fld"><label>专项附加扣除</label><input type="number" step="1" data-path="tax.iit.extra" value="'+Number(i.extra)+'"></div>'+
      '<div class="fld"><label>已预扣税额</label><input type="number" step="1" data-path="tax.iit.prepaid" value="'+Number(i.prepaid)+'"></div>'+
      '<div class="fld"><label>计税月份</label><input type="number" step="1" data-path="tax.iit.months" value="'+Number(i.months)+'"></div>'+
    '</div>'+
    '<div class="tw" style="max-height:220px;margin-top:11px"><table><thead><tr><th>月份</th><th>累计应纳税所得额</th><th>累计税额</th><th>当月应扣</th></tr></thead><tbody>'+rowsIIT+'</tbody></table></div>'+
    '<div class="note">累计预扣法：累计应纳税所得额＝累计收入－累计免税－累计减除费用（5000 元/月）－累计专项及附加扣除；适用 3%—45% 七级超额累进税率。</div></div>'+
    '</div>';
}
