(()=>{"use strict";
const $=id=>document.getElementById(id),db=window.supabase?.createClient(window.FIELDZERO_CONFIG.SUPABASE_URL,window.FIELDZERO_CONFIG.SUPABASE_ANON_KEY);
const safe=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=x=>x==null?"Not classified":"Rs. "+Number(x).toLocaleString("en-LK",{minimumFractionDigits:2,maximumFractionDigits:2});
const title=x=>({landowner:"Landowner",manager:"Manager",owner:"Owner"}[x]||x);
const monthNow=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Colombo",year:"numeric",month:"2-digit"}).format(new Date()).replace(/[^0-9-]/g,"");
const currentMonth=/^\d{4}-\d{2}$/.test(monthNow)?monthNow:new Date().toISOString().slice(0,7);
let offset=0,report=null,req=0,recordOffset=0,recordReq=0;
$("month").value=currentMonth;$("rateForm").elements.effective.value=currentMonth;
const roleHint=new URLSearchParams(location.search).get("role");
const partnerView=roleHint==="landowner"||roleHint==="manager";
const normalizeMobile=raw=>{let n=String(raw||"").trim().replace(/[\s()-]/g,"");if(/^07\d{8}$/.test(n))n="+94"+n.slice(1);else if(/^947\d{8}$/.test(n))n="+"+n;return /^\+947\d{8}$/.test(n)?n:null;};
async function mobileAlias(mobile){const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("fieldzero-partner-v1:"+mobile)))).map(n=>n.toString(16).padStart(2,"0")).join("").slice(0,48);return digest+"@fieldzero-partner.invalid";}
if(["landowner","manager","owner"].includes(roleHint))$("loginTitle").textContent=title(roleHint)+" finance sign in";
if(partnerView){
 document.body.classList.add("partner-simple");
 $("loginTitle").textContent=roleHint==="landowner"?"ඉඩම් හිමිකරු / Landowner":"කළමනාකරු / Manager";
 $("loginHelp").textContent="ඔබගේ දුරකථන අංකය සහ මුරපදය ඇතුළත් කරන්න. / Enter your mobile number and password.";
 $("loginIdentifierLabel").textContent="දුරකථන අංකය / Mobile number";
 $("loginIdentifier").type="tel";$("loginIdentifier").inputMode="tel";$("loginIdentifier").placeholder="07XXXXXXXX";
 $("loginPasswordLabel").textContent="මුරපදය / Password";
 $("loginButton").textContent="ඇතුළුවන්න / SIGN IN";
 $("forgotHelp").hidden=false;
}
const status=t=>$("status").textContent=t||"";
const card=(label,value,note="",cls="")=>'<article class="finance-card '+cls+'"><span>'+safe(label)+'</span><b>'+safe(value)+'</b><small>'+safe(note)+'</small></article>';
const table=(headers,rows)=>rows.length?'<table><thead><tr>'+headers.map(h=>'<th>'+safe(h)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join("")+'</tr>').join("")+'</tbody></table>':'<p class="hint">No records for this period.</p>';
const cells=(...v)=>v.map(safe);
function showReport(r){
 $("identity").textContent=title(r.role)+" / "+(r.owner?"FULL OWNER ACCESS":"READ-ONLY ACCESS");
 $("field").textContent=r.field_name+" · LKR · "+$("month").value;
 $("shareLabel").textContent=partnerView?"ඔබගේ ඇස්තමේන්තුගත ලාභ කොටස / YOUR ESTIMATED SHARE":title(r.role).toUpperCase()+" ESTIMATED SHARE";$("myShare").textContent=money(r.my_share);
 $("shareBar").replaceChildren(...[r.landowner_pct,r.manager_pct,r.owner_pct].map(p=>{let i=document.createElement("i");i.style.width=Number(p)+"%";return i;}));
 $("shareBreakdown").innerHTML=card("Landowner · "+r.landowner_pct+"%",money(r.landowner_share))+card("Manager · "+r.manager_pct+"%",money(r.manager_share))+card("Owner · "+r.owner_pct+"%",money(r.owner_share));
 $("kpis").innerHTML=card("Total income received",money(r.income),"Cashbook receipts")+card("Total expenses",money(r.expenses),"Recorded cash outflows")+card("Gross profit",money(r.gross_profit),r.gross_profit==null?"Classify all expenses first":"Income less direct costs")+card("Net cash profit",money(r.net_profit),"Income less expenses",r.net_profit<0?"loss":"net")+card("Direct costs",money(r.direct_cost),"Unclassified: "+money(r.unclassified_expenses))+card("Distributable profit",money(r.distributable),"Zero if loss")+card("Invoiced sales",money(r.invoiced_sales),"Selected month")+card("Unpaid invoice balances",money(r.outstanding),"Current, all dates")+card("Net margin",r.income>0?(100*r.net_profit/r.income).toFixed(1)+"%":"—","Net cash profit / income");
 $("lifetime").innerHTML=card("Total income",money(r.life_income))+card("Total expenses",money(r.life_expenses))+card("Net cash profit",money(r.life_net),"All recorded dates",r.life_net<0?"loss":"net");
 const max=Math.max(1,...r.monthly.flatMap(x=>[Number(x.income),Number(x.expenses)]));
 $("chart").innerHTML=r.monthly.length?'<p class="hint">Income (green) / Expenses (brown)</p>'+r.monthly.map(x=>'<div class="chart-row"><span>'+safe(x.period.slice(0,7))+'</span>'+[["",x.income],["exp",x.expenses]].map(([cls,val])=>'<div class="bar-track '+cls+'"><i style="width:'+Math.max(0,Math.min(100,100*Number(val)/max))+'%"></i><span>'+safe(Number(val).toLocaleString("en-LK"))+'</span></div>').join("")+'</div>').join(""):'<p class="hint">No transactions recorded yet.</p>';
 $("categories").innerHTML=table(["Type","Category","Amount"],r.categories.map(x=>cells(x.entry_type,x.category,money(x.amount))));
 $("transactions").innerHTML=table(["Date","Type","Category","Description","Amount","Method",...(r.owner?["Cost classification"]:[])],r.transactions.map(x=>[...cells(x.entry_date,x.entry_type,x.category,x.description,money(x.amount),x.payment_method),...(r.owner?[x.entry_type==="expense"?'<select aria-label="Expense classification" data-class="'+safe(x.id)+'"><option value="">Unclassified</option><option value="direct" '+(x.cost_type==="direct"?"selected":"")+'>Direct cost</option><option value="overhead" '+(x.cost_type==="overhead"?"selected":"")+'>Overhead</option></select>':"—"]:[])]));
 $("pageInfo").textContent=r.entry_count?String(offset+1)+"–"+Math.min(offset+100,r.entry_count)+" of "+r.entry_count+" transactions":"No transactions";$("prev").disabled=offset===0;$("next").disabled=offset+100>=r.entry_count;
 if($("recordDetails").open)loadRecords();
 $("accounts").innerHTML=table(["Account","Type","Book balance","Status"],r.accounts.map(x=>cells(x.account_name,x.account_type,money(x.book_balance),x.active?"Active":"Inactive")));
 $("ownerTools").hidden=!r.owner;$("adminLink").hidden=!r.owner;
 $("transactions").querySelectorAll("[data-class]").forEach(el=>el.addEventListener("change",async()=>{el.disabled=true;const q=el.value?db.from("fz_profit_cost_class").upsert({cashbook_id:el.dataset.class,cost_type:el.value}):db.from("fz_profit_cost_class").delete().eq("cashbook_id",el.dataset.class);const {error}=await q;if(error)status(error.message);await load(false);}));
}
async function loadRecords(){
 if(!report)return;
 const request=++recordReq,kind=$("recordKind").value,month=$("month").value;
 $("recordInfo").textContent="Loading register…";$("recordPrev").disabled=true;$("recordNext").disabled=true;
 const {data,error}=await db.rpc("fz_profit_finance_records",{p_month:month+"-01",p_kind:kind,p_offset:recordOffset});if(request!==recordReq)return;
 if(error||!data){$("invoices").textContent="Register unavailable."; $("recordInfo").textContent=error?.message||"Try again.";return;}
 let headers,rows;
 if(kind==="invoices"){headers=["Invoice","Date","Status","Total","Paid","Balance"];rows=data.rows.map(x=>cells(x.invoice_number,x.invoice_date,x.status,money(x.total_amount),money(x.amount_paid),money(x.balance_due)));}
 else if(kind==="payments"){headers=["Receipt","Invoice","Date","Amount","Method","Account"];rows=data.rows.map(x=>cells(x.receipt_number,x.invoice_number,x.payment_date,money(x.amount),x.payment_method,x.account_name));}
 else{headers=["Account","Period start","Period end","Statement opening","Statement closing","Book closing","Difference","Status"];rows=data.rows.map(x=>cells(x.account_name,x.period_start,x.period_end,money(x.statement_opening),money(x.statement_closing),money(x.book_closing),money(x.difference),x.status));}
 $("invoices").innerHTML=table(headers,rows);
 $("recordInfo").textContent=data.count?String(recordOffset+1)+"–"+Math.min(recordOffset+100,data.count)+" of "+data.count+" records":"No records";
 $("recordPrev").disabled=recordOffset===0;$("recordNext").disabled=recordOffset+100>=data.count;
}
async function loadOwner(r){
 const [rates,roles]=await Promise.all([db.from("fz_profit_share_rates").select("*").order("effective_month",{ascending:false}),db.from("fz_profit_partners").select("*").order("role_key")]);if(rates.error||roles.error){status((rates.error||roles.error).message);return;}
 $("rateForm").elements.landowner.value=r.landowner_pct;$("rateForm").elements.manager.value=r.manager_pct;
 $("rateHistory").innerHTML=table(["Effective month","Landowner","Manager","Owner"],rates.data.map(x=>cells(x.effective_month==="1900-01-01"?"Default":x.effective_month.slice(0,7),x.landowner_pct+"%",x.manager_pct+"%",(100-x.landowner_pct-x.manager_pct).toFixed(2)+"%")));
 $("roles").innerHTML=roles.data.map(x=>'<div class="role-row"><div><b>'+safe(title(x.role_key)+" · "+x.display_name)+'</b><small>'+safe(x.mobile||x.email||"No account created")+' · '+(x.active?"Active":"Disabled")+'</small></div><div class="button-row">'+(x.user_id?'<button class="ghost" data-role="'+safe(x.role_key)+'" data-active="'+x.active+'">'+(x.active?"Disable":"Enable")+'</button><button class="ghost" data-reset="'+safe(x.role_key)+'">Reset password</button><button class="ghost" data-unlink="'+safe(x.role_key)+'">Unlink</button>':'')+'<a href="finance.html?role='+safe(x.role_key)+'" target="_blank" rel="noopener">Login page ↗</a></div></div>').join("");
 $("roles").querySelectorAll("[data-role]").forEach(el=>el.addEventListener("click",async()=>{el.disabled=true;const {error}=await db.from("fz_profit_partners").update({active:el.dataset.active!=="true"}).eq("role_key",el.dataset.role);if(error)status(error.message);await loadOwner(r);}));
 $("roles").querySelectorAll("[data-reset]").forEach(el=>el.addEventListener("click",async()=>{const password=prompt("New partner password (12–72 characters):");if(password===null)return;if(password.length<12||password.length>72){status("Use 12–72 characters.");return;}if(!confirm("Reset this partner's password?"))return;el.disabled=true;try{const {data,error}=await db.functions.invoke("fieldzero-profit-partner-admin",{body:{action:"reset_password",role:el.dataset.reset,password}});status(error?"Password reset failed. Please try again.":data.message);}finally{el.disabled=false;}}));
 $("roles").querySelectorAll("[data-unlink]").forEach(el=>el.addEventListener("click",async()=>{if(!confirm("Revoke this account’s finance access? Its login remains, but it cannot view finance reports."))return;const {error}=await db.from("fz_profit_partners").update({active:false,user_id:null,email:null,mobile:null}).eq("role_key",el.dataset.unlink);if(error)status(error.message);await loadOwner(r);}));
}
async function load(owner=true){
 const request=++req;const month=$("month").value;if(!/^\d{4}-\d{2}$/.test(month)){status("Choose a valid month.");return;}
 status("Loading financial report…");const {data,error}=await db.rpc("fz_profit_report",{p_month:month+"-01",p_offset:offset});if(request!==req)return;
 if(error||!data){report=null;$("dashboard").hidden=true;$("login").hidden=false;status(error?.message||"Finance report unavailable");return;}
 if(partnerView&&data.role!==roleHint){report=null;$("dashboard").hidden=true;$("login").hidden=false;status("This is a different account. Sign out and sign in with the correct partner account.");return;}report=data;$("dashboard").hidden=false;$("login").hidden=true;$("logout").hidden=false;showReport(data);status("");if(data.owner&&owner)await loadOwner(data);
}
async function session(){if(!db){status("Financial service unavailable.");return;}const {data}=await db.auth.getSession();if(data.session){$("logout").hidden=false;await load();}else{$("dashboard").hidden=true;$("login").hidden=false;$("logout").hidden=true;}}
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,fd=new FormData(form),b=form.querySelector("button");b.disabled=true;status("Signing in…");try{const identifier=String(fd.get("identifier")).trim(),mobile=normalizeMobile(identifier);if((partnerView||!identifier.includes("@"))&&!mobile){status("Enter a valid mobile number (07XXXXXXXX).");return;}const email=mobile?await mobileAlias(mobile):identifier;const {error}=await db.auth.signInWithPassword({email,password:String(fd.get("password"))});if(error){status(partnerView?"දුරකථන අංකය හෝ මුරපදය වැරදියි. / Check your mobile number and password.":error.message);return;}form.reset();await session();}finally{b.disabled=false;}});
$("logout").addEventListener("click",async()=>{await db.auth.signOut({scope:"local"});req++;recordReq++;report=null;for(const id of ["shareBreakdown","shareBar","kpis","lifetime","chart","categories","transactions","invoices","accounts","rateHistory","roles"])$(id).replaceChildren();$("myShare").textContent="—";$("dashboard").hidden=true;$("ownerTools").hidden=true;$("adminLink").hidden=true;$("login").hidden=false;$("logout").hidden=true;status("Signed out.");});
$("refresh").addEventListener("click",()=>load());$("month").addEventListener("change",()=>{offset=0;recordOffset=0;recordReq++;load();});$("prev").addEventListener("click",()=>{offset=Math.max(0,offset-100);load(false);});$("next").addEventListener("click",()=>{offset+=100;load(false);});
$("recordDetails").addEventListener("toggle",()=>{if($("recordDetails").open)loadRecords();});
$("recordKind").addEventListener("change",()=>{recordOffset=0;loadRecords();});
$("recordRefresh").addEventListener("click",()=>loadRecords());
$("recordPrev").addEventListener("click",()=>{recordOffset=Math.max(0,recordOffset-100);loadRecords();});
$("recordNext").addEventListener("click",()=>{recordOffset+=100;loadRecords();});
$("rateForm").addEventListener("submit",async e=>{e.preventDefault();const fd=new FormData(e.currentTarget),l=Number(fd.get("landowner")),m=Number(fd.get("manager")),effective=String(fd.get("effective"));if(!report?.owner||l<0||m<0||l+m>100||!/^\d{4}-\d{2}$/.test(effective)){status("Enter valid rates totaling no more than 100%.");return;}if(!confirm("Apply these rates from "+effective+"? This may recalculate estimates for that month and later months."))return;const {error}=await db.from("fz_profit_share_rates").upsert({effective_month:effective+"-01",landowner_pct:l,manager_pct:m});if(error){status(error.message);return;}await load();status("Share rates saved.");});
$("showLoginPassword").addEventListener("change",e=>{$("loginPassword").type=e.target.checked?"text":"password";});
$("showAccountPassword").addEventListener("change",e=>{$("accountPassword").type=e.target.checked?"text":"password";});
$("accountForm").addEventListener("submit",async e=>{e.preventDefault();if(!report?.owner)return;const form=e.currentTarget,fd=new FormData(form),b=form.querySelector("button");b.disabled=true;try{const {data,error}=await db.functions.invoke("fieldzero-profit-partner-admin",{body:{...Object.fromEntries(fd),mobile:normalizeMobile(fd.get("mobile"))||""}});if(error){let msg=error.message;try{msg=(await error.context.json()).error||msg;}catch{}status(msg);return;}form.reset();await loadOwner(report);status(data.message);}finally{b.disabled=false;}});
$("passwordForm").addEventListener("submit",async e=>{e.preventDefault();const {error}=await db.auth.updateUser({password:new FormData(e.currentTarget).get("password")});if(!error)e.currentTarget.reset();status(error?error.message:"Password updated.");});
$("export").addEventListener("click",()=>{if(!report)return;const cols=["entry_date","entry_type","category","description","amount","payment_method","cost_type"];const csv=x=>'"'+String(x??"").replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';const blob=new Blob([[cols.join(","),...report.transactions.map(x=>cols.map(k=>csv(x[k])).join(","))].join("\r\n")],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="fieldzero-"+$("month").value+"-page-"+(offset/100+1)+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
session();
})();