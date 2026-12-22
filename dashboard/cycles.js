/* ar15.nq: live quarterly cycles, alignment windows, daily lesson, PO3 trainer and risk simulator.
   Everything on the clock is New York time. The clock shows quarters only; the phase is read on the chart. */
(function () {
"use strict";
var A=window.App,NQ=A.NQ={},LS=A.LESSONS,LS_ORDER=A.LESSON_ORDER,NS="http://www.w3.org/2000/svg",UI={},toast=A.toast;
var S={ar:{learn:A.store.get("learn",{}),seen:A.store.get("seen",{}),drill:A.store.get("drill",{})}};
function persist(){["learn","seen","drill"].forEach(function(k){A.store.set(k,S.ar[k])})}
function lvInit(){}
function still(){return !A.S.motion||matchMedia("(prefers-reduced-motion:reduce)").matches}
function add(e,c){if(c==null||c===false)return;if(Array.isArray(c)){c.forEach(function(x){add(e,x)});return}e.appendChild(typeof c==="object"?c:document.createTextNode(String(c)))}
function h(tag,p){var e=document.createElement(tag),i;if(typeof p==="string")e.className=p;else if(p)for(var k in p){var v=p[k];if(v==null)continue;if(k==="style")for(var s in v){if(s.indexOf("--")===0)e.style.setProperty(s,v[s]);else e.style[s]=v[s]}else if(k.slice(0,2)==="on")e.addEventListener(k.slice(2),v);else if(k==="class")e.className=v;else if(k in e&&typeof v==="boolean")e[k]=v;else if(k==="value")e.value=v;else e.setAttribute(k,v)}for(i=2;i<arguments.length;i++)add(e,arguments[i]);return e}
function sv(tag,attrs){var e=document.createElementNS(NS,tag);for(var k in attrs)if(attrs[k]!=null)e.setAttribute(k,attrs[k]);return e}
function stx(x,y,t,anchor,extra){var e=sv("text",Object.assign({x:x,y:y,"text-anchor":anchor||"middle"},extra||{}));e.textContent=t;return e}
function clear(n){while(n.firstChild)n.removeChild(n.firstChild);return n}
function p2(n){return n<10?"0"+n:""+n}
function parseKey(k){var a=String(k).split("-");return {y:+a[0],m:+a[1]-1,d:+a[2]}}
function dateOf(k){var p=parseKey(k);return new Date(p.y,p.m,p.d)}
function addDays(k,n){return A.iso(A.addDays(dateOf(k),n))}
function dowOf(k){return dateOf(k).getDay()}
function niceDate(k,o){return dateOf(k).toLocaleDateString("en-US",o||{weekday:"short",month:"short",day:"numeric"})}
function todayKey(){return A.iso(new Date(lvNow()))}
function avg(a){return a.length?a.reduce(function(x,y){return x+y},0)/a.length:null}
function fmtPct(x,d){return x==null||!isFinite(x)?"—":(x*100).toFixed(d||0)+"%"}
function fmtMoney(n){return A.S.privacy?"$•••":A.moneyTxt(Math.round(n))}
function arRf(v){return v==null||!isFinite(v)?"—":(v>0?"+":"")+(+v).toFixed(2)+"R"}
function lvCard(title,right,c){return h("section",{class:"card lv-c "+(c||"")},title?h("div","lv-h",h("h2",null,title),right||null):null)}
function lvAsk(label,node){return h("div","lv-ask",h("div","lv-l",label),node)}
function lvChips(opts,cur,fn,label){var b=h("div",{class:"lv-chips",role:"group","aria-label":label});opts.forEach(function(o){b.appendChild(h("button",{type:"button",class:"lv-chip"+(o[0]===cur?" on":""),"aria-pressed":o[0]===cur?"true":"false",onclick:function(){[].forEach.call(b.children,function(x){x.classList.remove("on");x.setAttribute("aria-pressed","false")});this.classList.add("on");this.setAttribute("aria-pressed","true");fn(o[0])}},o[1]))});return b}
var ST={scrub:null};function stSay(k){NQ.say&&NQ.say(k)}function stWake(){NQ.wake&&NQ.wake()}
/* Holidays below run to Good Friday 2027. After that, weekends and the daily break still count as closed. */
var LV_FMT=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"});
function lvNow(){return Date.now()+(window.__lvShift||0)}
function lvET(ms){
  var o={};LV_FMT.formatToParts(new Date(ms==null?lvNow():ms)).forEach(function(p){o[p.type]=p.value});
  var sec=(+o.hour%24)*3600+ +o.minute*60+ +o.second,key=o.year+"-"+o.month+"-"+o.day,since=(sec-64800+86400)%86400;
  var tkey=sec>=64800?addDays(key,1):key;
  return {sec:sec,key:key,since:since,tkey:tkey,tdow:dowOf(tkey)};
}
/* difference between this device's clock and New York, in minutes */
function lvShiftMin(){var d=new Date(lvNow()),e=lvET();var m=(d.getHours()*60+d.getMinutes())-Math.floor(e.sec/60);m=((m%1440)+1440)%1440;return m>720?m-1440:m}
function lvHM(sec){sec=((Math.round(sec)%86400)+86400)%86400;var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return (h%12||12)+":"+p2(m)+(s?":"+p2(s):"")+(h<12?"am":"pm")}
function lvLocal(sec){return lvHM(sec+lvShiftMin()*60)}
function lvDur(s){s=Math.max(0,Math.round(s));var h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+"h "+p2(m)+"m":m>=10?m+"m":m+"m "+p2(s%60)+"s"}

var LV_HOL={
 "2026-12-24":{name:"Christmas Eve",early:47700,note:"Early close is listed for 1:15pm ET. Confirm it on CME's site. Expect a thin tape."},
 "2026-12-25":{name:"Christmas Day",closed:true},
 "2027-01-01":{name:"New Year's Day",closed:true},
 "2027-01-18":{name:"Martin Luther King Jr. Day",nocash:true,note:"The US stock market is closed, so there is no 9:30 open."},
 "2027-02-15":{name:"Presidents' Day",nocash:true,note:"The US stock market is closed, so there is no 9:30 open."},
 "2027-03-26":{name:"Good Friday",nocash:true,note:"The US stock market is closed, so there is no 9:30 open."}
};
function lvMarket(e){
  var hol=LV_HOL[e.tkey];
  if(e.tdow===6||e.tdow===0)return {open:false,why:"Weekend",hol:null};
  if(e.sec>=61200&&e.sec<64800)return {open:false,why:e.tdow===5?"Weekend":"Daily break",hol:hol};
  if(hol&&hol.closed)return {open:false,why:hol.name,hol:hol};
  if(hol&&hol.early&&e.since>=((hol.early-64800+86400)%86400))return {open:false,why:hol.name+", early close",hol:hol};
  return {open:true,hol:hol};
}

function lvSince(sec){return (sec-64800+86400)%86400}
var LV_CY=[["d","Daily",86400,21600],["s","90-minute",21600,5400],["m","Micro",5400,1350],["n","Nano",1350,337.5]];
var LV_HT=[["y","Yearly"],["mo","Monthly"],["w","Weekly"]];
function lvQuarter(since,c){var into=since%c[2],q=Math.floor(into/c[3]),st=since-into+q*c[3];return {q:q,start:st,end:st+c[3],frac:into/c[2],left:st+c[3]-since}}
function lvClockAt(since){return (since+64800)%86400}
function lvGap(a,b){return Math.round((dateOf(b)-dateOf(a))/864e5)}
function lvFirstMon(y,m){var k=y+"-"+p2(m)+"-01";return addDays(k,(8-dowOf(k))%7)}
/* yearly = 3-month quarters; monthly = four weeks from the first Monday; weekly = Monday to Thursday. A 5th week and Friday sit outside. */
function lvHigh(id,e){
  var k=e.tkey,y=+k.slice(0,4),m=+k.slice(5,7),f=function(x){return niceDate(x,{month:"short",day:"numeric"})},day=(e.since/86400);
  if(id==="y"){var q=Math.floor((m-1)/3),st=y+"-"+p2(q*3+1)+"-01",en=q===3?(y+1)+"-01-01":y+"-"+p2(q*3+4)+"-01";
    return {key:""+y,q:q,part:Math.min(1,(lvGap(st,k)+day)/lvGap(st,en)),span:["Jan to Mar","Apr to Jun","Jul to Sep","Oct to Dec"][q],left:lvGap(k,en)+" days left",open:"Apr 1"}}
  if(id==="mo"){var s0=lvFirstMon(y,m);if(k<s0)s0=m===1?lvFirstMon(y-1,12):lvFirstMon(y,m-1);var d=lvGap(s0,k),w=Math.floor(d/7),ws=addDays(s0,w*7);
    return {key:s0,q:w>3?-1:w,part:Math.min(1,(d%7+day)/5),span:w>3?"Week 5, outside the four":f(ws)+" to "+f(addDays(ws,4)),left:"",open:f(addDays(s0,6))+", 6:00pm"}}
  var dw=e.tdow,mon=addDays(k,-((dw+6)%7));
  return {key:mon,q:dw>=1&&dw<=4?dw-1:-1,part:Math.min(1,e.since/82800),span:dw>=1&&dw<=5?niceDate(k,{weekday:"long"})+(dw===5?", outside the four":""):"Weekend",left:"",open:"Mon 6:00pm"};
}
/* Aligned = 90-minute and micro in the same quarter, both Q2 or both Q3. Nano joins for 5m37s inside each window.
   Clock only: the phase is the owner's call. */
function lvWindows(e){
  var hol=LV_HOL[e.tkey],stop=hol&&hol.early?lvSince(hol.early):82800,out=[];
  for(var b=Math.floor(e.since/21600);b<4;b++)for(var q=1;q<3;q++){var t=b*21600+q*5400+q*1350,n=t+q*337.5;
    if(t+1350<=stop)out.push({q:q+1,start:t,end:t+1350,ns:n,ne:n+337.5,now:e.since>=t&&e.since<t+1350,all:e.since>=n&&e.since<n+337.5,past:e.since>=t+1350})}
  return out.slice(0,4);
}

/* ============ rings: day, 90 minutes, micro, nano ============ */
function lvArc(cx,cy,r,a0,a1){var x0=cx+r*Math.cos(a0),y0=cy+r*Math.sin(a0),x1=cx+r*Math.cos(a1),y1=cy+r*Math.sin(a1);return "M"+x0.toFixed(2)+" "+y0.toFixed(2)+"A"+r+" "+r+" 0 "+((a1-a0)>Math.PI?1:0)+" 1 "+x1.toFixed(2)+" "+y1.toFixed(2)}
function lvRings(){
  var svg=sv("svg",{viewBox:"0 0 360 360",class:"lv-rings",role:"img","aria-label":"Quarterly cycles: from the outside in: trading day, current six hours, current 90 minutes, current 22.5 minutes"}),parts=[],R=[166,140,114,88];
  LV_CY.forEach(function(c,ri){
    var arcs=[],labs=[],r=R[ri],gap=.045*(160/r);
    for(var q=0;q<4;q++){var a0=-Math.PI/2+q*Math.PI/2+gap/2,a1=a0+Math.PI/2-gap,p=sv("path",{d:lvArc(180,180,r,a0,a1),class:"lv-arc"});svg.appendChild(p);arcs.push(p);
      var am=(a0+a1)/2,t=stx(180+r*Math.cos(am),180+r*Math.sin(am)+4.5,"","middle",{class:"lv-al"});labs.push(t)}
    var pr=sv("path",{class:"lv-pr",d:""}),dot=sv("circle",{r:5.5,class:"lv-dot"});svg.appendChild(pr);labs.forEach(function(t){svg.appendChild(t)});svg.appendChild(dot);
    var hit=sv("circle",{r:19,class:"st-hit"});svg.appendChild(hit);parts.push({arcs:arcs,labs:labs,pr:pr,dot:dot,hit:hit,r:r,gap:gap});
  });
  var ck=stx(180,178,"","middle",{class:"lv-ck"}),cs=stx(180,197,"","middle",{class:"lv-cs"}),cz=stx(180,213,"","middle",{class:"lv-cs"});svg.appendChild(ck);svg.appendChild(cs);svg.appendChild(cz);
  function paint(e,open){
    LV_CY.forEach(function(c,i){
      var Q=lvQuarter(e.since,c),P=parts[i];
      P.arcs.forEach(function(a,q){a.setAttribute("class","lv-arc"+(q===Q.q&&open?" on":q<Q.q&&open?" past":""));P.labs[q].textContent="Q"+(q+1);P.labs[q].setAttribute("class","lv-al"+(q===Q.q&&open?" on":""))});
      var a0=-Math.PI/2+Q.q*Math.PI/2+P.gap/2,an=-Math.PI/2+Q.frac*Math.PI*2;
      if(open){P.pr.setAttribute("d",an>a0+.01?lvArc(180,180,P.r,a0,an):"");P.dot.setAttribute("cx",180+P.r*Math.cos(an));P.dot.setAttribute("cy",180+P.r*Math.sin(an));P.dot.style.display=P.hit.style.display="";P.hit.setAttribute("cx",P.dot.getAttribute("cx"));P.hit.setAttribute("cy",P.dot.getAttribute("cy"))}else{P.pr.setAttribute("d","");P.dot.style.display=P.hit.style.display="none"}
    });
    var hh=Math.floor(e.sec/3600);ck.textContent=(hh%12||12)+":"+p2(Math.floor(e.sec%3600/60))+":"+p2(Math.floor(e.sec%60));cs.textContent=(hh<12?"am":"pm")+" New York";cz.textContent=lvShiftMin()?lvLocal(e.sec-e.sec%60)+" for you":"";
  }
  return {el:svg,paint:paint};
}
function lvCycles(){
  var box=h("div","lv-cy"),all=LV_HT.concat(LV_CY),rows=all.map(function(c){
    var id=c[0],nm=h("b"),tm=h("span"),lf=h("span","lv-left"),op=h("span"),bar=h("div",{class:"lv-qb","aria-hidden":"true"});
    for(var i=0;i<4;i++)bar.appendChild(h("i",null,h("u")));
    box.appendChild(h("div",{class:"lv-cr","data-c":id},h("div","lv-ct",h("span","lv-l",c[1]),nm,h("div","lv-cs2",tm,lf,op)),bar));return {nm:nm,tm:tm,lf:lf,op:op,bar:bar}});
  return {el:box,paint:function(e,open){
    all.forEach(function(c,i){var r=rows[i],id=c[0],hi=i<3,H=hi?lvHigh(id,e):null,Q=hi?null:lvQuarter(e.since,c),live=hi||open,q=hi?H.q:Q.q,part=hi?H.part:1-Q.left/c[3];
      r.nm.textContent=!live?"Closed":q<0?"Between cycles":"Q"+(q+1);
      r.tm.textContent=hi?H.span:live?lvHM(lvClockAt(Q.start))+" to "+lvHM(lvClockAt(Q.end)):"";
      r.lf.textContent=hi?H.left:live?lvDur(Q.left)+" left":"";
      r.op.textContent=hi?"True open "+H.open:live?"True open "+lvHM(lvClockAt(Math.floor(e.since/c[2])*c[2]+c[3])):"";
      [].forEach.call(r.bar.children,function(b,n){var on=live&&n===q;b.className=on?"on":"";b.firstChild.style.width=(!live||q<0?0:n<q?100:on?part*100:0).toFixed(1)+"%"})});
  }};
}
function lvAlignBox(){
  var hd=h("p","lv-align"),ls=h("div","lv-wl"),box=h("div","lv-al2",hd,ls,h("p","note","Aligned means 90-minute and micro are both in Q2 or both in Q3, by the clock. You read the phase on the chart.")),said="",sig="";
  function span(a,b){return lvHM(lvClockAt(a))+" to "+lvHM(lvClockAt(b))}
  return {el:box,paint:function(e,open){
    if(!open){hd.textContent="Alignment windows start again after the 6:00pm ET open.";box.classList.remove("hot");ls.textContent="";sig="";return}
    var W=lvWindows(e),n=W.filter(function(w){return w.now})[0],nx=W.filter(function(w){return !w.past&&!w.now})[0],me=lvShiftMin();
    box.classList.toggle("hot",!!n);
    if(n){hd.textContent=n.all?"90-minute, micro and nano are all in Q"+n.q+". "+lvDur(n.ne-e.since)+" left.":"90-minute and micro are both in Q"+n.q+", "+lvDur(n.end-e.since)+" left. "+(e.since<n.ns?"Nano joins in "+lvDur(n.ns-e.since)+".":"Nano has moved on.");
      var k=n.start+(n.all?"a":"");if(said!==k&&(n.all||e.since<n.ns)){said=k;toast(n.all?"All three in Q"+n.q:"90-minute and micro both in Q"+n.q)}}
    else hd.textContent=nx?"Next: both in Q"+nx.q+" in "+lvDur(nx.start-e.since)+", at "+lvHM(lvClockAt(nx.start))+" ET"+(me?" ("+lvLocal(lvClockAt(nx.start))+" for you)":"")+".":"No more alignment windows before the close.";
    var s=e.tkey+me+W.map(function(w){return [w.start,w.now,w.past,w.past||w.now?0:Math.floor((w.start-e.since)/60)].join()}).join("|");if(s===sig)return;sig=s;ls.textContent="";
    W.forEach(function(w){ls.appendChild(h("div",{class:"lv-w"+(w.now?" now":w.past?" off":"")},h("b",null,"Q"+w.q+"  "+span(w.start,w.end)),h("span",null,"All three: "+span(w.ns,w.ne)),h("em",null,w.past?"Passed":w.now?"Now":"in "+lvDur(Math.floor((w.start-e.since)/60)*60).replace(/ 00s$/,""))))});
  }};
}

function lvDayNum(k){var p=parseKey(k||todayKey());return Math.floor(Date.UTC(p.y,p.m,p.d)/864e5)}
function lvTodayLesson(){return LS[LS_ORDER[(lvDayNum()-lvDayNum("2026-12-22")+LS.length*1000)%LS.length]]}
var LV_BOX=[1,3,7,16,35];
function lvAnswer(id,ok){lvInit();var x=S.ar.learn[id]||{b:0,n:0,ok:0};x.n++;if(ok){x.ok++;x.b=Math.min(5,x.b+1)}else x.b=0;x.due=addDays(todayKey(),ok?LV_BOX[Math.max(0,x.b-1)]:1);S.ar.learn[id]=x;S.ar.seen[todayKey()]=1;persist()}
function lvStreak(){lvInit();var k=todayKey(),n=0;if(!S.ar.seen[k])k=addDays(k,-1);while(S.ar.seen[k]){n++;k=addDays(k,-1)}return n}
function lvDue(){lvInit();var tk=todayKey();return LS.filter(function(l){var x=S.ar.learn[l[0]];return x&&x.due<=tk})}
var LV_CN={AMD:"AMD",LIT:"LIT",PO3:"PO3",QT:"Quarterly Theory"};
function lvQuiz(l,done){
  var box=h("div","lv-quiz",h("p","lv-q",l[6])),ord=[0,1,2].slice(0,l[7].length);for(var i=ord.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=ord[i];ord[i]=ord[j];ord[j]=t}
  var fb=h("p",{class:"lv-fb","aria-live":"polite"}),bs=ord.map(function(o){var b=h("button",{type:"button",class:"lv-opt",onclick:function(){
    var ok=o===l[8];bs.forEach(function(x){x.disabled=true;if(+x.dataset.o===l[8])x.classList.add("right")});if(!ok)b.classList.add("wrong");
    fb.textContent=(ok?"Correct. ":"Not this one. ")+l[9];lvAnswer(l[0],ok);if(done)done(ok)},"data-o":o},l[7][o]);box.appendChild(b);return b});
  box.appendChild(fb);return box;
}
function lvLessonBody(l,quizNow){
  var st=S.ar.learn&&S.ar.learn[l[0]],b=h("div","lv-les",h("p","lv-idea",l[3]),h("dl",null,h("dt",null,"Do"),h("dd",null,l[4]),h("dt",null,"Avoid"),h("dd",null,l[5])));
  if(quizNow)b.appendChild(lvQuiz(l,quizNow===true?null:quizNow));
  b.appendChild(h("p","note",(l[10]==="n"?"Matches your LIT x AMD notes.":"Common teaching of the concept, not in your notes.")+(st?" Answered "+st.n+(st.n===1?" time, ":" times, ")+st.ok+" correct.":"")));return b;
}
function lvReview(v){
  var q=lvDue(),wrap=h("div","lv-narrow"),t=lvTodayLesson();v.appendChild(wrap);
  if(!q.some(function(l){return l[0]===t[0]})&&!(S.ar.learn[t[0]]&&S.ar.learn[t[0]].due>todayKey()))q.unshift(t);
  var i=0,right=0;
  function next(){
    clear(wrap);
    if(i>=q.length){
      var nx=Object.keys(S.ar.learn).map(function(k){return S.ar.learn[k].due}).sort()[0],fresh=LS_ORDER.map(function(k){return LS[k]}).filter(function(l){return !S.ar.learn[l[0]]})[0];
      wrap.appendChild(h("section","card lv-c",h("h2",null,q.length?right+" of "+q.length+" correct":"Nothing due today"),h("p",null,nx?"Next review "+(nx<=todayKey()?"is ready":"on "+niceDate(nx,{weekday:"long",month:"long",day:"numeric"}))+". Correct answers come back after 1, 3, 7, 16 and 35 days. Missed ones return tomorrow.":""),
        fresh?h("button",{class:"btn pri",type:"button",onclick:function(){q=[fresh];i=0;right=0;next()}},"Learn a new one: "+fresh[2]):h("p",null,"You have answered every lesson at least once.")));return}
    var l=q[i],c=lvCard(l[2],h("span","lv-tag",LV_CN[l[1]]+" · "+(i+1)+" of "+q.length)),isNew=!S.ar.learn[l[0]];
    var nb=h("button",{class:"btn pri",type:"button",hidden:true,onclick:function(){i++;next()}},i+1<q.length?"Next":"Finish"),more=h("div",{hidden:!isNew},lvLessonBody(l,false));
    c.appendChild(more);c.appendChild(lvQuiz(l,function(ok){if(ok)right++;nb.hidden=false;more.hidden=false}));c.appendChild(nb);wrap.appendChild(c);
  }
  next();
}
function lvLibrary(v){
  var f=UI.lvC||"all",box=h("div","lv-lib"),inp=h("input",{type:"text",id:"lvFind",placeholder:"Search lessons","aria-label":"Search lessons",value:UI.lvQ||"",oninput:function(e){UI.lvQ=e.target.value;paint()}});
  v.appendChild(h("div","lv-find",lvChips([["all","All"],["AMD","AMD"],["LIT","LIT"],["PO3","PO3"],["QT","QT"]],f,function(x){f=UI.lvC=x||"all";paint()},"Concept"),inp));v.appendChild(box);
  function paint(){clear(box);var q=(UI.lvQ||"").toLowerCase(),L=LS.filter(function(l){return (f==="all"||l[1]===f)&&(!q||(l[2]+l[3]+l[4]+l[5]).toLowerCase().indexOf(q)>=0)});
    if(!L.length)box.appendChild(h("p","note","No lesson matches that. Try a shorter word."));
    L.forEach(function(l){var s=S.ar.learn[l[0]],lv=s?s.b:0,d=h("details","card lv-ld",h("summary",null,h("span",null,l[2],h("small",null,LV_CN[l[1]])),h("span",{class:"lv-mem",title:"Memory level "+lv+" of 5","aria-label":"Memory level "+lv+" of 5"},[1,2,3,4,5].map(function(k){return h("i",{class:k<=lv?"on":""})}))));
      d.addEventListener("toggle",function(){if(d.open&&d.children.length<2)d.appendChild(lvLessonBody(l,true))});box.appendChild(d)})}
  paint();
}

/* ---------- PO3 trainer: generated price, practises sequence and patience ---------- */
var TR=null,trTimer=null;
function lvPlayStop(){clearInterval(trTimer);trTimer=null}
function trNew(){
  var b=Math.random()<.5?1:-1,x=Math.random(),kind=x<.45?"clean":x<.68?"double":"fail",c=[],R=Math.random;
  function to(v,n,ns){var a=c.length?c[c.length-1]:0;for(var i=1;i<=n;i++)c.push(a+(v-a)*i/n+(i<n?(R()-.5)*ns:0))}
  for(var i=0,n=16+Math.floor(R()*5);i<n;i++)c.push(Math.max(-8,Math.min(8,Math.sin(i*1.25+R())*7+(R()-.5)*4)));
  var acc=c.length,deep=-(21+R()*6);
  to(-6,2,1);to(deep,3+Math.floor(R()*3),3);
  if(kind==="fail"){to(-14.5,4,1.5);to(-34,5,3);to(-28,3,2);to(-62,9,4)}
  else{
    if(kind==="double"){to(-4,4,2);to(-8,2,1.5);to(deep-9,6,3)}
    to(-6.5,3,1);to(6,2,2);to(-3,3,2);to(22,6,4);to(17,2,2);to(46,8,4);
  }
  var bars=[],prev=c[0]-1;c.forEach(function(cl,i){var o=prev,w=i<acc?2:3.2,hi=Math.max(o,cl)+R()*w,lo=Math.min(o,cl)-R()*w;if(i<acc){hi=Math.min(hi,10);lo=Math.max(lo,-10)}bars.push(b>0?{o:o,h:hi,l:lo,c:cl}:{o:-o,h:-lo,l:-hi,c:-cl});prev=cl});
  var A=bars.slice(0,acc),rh=Math.max.apply(null,A.map(function(z){return z.h})),rl=Math.min.apply(null,A.map(function(z){return z.l}));
  for(i=acc;i<bars.length&&(b>0?bars[i].c>rl:bars[i].c<rh);i++){if(b>0)bars[i].l=Math.max(bars[i].l,rl);else bars[i].h=Math.min(bars[i].h,rh)}
  TR={b:b,kind:kind,bars:bars,acc:acc,rh:rh,rl:rl,tgt:40*b,n:acc-6,pos:null,done:null};
}
/* what had price shown by bar n? 0 range, 1 swept against bias, 2 closed back inside after the sweep */
function trState(n){var s=0;for(var i=TR.acc;i<n;i++){var z=TR.bars[i],sw=TR.b>0?z.l<TR.rl:z.h>TR.rh,inn=TR.b>0?z.c>TR.rl:z.c<TR.rh,out=!inn;if(s<1&&sw)s=1;if(s>=1){if(out)s=1;else if(s===1&&inn)s=2}}return s}
function trChart(){
  var B=TR.bars.slice(0,TR.n),W=680,H=340,ml=8,mr=64,all=TR.bars.length,lo=Math.min(TR.rl-14,Math.min.apply(null,B.map(function(z){return z.l}))-4),hi=Math.max(TR.rh+14,Math.max.apply(null,B.map(function(z){return z.h}))+4);
  if(TR.pos||TR.done){lo=Math.min(lo,TR.pos?TR.pos.stop-4:lo,TR.b<0?TR.tgt-4:lo);hi=Math.max(hi,TR.pos?TR.pos.stop+4:hi,TR.b>0?TR.tgt+4:hi)}
  var X=function(i){return ml+(W-ml-mr)*(i+.5)/all},Y=function(v){return 10+(H-20)*(1-(v-lo)/(hi-lo))},bw=Math.max(3,(W-ml-mr)/all*.62),svg=sv("svg",{viewBox:"0 0 "+W+" "+H,class:"lv-tr",role:"img","aria-label":"Generated price chart, "+B.length+" bars shown"});
  svg.appendChild(sv("rect",{x:X(0)-bw,y:Y(TR.rh),width:X(TR.acc-1)-X(0)+bw*2,height:Y(TR.rl)-Y(TR.rh),class:"lv-rng"}));
  function line(v,t,k){svg.appendChild(sv("line",{x1:ml,x2:W-mr,y1:Y(v),y2:Y(v),class:"lv-ln "+(k||"")}));svg.appendChild(stx(W-mr+5,Y(v)+4,t,"start",{class:"lv-lt"}))}
  line(TR.rh,"High");line(TR.rl,"Low");if(TR.pos||TR.done)line(TR.tgt,"Draw","t");if(TR.pos){line(TR.pos.e,"Entry","e");line(TR.pos.stop,"Stop","s")}
  B.forEach(function(z,i){var up=z.c>=z.o,col=up?"var(--win)":"var(--loss)";svg.appendChild(sv("line",{x1:X(i),x2:X(i),y1:Y(z.h),y2:Y(z.l),style:"stroke:"+col+";stroke-width:1.3"}));svg.appendChild(sv("rect",{x:X(i)-bw/2,y:Y(Math.max(z.o,z.c)),width:bw,height:Math.max(1.5,Math.abs(Y(z.o)-Y(z.c))),rx:1,style:"fill:"+(up?"var(--bg)":col)+";stroke:"+col+";stroke-width:1.3"}))});
  return svg;
}
var TR_G={early:["Too early","You entered before any sweep. Inside the range you are the liquidity."],unconf:["Unconfirmed","The sweep had happened, but price had not closed back inside the range. This is guessing where the leg ends."],conf:["Good sequence","Swept, closed back, then entered. Whatever the result, this is the entry your rules ask for."],against:["Against the bias","The higher timeframe pointed the other way."]};
function lvTrainer(v){
  lvInit();if(!TR)trNew();
  var chart=h("div"),msg=h("div",{class:"lv-tm","aria-live":"polite"}),ctl=h("div","lv-btns"),sc=h("div"),c=lvCard("Spot the manipulation",h("span","lv-tag","Generated price"));
  c.appendChild(h("p","lv-sub"));c.appendChild(chart);c.appendChild(ctl);c.appendChild(msg);
  v.appendChild(h("div","lv-2 lv-trw",c,h("div","lv-col",sc)));
  function B(t,f,p,dis){return h("button",{class:"btn"+(p?" pri":""),type:"button",disabled:!!dis,onclick:f},t)}
  function score(k,val){var D=S.ar.drill,x=D[k]=D[k]||[0,0];x[0]++;x[1]=+(x[1]+val).toFixed(2);persist()}
  function enter(side){
    var i=TR.n-1,e=TR.bars[i].c,seen=TR.bars.slice(0,TR.n),st=side>0?Math.min.apply(null,seen.map(function(z){return z.l}))-1:Math.max.apply(null,seen.map(function(z){return z.h}))+1,s=trState(TR.n);
    var risk=Math.abs(e-st),tp=side===TR.b?TR.tgt:e+side*risk*2;if(side===TR.b&&(tp-e)*side<=0)tp=e+side*risk;
    TR.pos={side:side,e:e,stop:st,tp:tp,risk:risk,g:side!==TR.b?"against":s===0?"early":s===1?"unconf":"conf"};
    lvPlayStop();trTimer=setInterval(function(){step(true)},still()?1:130);paint();
  }
  function step(auto){
    if(TR.done)return;
    if(TR.n>=TR.bars.length){finish(TR.pos?(TR.bars[TR.n-1].c-TR.pos.e)*TR.pos.side/TR.pos.risk:null);return}
    TR.n++;var z=TR.bars[TR.n-1],p=TR.pos;
    if(p){if(p.side>0?z.l<=p.stop:z.h>=p.stop){finish(-1);return}if(p.side>0?z.h>=p.tp:z.l<=p.tp){finish(Math.abs(p.tp-p.e)/p.risk);return}}
    paint();
  }
  function finish(r){
    lvPlayStop();if(TR.pos){TR.done={r:r,g:TR.pos.g};score(TR.pos.g,r)}else{var ok=TR.kind==="fail";TR.done={r:null,g:"pass",ok:ok};score("pass",ok?1:0)}
    TR.n=TR.pos?TR.n:TR.bars.length;paint();
  }
  function paint(){
    c.querySelector(".lv-sub").textContent="Higher timeframe is "+(TR.b>0?"bullish":"bearish")+". The range is marked. Let the bars print, and enter only when your sequence is complete.";
    clear(chart).appendChild(trChart());clear(ctl);clear(msg);
    if(TR.done){
      var D=TR.done,g=TR_G[D.g];
      msg.appendChild(D.g==="pass"?h("div",null,h("b",null,D.ok?"Right to stand aside":"The model did appear"),h("p",null,D.ok?"Price never closed back inside the range, so the manipulation was never confirmed.":"There was a sweep and a close back inside before the move. Look for that bar on the chart.")):
        h("div",null,h("b",null,g[0]+", "+arRf(D.r)),h("p",null,g[1]+(TR.kind==="double"?" This one purged twice.":TR.kind==="fail"?" This leg was a real expansion and never closed back inside.":""))));
      ctl.appendChild(B("Next chart",function(){trNew();paint()},true));
    }else if(TR.pos)ctl.appendChild(h("span","note","In the trade. Stop and target are fixed."));
    else{
      ctl.appendChild(B(trTimer?"Pause":"Play",function(){if(trTimer)lvPlayStop();else trTimer=setInterval(function(){step()},650);paint()},true));
      ctl.appendChild(B("Next bar",function(){lvPlayStop();step()}));ctl.appendChild(B("Long",function(){enter(1)}));ctl.appendChild(B("Short",function(){enter(-1)}));ctl.appendChild(B("Stand aside",function(){lvPlayStop();finish(null)}));
    }
    var D2=S.ar.drill,tot=0;["conf","unconf","early","against","pass"].forEach(function(k){tot+=(D2[k]||[0])[0]});
    clear(sc);var s=lvCard("Your sequence record",h("span","note",tot+" charts"));
    s.appendChild(h("table","lv-tb",h("thead",null,h("tr",null,h("th",null,"Decision"),h("th","r","Count"),h("th","r","Result"))),h("tbody",null,[["conf","Swept and closed back"],["unconf","Swept only"],["early","Before the sweep"],["against","Against bias"],["pass","Stood aside"]].map(function(k){var x=D2[k[0]]||[0,0];return h("tr",null,h("td",null,k[1]),h("td","r",String(x[0])),h("td","r",x[0]?(k[0]==="pass"?x[1]+" right":arRf(x[1]/x[0])+" avg"):"—"))}))));
    s.appendChild(h("p","note","Prices here are generated, not market data. The mix of outcomes is made up, so read this as practice in waiting and not as proof of an edge."));sc.appendChild(s);
  }
  paint();
}

function lvRng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* draw(rng) gives one trade in dollars; returns share of runs that reach the target, hit the drawdown, or neither */
function lvSim(draw,mult,o){
  var R=lvRng(20261222),N=o.runs||4000,p=0,b=0,tr=[];
  for(var i=0;i<N;i++){var eq=0,pk=0,done=0;for(var k=1;k<=o.trades;k++){eq+=draw(R)*mult;if(eq>pk)pk=eq;var fl=o.trail?Math.min(pk-o.dd,0):-o.dd;if(eq<=fl){b++;done=1;break}if(eq>=o.target){p++;tr.push(k);done=1;break}}}
  tr.sort(function(a,c){return a-c});return {pass:p/N,bust:b/N,open:Math.max(0,1-p/N-b/N),med:tr.length?tr[Math.floor(tr.length/2)]:null};
}
function lvRenderSim(v){
  lvInit();var pn=A.J.filter(function(e){return e.traded&&e.pnl!=null}).map(function(e){return e.pnl}),w=pn.filter(function(x){return x>0}),l=pn.filter(function(x){return x<0}),enough=pn.length>=20;
  var c=UI.lvS=UI.lvS||{src:enough?"led":"man",target:3000,dd:2000,trail:"t",trades:100,wr:w.length+l.length?Math.round(100*w.length/(w.length+l.length)):40,aw:w.length?Math.round(avg(w)):200,al:l.length?Math.round(-avg(l)):100};
  var out=h("div","lv-col"),f=lvCard("Account and days"),man=h("div",{hidden:c.src!=="man"});
  function num(k,t,step){return h("label","lv-ask",h("span","lv-l",t),h("input",{type:"number",id:"lvS"+k,min:"0",step:step||"any",inputmode:"decimal",value:c[k],oninput:function(e){c[k]=Math.max(0,+e.target.value||0);clearTimeout(lvRenderSim.t);lvRenderSim.t=setTimeout(run,250)}}))}
  if(pn.length)f.appendChild(lvAsk("Days to draw from",lvChips([["led","My "+pn.length+" journal days"],["man","Averages I enter"]],c.src,function(x){c.src=x||"led";man.hidden=c.src!=="man";run()},"Day source")));
  man.appendChild(h("div","lv-g3",num("wr","Win rate %"),num("aw","Average win $"),num("al","Average loss $")));f.appendChild(man);
  f.appendChild(h("div","lv-g3",num("target","Profit target $"),num("dd","Max drawdown $"),num("trades","Trading days")));
  f.appendChild(lvAsk("Drawdown type",lvChips([["t","Trailing, locks at start"],["s","Static"]],c.trail,function(x){c.trail=x||"t";run()},"Drawdown type")));
  f.appendChild(h("p","note","These are example limits. Enter your firm's own. Trailing is measured on daily results here. Firms that trail on open profit are stricter."));
  function run(){
    clear(out);if(!(c.target>0&&c.dd>0&&c.trades>0)){out.appendChild(h("section","card lv-c",h("p",null,"Enter a target, a drawdown and a number of days.")));return}
    var wr=Math.min(100,c.wr)/100,draw=c.src==="led"&&pn.length?function(R){return pn[Math.floor(R()*pn.length)]}:function(R){return R()<wr?c.aw:-c.al};
    var o={target:c.target,dd:c.dd,trail:c.trail!=="s",trades:Math.min(1000,Math.round(c.trades))},rows=[.25,.5,1,1.5,2].map(function(m){return {m:m,r:lvSim(draw,m,o)}}),cur=rows[2].r,best=rows.slice().sort(function(a,b){return b.r.pass-a.r.pass})[0];
    var ev=c.src==="led"&&pn.length?avg(pn):wr*c.aw-(1-wr)*c.al,q=c.src==="led"&&pn.length?l.length/pn.length:1-wr;
    var a=lvCard("At your usual size, "+Math.round(cur.pass*100)+"% of accounts reach the target");
    a.appendChild(h("p","lv-sub",Math.round(cur.bust*100)+"% hit the drawdown first."+(best.m!==1&&best.r.pass-cur.pass>.03?" At "+best.m+"× size, "+Math.round(best.r.pass*100)+"% reach it.":"")+(ev<=0?" These days lose money on average, so no size fixes them.":"")));
    a.appendChild(h("div","lv-key",[["y","Target reached"],["o","Still open"],["n","Drawdown hit"]].map(function(x){return h("span",null,h("i",{class:x[0]}),x[1])})));
    var tb=h("div","lv-st");rows.forEach(function(x){var r=x.r;tb.appendChild(h("div",{class:"lv-sr"+(x.m===1?" cur":""),title:x.m+"× size: "+fmtPct(r.pass,1)+" target, "+fmtPct(r.open,1)+" open, "+fmtPct(r.bust,1)+" drawdown"},h("b",null,x.m+"×"),h("div","lv-sb",[["y",r.pass],["o",r.open],["n",r.bust]].map(function(s){return s[1]>.002?h("i",{class:s[0],style:{flexGrow:String(s[1])}}):null})),h("span",null,fmtPct(r.pass)+" / "+fmtPct(r.bust))))});a.appendChild(tb);
    a.appendChild(h("p","note","Right column: target reached / drawdown hit. "+(cur.med?"Median "+cur.med+" days to the target at 1×. ":"")+"4,000 simulated accounts per row."));out.appendChild(a);
    var k=lvCard("What to expect along the way"),N=o.trades,st=[3,5,7].map(function(n){return [n,lvRun(q,n,N)]});
    k.appendChild(h("div","lv-kp",st.map(function(x){return h("div",null,h("b",null,fmtPct(x[1])),h("span",null,x[0]+" losing days in a row"),h("small",null,"at least once in "+N+" days"))})));
    k.appendChild(h("p","lv-sub","Average per day: "+fmtMoney(Math.round(ev),true)+". A streak like these is normal for your loss rate of "+fmtPct(q)+", so size for it."));
    k.appendChild(h("p","note","The model assumes each day is independent and that future days look like the ones fed in. It ignores daily loss limits and consistency rules. "+(c.src==="led"&&pn.length<100?"With "+pn.length+" days, a few large wins and losses carry a lot of weight.":"")));out.appendChild(k);
  }
  v.appendChild(h("div","lv-2 lv-sim",h("div","lv-col",f),out));run();
}
/* probability of at least one run of n losses in N trades, exact */
function lvRun(q,n,N){var s=[];for(var i=0;i<n;i++)s.push(0);s[0]=1;var hit=0;for(var t=0;t<N;t++){var x=[],tot=0;for(i=0;i<n;i++)tot+=s[i];x[0]=tot*(1-q);for(i=1;i<n;i++)x[i]=s[i-1]*q;hit+=s[n-1]*q;s=x}return hit}

/* New York time, or the time the dial is dragged to */
function stEt(){var e=lvET();if(ST.scrub!=null){e.since=ST.scrub;e.sec=Math.floor(lvClockAt(ST.scrub));e.scrub=true}return e}
/* ============ market clock: drag to look ahead ============ */
function stScrubSet(s){s=s==null?null:Math.max(0,Math.min(82799,s));var a=ST.scrub==null?null:Math.floor(ST.scrub/337.5);if(s!=null&&a!==Math.floor(s/337.5))stSay();ST.scrub=s;lvTick();stWake()}
function stDial(rings){
  var svg=rings.el,drag=null,R=[166,140,114,88];
  var say=h("p",{class:"st-say","aria-live":"polite"}),back=h("button",{type:"button",class:"btn sm",hidden:true,onclick:function(){stScrubSet(null)}},"Back to now"),
      next=h("button",{type:"button",class:"btn sm",onclick:function(){var e=stEt(),w=lvWindows(Object.assign({},e,{since:Math.floor(e.since)})).filter(function(w){return w.start>e.since})[0]||lvWindows({tkey:e.tkey,since:0})[0];if(w)stScrubSet(w.ns)}},"Next alignment");
  svg.setAttribute("tabindex","0");
  function pol(e){var r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*360-180,y=(e.clientY-r.top)/r.height*360-180;return {r:Math.hypot(x,y),a:Math.atan2(y,x)}}
  svg.addEventListener("pointerdown",function(e){
    var p=pol(e),dot=e.target.classList.contains("st-hit"),i;if(p.r<72||p.r>182)return;if(e.pointerType!=="mouse"&&!dot)return;
    i=R.reduce(function(b,v,n){return Math.abs(v-p.r)<Math.abs(R[b]-p.r)?n:b},0);var now=stEt();
    drag={i:i,a:p.a,s:now.since};try{svg.setPointerCapture(e.pointerId)}catch(x){}
    if(!dot){var c=LV_CY[i],f=((p.a+Math.PI/2)/(2*Math.PI)+1)%1;drag.s=Math.floor(now.since/c[2])*c[2]+f*c[2];stScrubSet(drag.s)}
    e.preventDefault();
  });
  svg.addEventListener("pointermove",function(e){if(!drag)return;var a=pol(e).a,d=a-drag.a;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;drag.a=a;drag.s=Math.max(0,Math.min(82799,drag.s+d/(2*Math.PI)*LV_CY[drag.i][2]));stScrubSet(drag.s)});
  ["pointerup","pointercancel"].forEach(function(n){svg.addEventListener(n,function(){drag=null})});
  svg.addEventListener("keydown",function(e){var k={ArrowRight:337.5,ArrowLeft:-337.5,ArrowUp:1350,ArrowDown:-1350}[e.key];if(e.key==="Escape"&&ST.scrub!=null){stScrubSet(null);e.stopPropagation()}if(!k)return;e.preventDefault();stScrubSet(stEt().since+k)});
  return {el:h("div","st-scrub",say,h("div","row",next,back)),paint:function(e,open){
    var on=ST.scrub!=null,n=on?lvWindows(e).filter(function(w){return w.now})[0]:null;back.hidden=!on;svg.classList.toggle("scrub",on);
    say.textContent=on?lvHM(Math.floor(e.sec))+" ET"+(lvShiftMin()?", "+lvLocal(Math.floor(e.sec))+" for you":"")+". "+(n?(n.all?"All three in Q"+n.q+".":"90-minute and micro both in Q"+n.q+"."):"Not aligned."):open?"Drag a dot around its ring to look ahead.":"Market closed. Look through the day with Next alignment."}};
}


/* ============ one ticking set of parts per page ============ */
var parts=[],timer=null;
function lvTick(){parts=parts.filter(function(p){return p.el.isConnected});if(!parts.length){clearInterval(timer);timer=null;return}
  var live=lvET(),lo=lvMarket(live).open,e=stEt(),open=ST.scrub!=null||lo;parts.forEach(function(p){if(p.live)p.paint(live,lo);else p.paint(e,open)})}
function mount(list){parts=parts.concat(list);if(!timer)timer=setInterval(lvTick,1000);requestAnimationFrame(lvTick)}
function clockCard(full){
  var rings=lvRings(),dial=stDial(rings),al=lvAlignBox(),c=lvCard("Market clock",full?null:h("a",{href:"#cycles",class:"lv-tag"},"All cycles"),"lv-clock");al.live=true;
  c.appendChild(h("div","lv-cw",h("div",null,rings.el,dial.el),al.el));mount([rings,dial,al]);return c;
}
/* ---------- ready check: four facts, no opinion on direction ---------- */
function newsNear(){var t=lvNow();return A.newsFor(lvET().key).filter(function(n){return n.impact==="High"&&Math.abs(new Date(n.date)-t)<=15*6e4})[0]}
function gateRows(){
  var e=lvET(),mk=lvMarket(e),w=mk.open?lvWindows(e):[],n=w.filter(function(x){return x.now})[0],nx=w.filter(function(x){return !x.now&&!x.past})[0],near=newsNear(),have=(A.CAL.events||[]).length,
      items=A.content().checklist,ck=A.store.get("check."+A.iso(new Date()),{}),done=items.filter(function(_,i){return ck[i]}).length;
  return [{ok:mk.open,stop:!mk.open,t:"Market is open",s:mk.open?(mk.hol&&mk.hol.note||""):mk.why},
    {ok:have&&!near,stop:!!near,t:"No red folder news within 15 minutes",s:near?near.title+" at "+A.fmtTime(new Date(near.date),"America/New_York")+" ET":have?"":"News calendar has not loaded. Press Sync."},
    {ok:items.length>0&&done===items.length,t:"Checklist complete",s:done+" of "+items.length,go:"#playbook"},
    {ok:!!n,t:"90-minute and micro aligned",s:n?"Both in Q"+n.q+(n.all?", with nano":""):nx?"Q"+nx.q+" in "+lvDur(nx.start-e.since):"No window left today",go:"#cycles"}];
}
function gateCard(){
  var c=lvCard("","","lv-gate"),ic=h("div",{class:"lv-ic","aria-hidden":"true"}),hd=h("h2"),sub=h("p"),ls=h("div"),sig="";
  c.appendChild(h("div","lv-gh",ic,h("div",null,hd,sub)));c.appendChild(ls);
  mount([{el:c,live:true,paint:function(){var R=gateRows(),k=JSON.stringify(R);if(k===sig)return;sig=k;
    var bad=R.filter(function(r){return r.stop})[0],n=R.filter(function(r){return r.ok}).length,st=bad?"stop":n===4?"go":"wait";c.dataset.st=st;
    ic.textContent=st==="go"?"\u2713":st==="stop"?"\u00d7":n+"/4";hd.textContent=st==="go"?"Ready. Read the chart":st==="stop"?"Stand aside":"Not yet";
    sub.textContent=st==="go"?"Time, news and checklist agree. The setup still has to be there.":bad?(bad.s||bad.t):R.filter(function(r){return !r.ok}).length+" of 4 still open";
    clear(ls);R.forEach(function(r){ls.appendChild(h(r.go?"a":"div",{class:"lv-row"+(r.ok?" ok":""),href:r.go||null},h("i"),h("span",null,r.t),h("em",null,r.s)))})}}]);
  return c;
}
function lvLessonCard(l){
  var n=lvStreak(),c=lvCard(l[2],h("span","lv-tag",LV_CN[l[1]]),"lv-lesson"),rules=A.content().rules||[];
  c.insertBefore(h("div","lv-l","Lesson of the day"+(n?" · "+n+"-day streak":"")),c.firstChild);c.appendChild(lvLessonBody(l,true));
  if(rules.length)c.appendChild(h("p","lv-rule",h("b",null,"Your rule for today"),rules[lvDayNum()%rules.length]));
  c.appendChild(h("a",{class:"btn sm",href:"#learn/library"},"All lessons"));return c;
}
/* ============ pages ============ */
A.VIEWS.cycles=function(main){
  main.innerHTML=A.topbar("Cycles","Every quarter from yearly to nano, by the New York clock. You read the phase on the chart.");A.wireTopbar(main);
  var cy=lvCycles(),c=lvCard("Every cycle now",null,"lv-all");c.appendChild(cy.el);mount([cy]);main.appendChild(h("div","lv-2 lv-cyp",clockCard(true),c));
};
A.VIEWS.learn=function(main,rest){
  lvPlayStop();var due=lvDue().length,m=Object.keys(S.ar.learn).filter(function(k){return S.ar.learn[k].b>=3}).length,T=[["review","Review"],["library","Library"],["trainer","PO3 trainer"]],t=T.some(function(x){return x[0]===rest[0]})?rest[0]:"review";
  main.innerHTML=A.topbar("Learn",m+" of "+LS.length+" lessons held in memory. AMD, LIT, PO3 and a bit of Quarterly Theory.");A.wireTopbar(main);
  if(rest[1]){UI.lvC="all";UI.lvQ=(LS.filter(function(l){return l[0]===rest[1]})[0]||["","",""])[2]}
  main.appendChild(h("div","seg lv-seg",T.map(function(x){return h("button",{type:"button",class:x[0]===t?"on":"",onclick:function(){UI.lvQ="";location.hash="#learn/"+x[0]}},x[1]+(x[0]==="review"&&due?" ("+due+")":""))})));
  ({review:lvReview,library:lvLibrary,trainer:lvTrainer})[t](main);if(rest[1]){var d=main.querySelector(".lv-ld");if(d)d.open=true}
};
A.VIEWS.sim=function(main){main.innerHTML=A.topbar("Risk Simulator","What position size does to an account, using your own journal.");A.wireTopbar(main);lvRenderSim(main)};
A.hooks.route.unshift(function(v,main){if(v!=="learn")lvPlayStop();if(v!=="home"&&v!=="cycles")ST.scrub=null;
  if(v!=="home")return;[["clock",clockCard()],["gate",gateCard()],["lesson",lvLessonCard(lvTodayLesson())]].forEach(function(x){x[1].dataset.w=x[0];main.appendChild(x[1])})});
Object.assign(NQ,{h:h,add:add,clear:clear,ST:ST,et:lvET,eff:stEt,market:lvMarket,windows:lvWindows,CY:LV_CY,HT:LV_HT,high:lvHigh,quarter:lvQuarter,hm:lvHM,clockAt:lvClockAt,dur:lvDur,rings:lvRings,lessons:LS,scrub:stScrubSet,sim:lvSim,run:lvRun,gate:gateRows,store:S.ar});
})();
