(() => {
  const config = window.FIELDZERO_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const clientReady = !!(window.supabase && config.SUPABASE_URL &&
    config.SUPABASE_ANON_KEY && !config.SUPABASE_URL.includes("YOUR-PROJECT") &&
    !config.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE"));
  // Capture the recovery callback before Supabase consumes the URL fragment.
  const fzPasswordLinkHash = new URLSearchParams(location.hash.replace(/^#/, ''));
  const fzRecoveryFromLink = fzPasswordLinkHash.get('type') === 'recovery';
  const fzRecoveryLinkError = fzPasswordLinkHash.get('error_description') || fzPasswordLinkHash.get('error') || '';
  let fzPasswordRecoveryActive = fzRecoveryFromLink;
  const db = clientReady ? window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY) : null;
  $("#year").textContent = new Date().getFullYear();

  // Preserve original booking-source attribution when campaign links use ?utm_source=... .
  // This is a best-effort signal, not proof that a booking came from the platform.
  const fzCampaignSource=new URLSearchParams(location.search).get('utm_source')||new URLSearchParams(location.search).get('source')||'';
  const fzKnownSources=new Set(['instagram','facebook','tiktok','google','whatsapp','friend','walk_in','other']);
  const fzBookingAttribution=document.querySelector('#arenaBookingForm [name="marketingSource"]');
  if(fzBookingAttribution&&fzKnownSources.has(fzCampaignSource.toLowerCase()))fzBookingAttribution.value=fzCampaignSource.toLowerCase();
  const menuToggle = $("#menuToggle"), mainNav = $("#mainNav");
  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  mainNav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    mainNav.classList.remove("open"); menuToggle.setAttribute("aria-expanded", "false");
  }));

  const channelUrl = safeWhatsApp(config.WHATSAPP_CHANNEL_URL);
  const groupUrl = safeWhatsApp(config.WHATSAPP_GROUP_URL);
  const footerLinks = $("#footerLinks");
  if (channelUrl) footerLinks.insertAdjacentHTML("beforeend", ` <a href="${escapeAttr(channelUrl)}" target="_blank" rel="noopener noreferrer">WHATSAPP CHANNEL ↗</a>`);
  if (groupUrl) footerLinks.insertAdjacentHTML("beforeend", ` <a href="${escapeAttr(groupUrl)}" target="_blank" rel="noopener noreferrer">COMMUNITY GROUP ↗</a>`);
  const contactLinks = $("#contactCommunityLinks");
  if (contactLinks) {
    const links = [];
    if (channelUrl) links.push(`<a class="contact-link" href="${escapeAttr(channelUrl)}" target="_blank" rel="noopener noreferrer">FOLLOW WHATSAPP CHANNEL ↗</a>`);
    if (groupUrl) links.push(`<a class="contact-link" href="${escapeAttr(groupUrl)}" target="_blank" rel="noopener noreferrer">JOIN COMMUNITY GROUP ↗</a>`);
    if (links.length) contactLinks.innerHTML = links.join("");
  }

  // Reference-inspired filters: these are client-side presentation filters and do not alter database records.
  document.querySelectorAll("[data-mode-filter]").forEach(button => button.addEventListener("click", () => {
    const chosen = button.dataset.modeFilter;
    document.querySelectorAll("[data-mode-filter]").forEach(b => b.classList.toggle("active", b === button));
    document.querySelectorAll("[data-mode-category]").forEach(card => {
      const categories = (card.dataset.modeCategory || "").split(/\s+/);
      card.hidden = chosen !== "all" && !categories.includes(chosen);
    });
  }));
  document.querySelectorAll("[data-package-filter]").forEach(button => button.addEventListener("click", () => {
    const chosen = button.dataset.packageFilter;
    document.querySelectorAll("[data-package-filter]").forEach(b => b.classList.toggle("active", b === button));
    document.querySelectorAll("[data-package-category]").forEach(card => {
      const categories = (card.dataset.packageCategory || "").split(/\s+/);
      card.hidden = chosen !== "all" && !categories.includes(chosen);
    });
  }));
  document.querySelectorAll(".package-request[data-package]").forEach(link => link.addEventListener("click", () => {
    const experience = $("#bookingExperience");
    if (experience){experience.value=link.dataset.package;experience.dispatchEvent(new Event('change',{bubbles:true}));}
  }));

  function safeWhatsApp(url) {
    try { const u = new URL(url); return u.protocol === "https:" && (u.hostname === "chat.whatsapp.com" || u.hostname === "whatsapp.com" || u.hostname === "www.whatsapp.com") && !url.includes("REPLACE_WITH") ? u.href : ""; } catch { return ""; }
  }
  function escapeHtml(v) { return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function escapeAttr(v) { return escapeHtml(v); }
  function renderSocialLinks(settings) {
    const profiles=[
      ["instagram_url","instagram","https://www.instagram.com/fiel_dzero/ ", '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.25" fill="currentColor"/></svg>'],
      ["facebook_url","facebook","https://www.facebook.com/","<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M13.5 21v-8h2.7l.4-3.1h-3.1V8c0-.9.3-1.5 1.6-1.5h1.7V3.7c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2H7.3V13h2.8v8z\"/></svg>"],
      ["tiktok_url","tiktok","https://www.tiktok.com/@field.zero8","<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M19.6 8.2a7.1 7.1 0 0 1-4.3-1.4v7.1a5.8 5.8 0 1 1-5-5.7v3a2.8 2.8 0 1 0 2 2.7V2.8h3a4.2 4.2 0 0 0 4.3 4.1z\"/></svg>"]
    ];
    const links=profiles.map(([key,platform,fallback,icon])=>{
      const raw=String(settings?.[key]||(platform==="facebook"?"":fallback)).trim();
      if(!raw)return "";
      let href="";
      try{const u=new URL(raw);if(u.protocol==="https:"&&[platform+".com","www."+platform+".com","m."+platform+".com"].includes(u.hostname))href=u.href;}catch{}
      if(!href)return "";
      return `<a class="social-profile-link social-icon-link social-${platform}" href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer" aria-label="Follow FIELDZERO on ${platform}" title="${platform.toUpperCase()}">${icon}<span class="social-link-label">${platform.toUpperCase()}</span></a>`;
    });
    const targets=[$("#headerSocialProfiles"),$("#socialProfiles"),$("#footerSocialProfiles")].filter(Boolean);
    targets.forEach(el=>{el.innerHTML=links.join("");el.hidden=false;});
  }

  function status(el, message, kind) { el.textContent = message; el.className = "form-status" + (kind ? " " + kind : ""); }

  // V9: public prices and a single priority-based announcement overlay.
  let siteSettings = null, siteSettingsReady = false, eventPopupReady = false, galleryPopupReady = false;
  let siteAppearance = null, appearanceReady = false, campaignsReady = false, seasonalCampaigns = [], activeSeasonalCampaign = null;
  let featuredEventForPopup = null, featuredPhotoForPopup = null;
  const THEME_KEYS = new Set(["field-ops","jungle-night","graphite","desert-recon","arctic-signal","ember-ops","lantern-glow","winter-night","monsoon"]);
  function applySiteTheme(themeKey) {
    const safeTheme = THEME_KEYS.has(themeKey) ? themeKey : "field-ops";
    document.body.dataset.fzTheme = safeTheme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = ({"field-ops":"#111710","jungle-night":"#071a13","graphite":"#151619","desert-recon":"#2a2117","arctic-signal":"#112433","ember-ops":"#201510","lantern-glow":"#191e18","winter-night":"#0e1828","monsoon":"#112124"})[safeTheme];
  }
  function getSriLankaDate() { return new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Colombo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()); }
  async function loadFieldWeather(){
    const host=$("#fzWeatherGrid"); if(!host)return;
    const url="https://api.open-meteo.com/v1/forecast?latitude=7.07&longitude=80.01&hourly=temperature_2m,precipitation_probability,precipitation,weather_code&forecast_days=7&timezone=Asia%2FColombo";
    const nowParts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Colombo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date());
    const part=k=>nowParts.find(p=>p.type===k)?.value||"00";
    const today=part("year")+"-"+part("month")+"-"+part("day"), currentMinute=Number(part("hour"))*60+Number(part("minute"));
    try{
      const response=await fetch(url,{headers:{Accept:"application/json"},cache:"no-store"});
      if(!response.ok)throw new Error("Forecast service unavailable");
      const payload=await response.json(), hourly=payload.hourly;
      if(!hourly?.time?.length)throw new Error("Forecast data unavailable");
      const days=new Map();
      hourly.time.forEach((stamp,i)=>{
        const day=stamp.slice(0,10), hour=Number(stamp.slice(11,13)), minute=hour*60;
        const operating=day===fzLaunchISO() ? (hour>=15&&hour<22) : (hour>=9&&hour<22);
        if(!operating || (day===today&&minute<Math.floor(currentMinute/60)*60))return;
        if(!days.has(day))days.set(day,[]);
        days.get(day).push({temp:Number(hourly.temperature_2m?.[i]),prob:Number(hourly.precipitation_probability?.[i]??0),rain:Number(hourly.precipitation?.[i]??0),code:Number(hourly.weather_code?.[i]??0)});
      });
      const labels=["SUN","MON","TUE","WED","THU","FRI","SAT"];
      const weatherName=code=>code>=95?"THUNDERSTORM":code>=80?"SHOWERS":code>=61?"RAIN":code>=51?"DRIZZLE":code===0?"CLEAR":code<=3?"CLOUDY":"SHOWERS";
      const icon=code=>code>=95?"⛈":code>=61?"🌧":code>=51?"🌦":code===0?"☀":"☁";
      const rows=[...days.entries()].slice(0,7);
      if(!rows.length)throw new Error("No session-hour forecast available");
      host.innerHTML=rows.map(([day,items])=>{
        const d=new Date(day+"T12:00:00+05:30"), temps=items.map(x=>x.temp).filter(Number.isFinite), rain=items.reduce((s,x)=>s+x.rain,0), risk=Math.max(...items.map(x=>x.prob)), representative=items.reduce((best,x)=>x.prob>best.prob?x:best,items[0]), label=labels[d.getUTCDay()];
        const riskClass=risk>=70?"high":risk>=40?"medium":"low";
        return '<article class="fz-weather-day"><div class="fz-weather-date"><b>'+label+'</b><small>'+day.slice(8,10)+'/'+day.slice(5,7)+'</small></div><span class="fz-weather-icon" aria-hidden="true">'+icon(representative.code)+'</span><b class="fz-weather-temp">'+Math.round(Math.min(...temps))+'°–'+Math.round(Math.max(...temps))+'°</b><span class="fz-weather-rain '+riskClass+'">☂ '+risk+'% · '+rain.toFixed(1)+'mm</span></article>';
      }).join("");
      $("#fzWeatherUpdated").textContent="UPDATED "+new Intl.DateTimeFormat("en-LK",{timeZone:"Asia/Colombo",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date());
    }catch(error){
      console.warn("FIELDZERO weather forecast unavailable:",error);
      host.innerHTML='<div class="fz-weather-loading">FIELD FORECAST TEMPORARILY UNAVAILABLE · PLEASE CHECK AGAIN</div>';
    }
  }

  function campaignIsInWindow(campaign, dateString=getSriLankaDate()) {
    if (!campaign?.start_date || !campaign?.end_date) return false;
    const current = dateString.slice(5); const start = String(campaign.start_date).slice(5); const end = String(campaign.end_date).slice(5);
    if (campaign.recurs_annually) return start <= end ? current >= start && current <= end : current >= start || current <= end;
    return dateString >= campaign.start_date && dateString <= campaign.end_date;
  }
  function campaignCta(campaign) {
    const target = campaign?.cta_target || "none";
    if (target === "join") return {href:"#memberArea", label:campaign.cta_label || "OPERATOR ACCOUNT ↗"};
    if (target === "events") return {href:"#events", label:campaign.cta_label || "VIEW EVENTS ↗"};
    if (target === "gallery") return {href:"#gallery", label:campaign.cta_label || "VIEW GALLERY ↗"};
    return null;
  }
  function renderSeasonalRibbon(campaign) {
    const ribbon=$("#seasonalRibbon"); if(!ribbon) return;
    if(!campaign || siteAppearance?.seasonal_enabled === false) { ribbon.hidden=true; return; }
    $("#seasonalRibbonKicker").textContent = `FIELDZERO / ${String(campaign.category||"SEASONAL NOTE").toUpperCase()}`;
    $("#seasonalRibbonTitle").textContent = campaign.title || "A NOTE FROM FIELDZERO";
    $("#seasonalRibbonMessage").textContent = campaign.message || "Best wishes to everyone observing this season.";
    const wrap=$("#seasonalRibbonImageWrap"), img=$("#seasonalRibbonImage"), cta=$("#seasonalRibbonCta");
    if(/^https:\/\//i.test(campaign.image_url||"")){img.src=campaign.image_url;img.alt=campaign.alt_text||campaign.title||"Seasonal FIELDZERO image";wrap.hidden=false;} else {img.removeAttribute("src");wrap.hidden=true;}
    const action=campaignCta(campaign);
    if(action){cta.href=action.href;cta.textContent=action.label;cta.hidden=false;} else {cta.hidden=true;}
    ribbon.hidden=false;
  }
  async function loadSiteAppearance() {
    if(!db){appearanceReady=true;siteAppearance={theme_key:"field-ops",seasonal_enabled:false};applySiteTheme("field-ops");maybeShowAnnouncement();return;}
    const {data,error}=await db.from("public_site_appearance").select("id,theme_key,seasonal_enabled").eq("id",1).maybeSingle();
    if(error){console.warn("FIELDZERO appearance settings unavailable; using default theme.",error.message);siteAppearance={theme_key:"field-ops",seasonal_enabled:false};}
    else siteAppearance=data||{theme_key:"field-ops",seasonal_enabled:true};
    applySiteTheme(siteAppearance.theme_key); appearanceReady=true;
    if(campaignsReady){activeSeasonalCampaign=siteAppearance.seasonal_enabled===false?null:(seasonalCampaigns.slice().sort((a,b)=>Number(b.priority||0)-Number(a.priority||0))[0]||null);if(activeSeasonalCampaign?.auto_theme)applySiteTheme(activeSeasonalCampaign.theme_key);renderSeasonalRibbon(activeSeasonalCampaign);}
    maybeShowAnnouncement();
  }
  async function loadSeasonalCampaigns() {
    if(!db){campaignsReady=true;maybeShowAnnouncement();return;}
    const {data,error}=await db.from("public_seasonal_campaigns").select("id,slug,title,category,message,image_url,alt_text,start_date,end_date,recurs_annually,active,popup_enabled,auto_theme,theme_key,cta_target,cta_label,priority");
    if(error){console.warn("FIELDZERO seasonal campaigns unavailable; apply V10 migration.",error.message);campaignsReady=true;maybeShowAnnouncement();return;}
    seasonalCampaigns=(data||[]).filter(c=>campaignIsInWindow(c));
    activeSeasonalCampaign=siteAppearance?.seasonal_enabled===false?null:(seasonalCampaigns.slice().sort((a,b)=>Number(b.priority||0)-Number(a.priority||0))[0]||null);
    if(activeSeasonalCampaign?.auto_theme) applySiteTheme(activeSeasonalCampaign.theme_key);
    else if(siteAppearance) applySiteTheme(siteAppearance.theme_key);
    renderSeasonalRibbon(activeSeasonalCampaign);
    campaignsReady=true; maybeShowAnnouncement();
  }
  const announcementPopup = $("#announcementPopup");
  let fzModeCatalog=[];
  let fzGroupTiers=[];
  const fzTeamKeys=new Set(['battle-mix','team-deathmatch','capture-the-flag','king-of-the-hill','elimination']);
  const fzGroupKind=key=>key==='battle-mix'?'battle_mix':fzTeamKeys.has(key)?'single_mode':null;
  function fzGroupPrice(key,players){
    const kind=fzGroupKind(key),n=Number(players);
    const tier=fzGroupTiers.find(t=>t.package_kind===kind&&n>=Number(t.min_players)&&n<=Number(t.max_players));
    if(tier)return Number(tier.price_amount);
    if(!kind||n<6||n>12)return null;
    return kind==='battle_mix'?(n===6?2500:n<=10?3000:3500):(n===6?1500:n<=10?1800:2100);
  }
  function fzRefreshTierLabels(){
    document.querySelectorAll('[data-fz-tier]').forEach(el=>{
      const [kind,start]=el.dataset.fzTier.split(':');
      const tier=fzGroupTiers.find(t=>t.package_kind===kind&&Number(t.min_players)===Number(start));
      if(tier)el.textContent='Rs. '+Number(tier.price_amount).toLocaleString('en-LK');
    });
  }
  const fzModeByName=name=>fzModeCatalog.find(m=>m.package_name===name);
  function fzRenderBookingQuote(){
    const amount=$('#fzBookingTotalAmount'),detail=$('#fzBookingTotalDetail');
    if(!amount||!detail)return;
    const mode=fzModeByName($('#bookingExperience')?.value);
    const count=Number(document.querySelector('#arenaBookingForm [name="playerCount"]')?.value||0);
    if(!mode){amount.textContent='Select a game mode';detail.textContent='Choose your experience to see your total group price.';return;}
    if(fzTeamKeys.has(mode.package_key)){
      const quote=fzGroupPrice(mode.package_key,count);
      amount.textContent=quote==null?'Price unavailable':'Rs. '+quote.toLocaleString('en-LK')+' TOTAL';
      detail.textContent=count+' players · '+Number(mode.duration_minutes)+' minutes · '+(mode.package_key==='battle-mix'?'All four game modes · four standard cartridges per player':'One game mode · one standard cartridge per player')+(count>10?' · Staff approval required':'')+'. Extra ammo bottle: Rs. 150.';
    }else{
      amount.textContent=mode.price_amount==null?'Price on request':'Rs. '+Number(mode.price_amount).toLocaleString('en-LK');
      detail.textContent=mode.package_name+' · '+(mode.mode_details||'Ask FIELDZERO for details.');
    }
  }
  const fzTodaySL=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const fzIsBeforeOpening=fieldId=>{const f=publicFields.find(x=>x.id===fieldId);return (f?.is_main||(!fieldId&&!publicFields.length))&&fzTodaySL()<fzLaunchISO();};
  const fzAdvanceAmount=fieldId=>fzIsBeforeOpening(fieldId)?0:500;
  function fzUpdateBookingPaymentCopy(){
    const isFree=fzAdvanceAmount($("#arenaFieldSelect")?.value)===0;
    const hint=$("#bookingAdvanceRate");
    if(hint)hint.textContent=isFree?'PRE-LAUNCH: No advance or deposit. Book now free of upfront payment; session fees are paid when play begins.':'LKR 500 booking advance is required; confirmation follows payment verification.';
    const note=$("#fzLaunchBookingNote");
    if(note)note.textContent=isFree?'PRE-LAUNCH BOOKINGS OPEN · NO DEPOSIT · PLAY FROM '+fzFormatPublicLaunchDate(siteSettings?.launch_date)+' ONWARD':'Book your FIELDZERO session. LKR 500 deposit applies to new bookings from opening day.';
    const button=$("#submitArenaBooking");
    if(button&&!button.disabled)button.textContent=isFree?'RESERVE NOW · NO DEPOSIT ↗':'REQUEST SLOT & DEPOSIT DETAILS ↗';
    const process=$(".process-grid article:nth-child(3) p");
    if(process)process.textContent=isFree?'Before opening: receive your reservation reference and booking PDF without paying a deposit. Standard bookings are held for you; special requests require owner approval.':'Your booking PDF includes the deposit instructions. Confirmation follows LKR 500 advance verification.';
    document.querySelectorAll('.field-deposit-rate').forEach(el=>{el.textContent=isFree?'Pre-launch: reserve with no deposit · session fee paid at field':'LKR 500 booking advance · balance paid at field';});
    const overview=document.querySelector('.fz26-at-a-glance>div:last-child small');
    if(overview)overview.textContent=isFree?'LKR 0 deposit before opening':'LKR 500 advance after request';
    const legend=document.querySelector('.calendar-legend');
    if(legend)legend.querySelector('.slot-pending')?.parentElement?.replaceChildren(Object.assign(document.createElement('i'),{className:'slot-pending'}),document.createTextNode(isFree?' Pending review':' Temporary deposit hold'));
  }
  function fzRenderModeInfo(){
    const experience=$("#bookingExperience"), mode=fzModeByName(experience?.value);
    const special=$("#specialRequest"),players=document.querySelector('#arenaBookingForm [name="playerCount"]'),duration=$("#arenaDuration");
    const host=$("#fzSelectedModeDetails"),resource=$("#fzResourceNote");
    if(!experience||!players||!duration)return;
    if(mode){
      const isTeam=fzTeamKeys.has(mode.package_key);
      if(!isTeam&&special?.dataset.fzAutoLarge==='true'){special.value='false';delete special.dataset.fzAutoLarge;}
      if(mode.package_key==='birthday-private-event'&&special)special.value='true';
      const min=Number(mode.min_players)||1,max=Number(mode.max_players)||16,oldPlayers=Number(players.value)||min;
      players.innerHTML=Array.from({length:max-min+1},(_,i)=>'<option value="'+(min+i)+'">'+(min+i)+'</option>').join('');
      players.value=String(Math.max(min,Math.min(oldPlayers,max)));
      const dur=Number(mode.duration_minutes)||60,hr=dur/60,validDur=[...duration.options].some(o=>Number(o.value)===hr);
      if(!validDur){const opt=document.createElement('option');opt.value=String(hr);opt.textContent=dur+' minutes';duration.append(opt);}
      duration.value=String(hr);
      if(isTeam){duration.innerHTML='<option value="'+hr+'">'+dur+' minutes · fixed package</option>';duration.value=String(hr);}
      else {duration.innerHTML='<option value="0.5">30 minutes</option><option value="1">1 hour</option><option value="2">2 hours</option><option value="3">3 hours</option>';duration.value=String(hr);}
      duration.disabled=false;
      if(host){
        host.hidden=false;host.replaceChildren();
        const title=document.createElement('strong');title.textContent=mode.package_name;
        const meta=document.createElement('span');meta.textContent=min===max?min+' player · '+dur+' min':min+'–'+max+' players · '+dur+' min';
        const price=document.createElement('b');
        const amount=isTeam?fzGroupPrice(mode.package_key,players.value):mode.price_amount;
        price.textContent=amount==null?'Custom quote':(isTeam?'TOTAL TEAM PRICE · ':'')+(mode.price_currency||'LKR')+' '+Number(amount).toLocaleString('en-LK');
        if(isTeam&&special){
          if(Number(players.value)>10){special.value='true';special.dataset.fzAutoLarge='true';}
          else if(special.dataset.fzAutoLarge==='true'){special.value='false';delete special.dataset.fzAutoLarge;}
        }
        const desc=document.createElement('p');desc.textContent=mode.mode_details||'Follow the marshal guidance for this session.';
        if(isTeam)desc.textContent+=' · 11–12 player bookings require approval.';
        host.append(title,meta,price,desc);
      }
      if(resource)resource.textContent=mode.venue_resource==='target'
        ?'SOLO TARGET BAY · Separate from the main arena. Target reservations never block arena matches. Only available target times are shown.'
        :'MAIN ARENA · Existing confirmed arena matches block overlapping starts. Solo target practice uses a separate bay.';
    }else{
      if(special?.dataset.fzAutoLarge==='true'){special.value='false';delete special.dataset.fzAutoLarge;}
      duration.innerHTML='<option value="0.5">30 minutes</option><option value="1">1 hour</option><option value="2">2 hours</option><option value="3">3 hours</option>';
      duration.disabled=false;
      players.innerHTML=[1,2,3,4,5,6,7,8,9,10,12,16].map(v=>'<option>'+v+'</option>').join('');
      if(host)host.hidden=true;
      if(resource)resource.textContent='Choose an experience to see its duration, player limits, price and separate arena/target availability.';
      if(experience?.value==='Other / Need advice'&&special)special.value='true';
    }
    fzRenderBookingQuote();
    loadArenaSlots();
  }
  const formatPrice = (amount) => Number(amount).toLocaleString("en-LK", {minimumFractionDigits:0,maximumFractionDigits:2});
  function renderSessionPrices(rows) {
    (rows || []).forEach(item => {
      const el = document.querySelector(`[data-session-price="${item.package_key}"]`);
      if (!el) return;
      const isTeam=fzTeamKeys.has(item.package_key),amount=isTeam?fzGroupPrice(item.package_key,6):item.price_amount;
      const label=amount!=null?`${isTeam?'FROM ':''}${escapeHtml(item.price_currency||'LKR')} <b>${formatPrice(amount)}</b>`:`<b>${escapeHtml(item.display_label||'Custom')}</b>`;
      el.innerHTML=`${label}<small>${isTeam?'per group · player tiers shown above':escapeHtml(item.price_note||'')}</small>`;
      el.closest(".package-card")?.toggleAttribute("hidden", item.active === false);
    });
    const visibleKeys = new Set((rows || []).filter(item => item.active !== false).map(item => item.package_key));
    document.querySelectorAll("[data-session-price]").forEach(el => el.closest(".package-card")?.toggleAttribute("hidden", !visibleKeys.has(el.dataset.sessionPrice)));
  }
  async function loadMembershipPlans(){
    const host=$('#fzMembershipPlans');if(!host||!db)return;
    const {data,error}=await db.from('fz_membership_plans').select('id,slug,name,price_amount,currency,sessions_included,duration_days,benefits,sort_order')
      .eq('active',true).order('sort_order',{ascending:true});
    if(error){host.innerHTML='<div class="empty-state">Memberships are temporarily unavailable. Contact FIELDZERO.</div>';console.warn('Membership plans:',error.message);return;}
    const rows=data||[];
    host.innerHTML=rows.length?rows.map((p,i)=>{
      const credits=Number(p.sessions_included||0),days=Number(p.duration_days||180);
      const meta=credits>0?credits+' INCLUDED SESSIONS · '+days+' DAYS':days+' DAYS · PHYSICAL MEMBER CARD';
      const unit=credits>0?'LKR '+Math.round(Number(p.price_amount||0)/credits).toLocaleString('en-LK')+' PER INCLUDED SESSION':'GROUP BOOKING DISCOUNTS · NO FREE GAMES INCLUDED';
      return '<article class="fz-membership-plan-card '+(i===1?'featured':'')+'"><span class="fz-membership-plan-kicker">FIELDZERO / '+String(i+1).padStart(2,'0')+' · MEMBERSHIP</span>'+
        '<h3>'+escapeHtml(p.name)+'</h3><div class="fz-membership-plan-price">'+escapeHtml(p.currency||'LKR')+' '+Number(p.price_amount||0).toLocaleString('en-LK')+'</div>'+
        '<div class="fz-membership-plan-meta">'+meta+'</div><div class="fz-membership-plan-unit">'+unit+'</div>'+
        '<ul>'+(p.benefits||[]).map(b=>'<li>'+escapeHtml(b)+'</li>').join('')+'</ul>'+
        '<a class="button '+(i===1?'button-lime':'button-ghost')+'" href="#memberArea">JOIN / RENEW ↗</a></article>';
    }).join(''):'<div class="empty-state">Membership plans will be announced soon.</div>';
  }
  async function verifyMembershipLink(){
    const code=new URLSearchParams(location.search).get('verify_member');if(!code||!db)return;
    const modal=$('#fzMembershipVerifyModal');if(!modal)return;
    modal.hidden=false;
    $('#fzMembershipVerifyTitle').textContent='VERIFYING MEMBERSHIP';
    $('#fzMembershipVerifyMessage').textContent='Checking the FIELDZERO membership register…';
    const {data,error}=await db.rpc('fz_public_verify_membership',{p_membership_number:code});
    if(error||!data){
      $('#fzMembershipVerifyTitle').textContent='RECORD NOT FOUND';
      $('#fzMembershipVerifyMessage').textContent='This membership number could not be verified. Contact FIELDZERO before accepting this card.';
      $('#fzMembershipVerifyDetails').textContent='MEMBERSHIP ID / '+code;
    }else{
      $('#fzMembershipVerifyTitle').textContent=data.valid?'VALID FIELDZERO MEMBERSHIP':'MEMBERSHIP NOT ACTIVE';
      $('#fzMembershipVerifyMessage').textContent=data.valid?'This operator holds a valid FIELDZERO membership.':'This membership is expired, suspended or cancelled.';
      $('#fzMembershipVerifyDetails').innerHTML='<b>CALLSIGN</b> / '+escapeHtml(data.callsign||'—')+'<br><b>TIER</b> / '+escapeHtml(data.plan_name||'—')+'<br><b>ID</b> / '+escapeHtml(data.membership_number||code)+'<br><b>STATUS</b> / '+escapeHtml(data.status||'UNKNOWN')+'<br><b>VALID UNTIL</b> / '+(data.expires_at?new Date(data.expires_at).toLocaleDateString('en-LK'):'—');
    }
  }
  $('#fzMembershipVerifyClose')?.addEventListener('click',()=>{$('#fzMembershipVerifyModal').hidden=true;});
  $('#fzMembershipVerifyModal')?.addEventListener('click',e=>{if(e.target.id==='fzMembershipVerifyModal')e.currentTarget.hidden=true;});
  async function loadSessionPrices() {
    if (!db) return;
    const groupResponse=await db.from('fz_group_price_tiers').select('package_kind,min_players,max_players,price_amount');
    if(!groupResponse.error){fzGroupTiers=groupResponse.data||[];fzRefreshTierLabels();}
    else console.warn('Group prices not loaded',groupResponse.error.message);
    const {data,error} = await db.from("public_session_prices").select("package_key,package_name,price_amount,price_currency,display_label,price_note,active,min_players,max_players,duration_minutes,venue_resource,mode_details,requestable");
    if (error) { console.warn("FIELDZERO session prices unavailable; static prices remain visible.", error.message); return; }
    renderSessionPrices(data || []);
    fzModeCatalog=(data||[]).filter(m=>m.active!==false&&m.requestable!==false&&m.package_key!=='fieldzero-membership');
    const select=$("#bookingExperience");
    if(select){
      const prior=select.value;
      select.innerHTML='<option value="">Choose a game mode…</option>'+fzModeCatalog.map(m=>'<option value="'+escapeAttr(m.package_name)+'">'+escapeHtml(m.package_name)+'</option>').join('')+'<option value="Other / Need advice">Other / Need advice</option>';
      if([...select.options].some(o=>o.value===prior))select.value=prior;
      fzRenderModeInfo();
    }
    document.querySelectorAll('[data-session-price]').forEach(price=>{
      const row=(data||[]).find(x=>x.package_key===price.dataset.sessionPrice);
      if(!row||row.requestable===false)return;
      const card=price.closest('.package-card');
      const detail=card?.querySelector('ul');
      if(detail){
        const lines=[row.min_players===row.max_players?row.min_players+' player':row.min_players+'–'+row.max_players+' players',row.duration_minutes+' minute session',row.venue_resource==='target'?'Separate target bay':'Main arena',row.mode_details||'See the booking form for details'];
        detail.replaceChildren(...lines.map(v=>{const li=document.createElement('li');li.textContent=v;return li;}));
      }
      const summary=card?.querySelector('p');
      if(summary&&row.mode_details)summary.textContent=row.mode_details;
    });
    fzUpdateBookingPaymentCopy();
  }
  function fzLaunchISO(){ return String(siteSettings?.launch_date || '2026-12-20'); }
  function fzFormatPublicLaunchDate(value){
    const date=/^\d{4}-\d{2}-\d{2}$/.test(String(value||''))?value:fzLaunchISO();
    try{return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));}catch{return '20 December 2026';}
  }
  function fzApplyPublicLaunchDate(){
    const planned=fzLaunchISO();
    const text=fzFormatPublicLaunchDate(planned);
    document.querySelectorAll('[data-fz-launch-date]').forEach(el=>{el.textContent=text;});
    const label=$('#fzLaunchBookingNote');
    if(label)label.textContent='Planned opening '+text+' · register now · request sessions from opening day onward.';
    const dateInput=$('#arenaDate');
    if(dateInput){
      const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      const min=today>planned?today:planned;
      dateInput.min=min;
      if(!dateInput.value||dateInput.value<min){
        dateInput.value=min;
        dateInput.dispatchEvent(new Event('change',{bubbles:true}));
      }
    }
  }
  function fzCountdownDisplay(){
    const popup=$("#fzOpeningCountdown"),dayCount=$("#fzCountdownDays");
    if(!popup||!dayCount||!siteSettings?.opening_soon_enabled)return;
    const launch=fzLaunchISO();
    if(!/^\d{4}-\d{2}-\d{2}$/.test(launch)||fzTodaySL()>=launch)return;
    const days=Math.max(1,Math.ceil((new Date(launch+'T00:00:00+05:30').getTime()-Date.now())/86400000));
    dayCount.textContent=String(days).padStart(2,'0');
    const key='fz-countdown-visit-'+launch;
    try{if(sessionStorage.getItem(key)==='1')return;sessionStorage.setItem(key,'1');}catch{}
    popup.hidden=false;
    $("#fzCountdownClose")?.focus({preventScroll:true});
  }
  function fzCloseCountdown(){
    const popup=$("#fzOpeningCountdown");if(!popup||popup.hidden)return;
    popup.hidden=true;
  }
  $("#fzCountdownClose")?.addEventListener('click',fzCloseCountdown);
  $("#fzCountdownBook")?.addEventListener('click',fzCloseCountdown);
  $("#fzCountdownRegister")?.addEventListener('click',fzCloseCountdown);
  $("#fzOpeningCountdown")?.addEventListener('click',e=>{if(e.target.id==='fzOpeningCountdown')fzCloseCountdown();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')fzCloseCountdown();});
  async function loadSiteSettings() {
    if (!db) { renderSocialLinks({}); siteSettingsReady = true; return; }
    const {data,error} = await db.from("public_site_settings").select("opening_soon_enabled,opening_soon_title,opening_soon_message,instagram_url,facebook_url,tiktok_url,launch_date").eq("id",1).maybeSingle();
    if (!error) siteSettings = data || {opening_soon_enabled:true,opening_soon_title:"OPENING SOON",opening_soon_message:"FIELDZERO is preparing for deployment. Register your callsign now to join the community and receive launch updates."};
    else { console.warn("FIELDZERO site settings unavailable. Apply the V9 migration.", error.message); siteSettings = {opening_soon_enabled:false}; renderSocialLinks({}); }
    renderSocialLinks(siteSettings);
    fzApplyPublicLaunchDate();
    fzUpdateBookingPaymentCopy();
    siteSettingsReady = true;
    maybeShowAnnouncement();
    fzCountdownDisplay();
  }
  function showAnnouncement(type) {
    if (!announcementPopup) return;
    const title=$("#announcementTitle"), kicker=$("#announcementKicker"), message=$("#announcementMessage");
    const info=$("#announcementEventInfo"), primary=$("#announcementPrimary"), secondary=$("#announcementSecondary");
    const media=$("#announcementMedia"), image=$("#announcementImage");
    info.hidden = true; media.hidden = true; secondary.hidden = true; primary.hidden = false;
    primary.href = "#memberArea"; primary.textContent = "OPERATOR ACCOUNT ↗";
    if (type === "opening") {
      kicker.textContent = "FIELDZERO / COMMUNITY NOTICE";
      title.textContent = siteSettings?.opening_soon_title || "OPENING SOON";
      message.textContent = siteSettings?.opening_soon_message || "FIELDZERO is preparing for deployment. Register your callsign now to join the community.";
      if (featuredEventForPopup) {
        populateEventAnnouncement(featuredEventForPopup);
        info.hidden = false; secondary.hidden = false;
        secondary.href = `event.html?id=${encodeURIComponent(featuredEventForPopup.id)}`;
        secondary.textContent = "VIEW NEXT MISSION ↗";
      }
    } else if (type === "event" && featuredEventForPopup) {
      kicker.textContent = "FIELDZERO / EVENT ANNOUNCEMENT";
      title.textContent = featuredEventForPopup.event_type === "Tournament" ? "TOURNAMENT ALERT" : "NEW MISSION ANNOUNCED";
      message.textContent = "A new FIELDZERO event is published. Review the details and send your registration request.";
      populateEventAnnouncement(featuredEventForPopup);
      info.hidden = false;
      primary.href = `event.html?id=${encodeURIComponent(featuredEventForPopup.id)}`;
      primary.textContent = featuredEventForPopup.event_type === "Tournament" ? "VIEW / REGISTER ↗" : "VIEW / BOOK SESSION ↗";
    } else if (type === "gallery" && featuredPhotoForPopup) {
      kicker.textContent = "FIELDZERO / FEATURED MOMENT";
      title.textContent = featuredPhotoForPopup.title || "FROM THE FIELD";
      message.textContent = featuredPhotoForPopup.session_name || "FIELDZERO SESSION";
      image.src = featuredPhotoForPopup.image_url; image.alt = featuredPhotoForPopup.title || "Featured FIELDZERO moment"; media.hidden = false;
      primary.href = "#gallery"; primary.textContent = "VIEW GALLERY ↗";
    } else if (type === "seasonal" && activeSeasonalCampaign) {
      const campaign=activeSeasonalCampaign;
      kicker.textContent = `FIELDZERO / ${String(campaign.category||"SEASONAL NOTE").toUpperCase()}`;
      title.textContent = campaign.title || "A NOTE FROM FIELDZERO";
      message.textContent = campaign.message || "Best wishes to everyone observing this season.";
      if(/^https:\/\//i.test(campaign.image_url||"")){image.src=campaign.image_url;image.alt=campaign.alt_text||campaign.title||"Seasonal FIELDZERO image";media.hidden=false;}
      const action=campaignCta(campaign);
      if(action){primary.href=action.href;primary.textContent=action.label;} else {primary.hidden=true;}
      if(action?.href==="#events") {secondary.href="#events";secondary.textContent="EXPLORE THE FIELD ↗";secondary.hidden=false;}
    }
    announcementPopup.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function populateEventAnnouncement(event) {
    $("#announcementEventTitle").textContent = event.title || "FIELDZERO EVENT";
    const parts = [];
    if (event.event_date) parts.push(new Date(`${event.event_date}T12:00:00`).toLocaleDateString("en-LK", {day:"2-digit",month:"short",year:"numeric"}));
    if (event.start_time) parts.push(event.start_time + (event.end_time ? `–${event.end_time}` : ""));
    if (event.location) parts.push(event.location);
    if (event.price_amount !== null && event.price_amount !== undefined) parts.push(Number(event.price_amount) === 0 ? "Price to be confirmed" : `${event.price_currency || "LKR"} ${formatPrice(event.price_amount)}`);
    $("#announcementEventMeta").textContent = parts.join(" · ") || "Date and details will be confirmed by the organiser.";
    $("#announcementEventDescription").textContent = event.description || "Details will be announced by the organiser.";
  }
  function maybeShowAnnouncement() {
    // Editorial landing: keep launch announcements visible but non-blocking.
    // Visitors can choose to open the existing announcement modal.
    if (document.body.classList.contains('fz26')) {
      if (siteSettingsReady && siteSettings?.opening_soon_enabled && !document.querySelector('.fz26-launch-banner')) {
        const note=document.createElement('aside');
        note.className='fz26-launch-banner';
        note.setAttribute('aria-label','Launch announcement');
        const copy=document.createElement('div');
        const label=document.createElement('strong');label.textContent='FIELDZERO / LAUNCH UPDATE';
        const message=document.createElement('span');
        message.textContent=siteSettings?.opening_soon_message || 'Opening soon. Follow the community for launch updates.';
        copy.append(label,message);
        const open=document.createElement('button');
        open.type='button';open.textContent='READ LAUNCH DETAILS ↗';
        open.addEventListener('click',()=>showAnnouncement('opening'));
        note.append(copy,open);
        document.querySelector('.site-header')?.insertAdjacentElement('afterend',note);
      }
      return;
    }
    if (!announcementPopup || !db || !siteSettingsReady || !eventPopupReady || !galleryPopupReady || !appearanceReady || !campaignsReady || sessionStorage.getItem("fz-announcement-shown-v10")) return;
    let chosen=null;
    // One modal at a time. Preserve the launch notice until the owner switches Opening Soon off;
    // seasonal greetings still appear in the ribbon and can take popup priority after launch.
    if (siteSettings?.opening_soon_enabled) chosen="opening";
    else if (activeSeasonalCampaign?.popup_enabled) chosen="seasonal";
    else if (featuredEventForPopup) chosen="event";
    else if (featuredPhotoForPopup) chosen="gallery";
    if(!chosen) return;
    sessionStorage.setItem("fz-announcement-shown-v10", "1");
    showAnnouncement(chosen);
  }
  function closeAnnouncement() {
    if (announcementPopup) announcementPopup.hidden = true;
    document.body.style.overflow = "";
  }
  $("#announcementClose")?.addEventListener("click", closeAnnouncement);
  announcementPopup?.addEventListener("click", e => { if (e.target === announcementPopup) closeAnnouncement(); });
  $("#announcementPrimary")?.addEventListener("click", () => { closeAnnouncement(); });
  $("#announcementSecondary")?.addEventListener("click", () => { closeAnnouncement(); });

  function notConfigured() {
    $("#rosterCount").textContent = "DATABASE NOT CONFIGURED";
    $("#rosterGrid").innerHTML = '<div class="empty-state">Connect Supabase to display the approved callsign roster. Registration will stay disabled until configuration is complete.</div>';
    $("#teamsGrid").innerHTML = '<div class="empty-state">Squads will appear here once the database is configured and teams are created by an admin.</div>';
    $("#eventsGrid").innerHTML = '<div class="empty-state">Upcoming sessions and tournaments will appear here once published by an admin.</div>';
    if ($("#bookingEvent")) $("#bookingEvent").innerHTML = '<option value="">Configure Supabase and publish an event first</option>';
    $("#submitBooking").disabled = true;
    $("#submitApplication").disabled = true;
    status($("#formStatus"), "Registration is not live yet. The site owner must finish the Supabase setup first.", "error");
  }

  let rosterRows = [];
  let rosterExpanded = false;
  const ROSTER_PREVIEW_LIMIT = 50;
  async function loadRoster() {
    if (!db) return;
    const { data, error } = await db.from("public_roster").select("callsign, team_name, player_rank, avatar_url").order("callsign");
    if (error) { $("#rosterCount").textContent = "ROSTER UNAVAILABLE"; $("#rosterGrid").innerHTML = '<div class="empty-state">Could not load the roster. Please try again later.</div>'; return; }
    rosterRows = data || [];
    renderRoster(rosterRows);
    const countEl = $("#activeMemberCount");
    if (countEl) {
      const {data: countData} = await db.from("public_active_member_count").select("active_count").maybeSingle();
      countEl.textContent = String(countData?.active_count ?? rosterRows.length);
    }
  }
  function renderRoster(rows) {
    const q = ($("#rosterSearch").value || "").trim().toLowerCase();
    const filtered = rows.filter(p => (p.callsign || "").toLowerCase().includes(q));
    const visible = rosterExpanded ? filtered : filtered.slice(0, ROSTER_PREVIEW_LIMIT);
    $("#rosterCount").textContent = `${filtered.length} ACTIVE OPERATOR${filtered.length === 1 ? "" : "S"}`;
    $("#rosterGrid").innerHTML = visible.length ? visible.map((p, i) => `<article class="operator-row"><span class="operator-row-index">${String(i+1).padStart(3,"0")}</span>${p.avatar_url?`<img class="operator-avatar" src="${escapeAttr(p.avatar_url)}" alt="" loading="lazy">`:'<span class="operator-row-avatar">◈</span>'}<span class="operator-row-main"><b>${escapeHtml(p.callsign)}</b><small>${escapeHtml(p.team_name || "INDEPENDENT")} · ${escapeHtml(p.player_rank || "ROOKIE")}</small></span><span class="operator-row-status">● ACTIVE</span></article>`).join("") : '<div class="empty-state">No approved callsigns match that search yet.</div>';
    const expandButton = $("#rosterExpandButton");
    if (expandButton) {
      const remaining = Math.max(0, filtered.length - ROSTER_PREVIEW_LIMIT);
      expandButton.hidden = filtered.length <= ROSTER_PREVIEW_LIMIT;
      expandButton.textContent = rosterExpanded ? "SHOW LESS ↑" : `VIEW FULL ROSTER · +${remaining} OPERATORS ↗`;
      expandButton.setAttribute("aria-expanded", rosterExpanded ? "true" : "false");
    }
  }
  $("#rosterExpandButton")?.addEventListener("click", () => {
    rosterExpanded = !rosterExpanded;
    renderRoster(rosterRows);
  });
  $("#rosterSearch").addEventListener("input", () => {
    rosterExpanded = false;
    renderRoster(rosterRows);
  });

  async function loadTeams() {
    if (!db) return;
    const grid = $("#teamsGrid");
    const { data: teams, error } = await db.from("public_teams").select("id,name,team_rank,points,member_count").order("team_rank", {ascending:true}).order("name");
    if (error) { grid.innerHTML = '<div class="empty-state">Squads could not load. The site owner should check the FIELDZERO V6 database migration and public view permissions.</div>'; return; }
    if (!teams?.length) { grid.innerHTML = '<div class="empty-state">No public squads yet. An admin can create a squad and assign at least one approved player. Squads can recruit up to five operators.</div>'; return; }
    const ids = teams.map(t => t.id);
    const { data: members, error: memberError } = await db.from("public_team_roster").select("team_id,callsign,team_leader,avatar_url").in("team_id", ids).order("callsign");
    if (memberError) { grid.innerHTML = '<div class="empty-state">Squads loaded, but member rosters could not be read. Check the V6 public_team_roster view.</div>'; return; }
    grid.innerHTML = teams.map((t, i) => {
      const list = (members || []).filter(m => m.team_id === t.id);
      const leader = list.find(m => m.team_leader);
      const slots = Array.from({length:5}, (_,n) => list[n] ? `<div class="team-player ${list[n].team_leader ? 'team-captain' : ''}">${list[n].avatar_url?`<img class="team-player-avatar" src="${escapeAttr(list[n].avatar_url)}" alt="" loading="lazy">`:`<span>${list[n].team_leader ? '★' : '◈'}</span>`}<b>${escapeHtml(list[n].callsign)}</b>${list[n].team_leader ? '<small>CAPTAIN</small>' : ''}</div>` : `<div class="team-player slot"><span>＋</span><span>OPEN SLOT ${String(n+1).padStart(2,"0")}</span></div>`).join("");
      const count = Math.min(Number(t.member_count ?? list.length), 5);
      return `<article class="team-card"><div class="team-head"><div class="team-badge">${escapeHtml((t.name || "FZ").slice(0,2).toUpperCase())}</div><div class="team-title"><h3>${escapeHtml(t.name)}</h3><p>${count}/5 OPERATORS · ${Number(t.points || 0)} PTS</p>${leader ? `<small class="team-leader-label">★ CAPTAIN: ${escapeHtml(leader.callsign)}</small>` : '<small class="team-leader-label">CAPTAIN TO BE ANNOUNCED</small>'}</div><div class="team-rank">#${String(t.team_rank || i+1).padStart(2,"0")}</div></div><div class="team-meter"><span style="width:${count/5*100}%"></span></div><div class="team-roster">${slots}</div><div class="team-card-footer"><span>${count === 5 ? 'SQUAD FULL' : `${5-count} OPEN ${5-count===1?'SLOT':'SLOTS'}`}</span><a href="#challenges" class="team-challenge-link" data-challenge-squad="${escapeAttr(t.id)}">CHALLENGE / VIEW RIVALS ↗</a></div></article>`;
    }).join("");
    grid.querySelectorAll('[data-challenge-squad]').forEach(link => link.addEventListener('click', () => {
      const select = $('#challengingTeam'); if (select) select.value = link.dataset.challengeSquad;
    }));
  }
  let publicFields = [];
  const fieldNames = new Map();
  function fillFieldSelect(select, fields, firstLabel='Choose a field…') {
    if (!select) return;
    const previous = select.value;
    select.innerHTML = `<option value="">${escapeHtml(firstLabel)}</option>` + fields.map(f => `<option value="${escapeAttr(f.id)}">${escapeHtml(f.name)}${f.is_main ? ' · MAIN' : ''}</option>`).join('');
    if (fields.some(f => f.id === previous)) select.value = previous;
    else if (fields.length) select.value = fields.find(f => f.is_main)?.id || fields[0].id;
  }
  async function loadFields() {
    const grid = $("#fieldsGrid");
    if (!db) { if(grid)grid.innerHTML = '<div class="empty-state">Field locations are temporarily unavailable.</div>';const notice=$('#fzFieldLoadStatus');if(notice)notice.textContent='Field verification unavailable. Please refresh before booking.';return; }
    let {data,error}=await db.from("public_arena_fields").select("id,name,address,google_maps_url,latitude,longitude,slug,is_main,booking_deposit_percent");
    if(error){
      // Permission or view errors must not leave the customer at "Loading fields".
      const retry=await db.from('arena_fields').select('id,name,address,google_maps_url,latitude,longitude,slug,is_main,booking_deposit_percent').eq('active',true).eq('network_status','active');
      if(!retry.error){data=retry.data;error=null;}
    }
    const notice=$('#fzFieldLoadStatus'),select=$('#arenaFieldSelect');
    if(error){
      if(grid)grid.innerHTML='<div class="empty-state">Field listings could not refresh. Check your connection and retry.</div>';
      if(notice)notice.textContent='Could not refresh field availability. Please reload the page before booking.';
      if(select)select.setAttribute('aria-invalid','true');
      return;
    }
    publicFields=(data||[]).sort((a,b)=>(b.is_main?1:0)-(a.is_main?1:0)||String(a.name).localeCompare(String(b.name)));
    fieldNames.clear();publicFields.forEach(f=>fieldNames.set(f.id,f.name));
    if(!publicFields.length){
      if(select){select.innerHTML='<option value="">No active FIELDZERO fields</option>';select.value='';}
      if(notice)notice.textContent='This field is not accepting bookings currently.';
      if(grid)grid.innerHTML='<div class="empty-state">No active fields have been published yet.</div>';
      return;
    }
    fillFieldSelect($("#arenaFieldSelect"),publicFields,'Choose a field…');
    if(select){select.removeAttribute('aria-invalid');select.disabled=false;}
    if(notice)notice.textContent='Selected field: '+(publicFields.find(f=>f.id===select?.value)?.name||'Choose a field')+' · booking calendar ready.';
    fzUpdateBookingPaymentCopy();
    fillFieldSelect($("#feedbackFieldSelect"),publicFields,'Choose the field you visited');
    const feedbackFilter=$("#feedbackFieldFilter");
    if(feedbackFilter){const previous=feedbackFilter.value;feedbackFilter.innerHTML='<option value="all">ALL FIELDZERO FIELDS</option>'+publicFields.map(f=>`<option value="${escapeAttr(f.id)}">${escapeHtml(f.name)}</option>`).join('');feedbackFilter.value=publicFields.some(f=>f.id===previous)?previous:'all';}
    fillFieldSelect($("#galleryFieldFilter"),publicFields,'ALL FIELDS');
    fillFieldSelect($("#eventsFieldFilter"),publicFields,'ALL FIELDS');
    // For public browsing filters, keep the all-fields option at the top.
    [$("#galleryFieldFilter"),$("#eventsFieldFilter")].filter(Boolean).forEach(select=>{
      const all=document.createElement('option');all.value='all';all.textContent='ALL FIELDS';select.insertBefore(all,select.firstChild);select.value='all';
    });
    const fieldSelect=$("#arenaFieldSelect");
    if(fieldSelect&&!fieldSelect.dataset.v15Bound){fieldSelect.dataset.v15Bound='1';fieldSelect.addEventListener('change',()=>{const n=$('#fzFieldLoadStatus');if(n)n.textContent='Selected field: '+(publicFields.find(f=>f.id===fieldSelect.value)?.name||'Choose a field');if(dateInput)loadArenaSlots();fzUpdateBookingPaymentCopy();});}
    document.dispatchEvent(new CustomEvent('fieldzero:fields-ready',{detail:{mainFieldId:publicFields.find(f=>f.is_main)?.id||publicFields[0]?.id||'',selectedFieldId:fieldSelect?.value||''}}));
    loadPublicSpotlight();
    if(grid)grid.innerHTML=publicFields.map(f=>{const q=encodeURIComponent((f.latitude!=null&&f.longitude!=null)?`${f.latitude},${f.longitude}`:f.address||f.name);const mapSrc=`https://www.google.com/maps?q=${q}&output=embed`;const url=/^https:\/\//i.test(f.google_maps_url||"")?f.google_maps_url:"";return `<article class="field-card ${f.is_main?'main-field-card':''}"><iframe title="Map for ${escapeHtml(f.name)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${mapSrc}"></iframe><div class="field-card-copy"><span class="event-type">${f.is_main?'MAIN FIELD':'FIELDZERO NETWORK'}</span><h3>${escapeHtml(f.name)}</h3><p>${escapeHtml(f.address||"Address to be announced")}</p><small class="field-deposit-rate">Fixed booking advance: LKR 500 · Balance and extras paid at checkout</small><div class="field-card-actions">${url?`<a class="button button-lime" href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer">OPEN IN GOOGLE MAPS ↗</a>`:""}</div></div></article>`}).join("");
    if(dateInput)loadArenaSlots();
  }

  let publicEvents = [];
  function renderUpcomingEvents() {
    const filter = $("#eventsFieldFilter")?.value || 'all';
    const rows = publicEvents.filter(e => filter === 'all' || e.field_id === filter);
    if (!rows.length) { $("#eventsGrid").innerHTML = '<div class="empty-state">No upcoming events are listed for this field yet.</div>'; return; }
    $("#eventsGrid").innerHTML = rows.slice(0,8).map(e => {
      const date = e.event_date ? new Date(e.event_date + "T12:00:00").toLocaleDateString(undefined,{day:"2-digit",month:"short",year:"numeric"}) : "DATE TBA";
      const fieldName = fieldNames.get(e.field_id) || e.location || "FIELDZERO FIELD";
      return `<article class="event-card"><span class="event-type">${escapeHtml((e.event_type || "SESSION").toUpperCase())}</span><h3>${escapeHtml(e.title)}</h3><p>${escapeHtml(e.description || "Details will be announced by the organiser.")}</p><div class="event-meta"><span>▣ ${escapeHtml(date)}</span><span>⌖ ${escapeHtml(fieldName)}</span></div><strong class="event-price">${Number(e.price_amount||0)===0?"PRICE TO BE CONFIRMED":`${escapeHtml(e.price_currency||"LKR")} ${Number(e.price_amount||0).toLocaleString(undefined,{minimumFractionDigits:0,maximumFractionDigits:2})}`}</strong>${e.google_maps_url?`<a class="event-map-link" href="${escapeAttr(e.google_maps_url)}" target="_blank" rel="noopener noreferrer">OPEN FIELD MAP ↗</a><br><br>`:""}<a class="button button-lime event-book-link" href="event.html?id=${encodeURIComponent(e.id)}">${e.event_type === "Tournament" ? "REGISTER TEAM ↗" : "BOOK SESSION ↗"}</a></article>`;
    }).join("");
  }
  async function loadEvents() {
    if (!db) { eventPopupReady = true; maybeShowAnnouncement(); return; }
    const todaySL = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Colombo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    const { data, error } = await db.from("public_events").select("id,title,event_type,event_date,start_time,end_time,description,location,price_amount,price_currency,field_id,field_address,google_maps_url,popup_featured").or(`event_date.gte.${todaySL},event_date.is.null`).order("event_date", {ascending:true,nullsFirst:false}).limit(100);
    if (error) { $("#eventsGrid").innerHTML = '<div class="empty-state">Could not load events right now.</div>'; eventPopupReady = true; maybeShowAnnouncement(); return; }
    publicEvents = (data || []).filter(e => !e.event_date || e.event_date >= todaySL).sort((a,b) => { if (!a.event_date) return 1; if (!b.event_date) return -1; return a.event_date.localeCompare(b.event_date); });
    featuredEventForPopup = publicEvents.find(e => e.popup_featured && e.event_date && e.event_date >= todaySL) || publicEvents.find(e => e.popup_featured && !e.event_date) || null;
    eventPopupReady = true;
    fillBookingEvents(publicEvents);
    renderUpcomingEvents();
    maybeShowAnnouncement();
  }
  $("#eventsFieldFilter")?.addEventListener('change', renderUpcomingEvents);
  $("#galleryFieldFilter")?.addEventListener('change', renderGallery);

  function fillBookingEvents(events) {
    const select = $("#bookingEvent");
    if (!select) return;
    const eligible = (events || []).filter(e => e.id && ["Session", "Tournament"].includes(e.event_type));
    select.innerHTML = eligible.length ? '<option value="">Choose an event…</option>' + eligible.map(e => `<option value="${escapeHtml(e.id)}">${escapeHtml(e.title)} — ${escapeHtml(e.event_type)}${e.event_date ? " · " + escapeHtml(e.event_date) : ""}</option>`).join("") : '<option value="">No bookable events published yet</option>';
    document.querySelectorAll("[data-event-id]").forEach(a => a.addEventListener("click", () => { select.value = a.dataset.eventId; }));
  }

  const marketingChannelAliases={tiktok:'tiktok',tt:'tiktok',instagram:'instagram',ig:'instagram',facebook:'facebook',fb:'facebook',meta:'facebook',google:'google',search:'google',whatsapp:'whatsapp',wa:'whatsapp',friend:'friend',referral:'friend',walkin:'walk_in',walk_in:'walk_in'};
  function resolveMarketingSource(selected){
    const allowed=['tiktok','instagram','facebook','google','whatsapp','friend','walk_in','other'];
    if(allowed.includes(String(selected||'')))return selected;
    const params=new URLSearchParams(location.search);
    if(params.get('ref'))return 'friend';
    const utm=String(params.get('utm_source')||'').toLowerCase().trim();
    if(marketingChannelAliases[utm])return marketingChannelAliases[utm];
    const referrer=String(document.referrer||'').toLowerCase();
    if(referrer.includes('tiktok.com'))return 'tiktok';
    if(referrer.includes('instagram.com'))return 'instagram';
    if(referrer.includes('facebook.com')||referrer.includes('fb.com'))return 'facebook';
    if(referrer.includes('google.'))return 'google';
    return 'unknown';
  }
  function prefillMarketingSource(){
    const inferred=resolveMarketingSource('');
    if(inferred==='unknown')return;
    document.querySelectorAll('select[name="marketingSource"]').forEach(select=>{if(!select.value)select.value=inferred;});
  }
  prefillMarketingSource();
  $("#bookingForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget, submit = $("#submitBooking"), statusEl = $("#bookingStatus");
    if (!db) { status(statusEl, "Bookings are not live yet. The site owner must finish Supabase setup.", "error"); return; }
    const fd = new FormData(form);
    if (fd.get("bookingConsent") !== "on") { status(statusEl, "Please confirm the booking privacy notice.", "error"); return; }
    if (!fd.get("eventId")) { status(statusEl, "Choose a published session or tournament first.", "error"); return; }
    submit.disabled = true; submit.textContent = "SENDING REQUEST…";
    const selected = publicEvents.find(e => e.id === fd.get("eventId"));
    const bookingType = selected?.event_type === "Tournament" ? "Tournament" : "Session";
    const { error } = await db.from("event_bookings").insert({
      event_id: fd.get("eventId"), booking_type: bookingType,
      real_name: String(fd.get("realName") || "").trim(),
      callsign: String(fd.get("callsign") || "").trim().replace(/\s+/g, " "),
      mobile: String(fd.get("mobile") || "").trim(), player_count: Number(fd.get("playerCount") || 1),
      marketing_source: resolveMarketingSource(fd.get("marketingSource")),
      notes: String(fd.get("notes") || "").trim(), privacy_consent: true
    });
    submit.disabled = false; submit.innerHTML = 'REQUEST BOOKING <span>↗</span>';
    if (error) { status(statusEl, "We couldn't submit the booking. Check the event and try again, or contact the organiser on WhatsApp.", "error"); return; }
    form.reset(); status(statusEl, "Booking request received. The organiser must approve it before your place is confirmed.", "success");
  });

  $("#registrationForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form=event.currentTarget, submit=$("#submitApplication"), statusEl=$("#formStatus");
    if(!db){status(statusEl,"Registration is temporarily unavailable. Please try again later.","error");return;}
    const fd=new FormData(form);
    const realName=String(fd.get("realName")||"").trim();
    const callsign=String(fd.get("callsign")||"").trim();
    const mobile=String(fd.get("mobile")||"").trim();
    const email=String(fd.get("memberEmail")||"").trim();
    const password=String(fd.get("memberPassword")||"");
    if(fd.get("consent")!=="on" || realName.length<2 || realName.length>100 ||
      !/^[A-Za-z0-9_-]{3,24}$/.test(callsign) || !/^[+0-9 ()-]{7,24}$/.test(mobile) ||
      password.length<8 || password.length>72 ||
      (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>160))){
      status(statusEl,"Check your details. Callsign must be 3–24 letters, numbers, hyphens or underscores. Password must have at least 8 characters. Email is optional.","error");
      return;
    }
    submit.disabled=true;submit.textContent="CREATING OPERATOR ACCOUNT…";
    try{
      const {data,error}=await db.functions.invoke("member-register",{body:{
        realName,callsign,mobile,email,password,
        gun:String(fd.get("gun")||"Need a rental"),
        teamPreference:String(fd.get("teamPreference")||"No team yet"),
        playStyle:String(fd.get("playStyle")||"Both"),
        consent:true,website:String(fd.get("website")||"")
      }});
      if(error || !data?.success){
        let message=data?.error||"Could not create the account. Check your details or contact FIELDZERO.";
        if(error?.context?.json){try{const info=await error.context.json();message=info?.error||message;}catch{}}
        status(statusEl,message,"error");return;
      }
      form.reset();
      showOperatorTab("login");
      const loginName=String(data.callsign||callsign).toLowerCase();
      const loginField=$("#memberLoginForm [name=username]");
      if(loginField)loginField.value=loginName;
      status($("#memberLoginStatus"),"Operator "+loginName+" successfully registered. No email confirmation is needed. Your public player profile will be activated after admin approval.","success");
      const {data:auth,error:loginError}=await db.functions.invoke("member-login",{body:{username:loginName,password}});
      if(!loginError && auth?.access_token && auth?.refresh_token){
        const {error:sessionError}=await db.auth.setSession({access_token:auth.access_token,refresh_token:auth.refresh_token});
        if(!sessionError){await loadMemberAccount();return;}
      }
      status($("#memberLoginStatus"),"Operator account created. Sign in with your callsign and password. Your profile will appear publicly after admin approval.","success");
    }catch(err){
      status(statusEl,"The registration request could not be completed. Please retry or contact FIELDZERO.","error");
    }finally{
      submit.disabled=false;submit.innerHTML='CREATE MY PLAYER PROFILE <span>↗</span>';
    }
  });


  // V2: calendar availability, public player profiles, leader requests and squad challenges.
  const localISO = d => new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Colombo",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
  const slDateTime = (date,hour,minute=0) => new Date(`${date}T${String(hour).padStart(2,"0")}:${String(minute).padStart(2,"0")}:00+05:30`);
  const dateInput = $("#arenaDate");
  if (dateInput) { const earliest=fzLaunchISO(); const today=localISO(new Date());dateInput.min=earliest>today?earliest:today;dateInput.value=dateInput.min; }
  function openingPeriods(dateStr) {
    if (!dateStr) return [];
    return dateStr===fzLaunchISO() && publicFields.find(f=>f.id===$("#arenaFieldSelect")?.value)?.is_main ? [[15,22]] : [[9,22]];
  }
  function openingHours(dateStr) {
    return openingPeriods(dateStr).flatMap(([start,end])=>Array.from({length:Math.round((end-start)*2)},(_,i)=>start+i*.5));
  }
  let fzSlotPeriod='morning',fzSlotReq=0;
  const fzSlotRanges={morning:[9,13],afternoon:[13,17],evening:[17,22]};
  const fzHourPeriod=h=>h<13?'morning':h<17?'afternoon':'evening';
  document.querySelectorAll('[data-fz-slot-period]').forEach(button=>button.addEventListener('click',()=>{
    if(button.disabled)return;
    fzSlotPeriod=button.dataset.fzSlotPeriod;
    loadArenaSlots();
  }));
  async function loadArenaSlots(){
    const grid=$("#arenaSlots"),select=$("#arenaStartTime");if(!grid||!select)return;
    if(!db){grid.innerHTML='<div class="empty-state">Booking availability is temporarily unavailable.</div>';select.innerHTML='<option value="">Unavailable</option>';return;}
    const req=++fzSlotReq, date=dateInput?.value,field=$("#arenaFieldSelect")?.value;
    if(date&&date<fzLaunchISO()&&publicFields.find(f=>f.id===field)?.is_main){grid.innerHTML='<div class="empty-state">Imbulgoda bookings start on the planned opening date. Choose an opening-day or later session.</div>';select.innerHTML='<option value="">Choose an opening-day or later date</option>';return;}
    if(!date||!field){grid.innerHTML='<div class="empty-state">Choose a field and date to see available times.</div>';select.innerHTML='<option value="">Choose a field and date</option>';return;}
    const hours=openingHours(date),dur=Number($("#arenaDuration").value||1),now=new Date(),closing=slDateTime(date,22);
    const futureHours=hours.filter(h=>{
      const hour=Math.floor(h),minute=Math.round((h-hour)*60),start=slDateTime(date,hour,minute);
      return start>now&&new Date(start.getTime()+dur*3600000)<=closing
        &&openingPeriods(date).some(([from,to])=>h>=from&&h+dur<=to);
    });
    if(!futureHours.some(h=>fzHourPeriod(h)===fzSlotPeriod)&&futureHours.length)fzSlotPeriod=fzHourPeriod(futureHours[0]);
    const from=slDateTime(date,0).toISOString(),to=new Date(new Date(from).getTime()+86400000).toISOString();
    const selectedMode=fzModeByName($("#bookingExperience")?.value);
    if(!selectedMode&&$("#bookingExperience")?.value!=='Other / Need advice'){
      grid.innerHTML='<div class="empty-state">Choose a game mode first to see the available arena or target-bay times.</div>';
      select.innerHTML='<option value="">Choose a game mode first</option>';return;
    }
    const selectedResource=selectedMode?.venue_resource||'arena';
    const {data,error}=await db.from("public_arena_bookings").select("booking_start,booking_end,status,field_id,booking_resource").eq("field_id",field).eq("booking_resource",selectedResource).lt("booking_start",to).gt("booking_end",from);
    if(req!==fzSlotReq)return;
    if(error){grid.innerHTML='<div class="empty-state">Could not check availability. Please retry.</div>';select.innerHTML='<option value="">Availability unavailable</option>';return;}
    const rows=data||[],previous=select.value;
    document.querySelectorAll('[data-fz-slot-period]').forEach(button=>{
      const active=button.dataset.fzSlotPeriod===fzSlotPeriod;
      button.setAttribute('aria-pressed',String(active));
      button.disabled=!futureHours.some(h=>fzHourPeriod(h)===button.dataset.fzSlotPeriod);
    });
    const available=[],slotState=h=>{
      const hour=Math.floor(h),minute=Math.round((h-hour)*60),start=slDateTime(date,hour,minute),end=new Date(start.getTime()+dur*3600000);
      const overlap=rows.find(r=>new Date(r.booking_start)<end&&new Date(r.booking_end)>start);
      return overlap?(overlap.status==='approved'?'booked':'pending'):'free';
    };
    const timeLabel=h=>{
      const hour=Math.floor(h),minute=Math.round((h-hour)*60);
      return String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
    };
    futureHours.forEach(h=>{if(slotState(h)==='free')available.push(timeLabel(h));});
    const shown=futureHours.filter(h=>fzHourPeriod(h)===fzSlotPeriod);
    const targetMode=selectedResource==='target';
    grid.innerHTML=shown.length?shown.filter(h=>!targetMode||slotState(h)==='free').map(h=>{
      const state=slotState(h),label=state==='free'?'AVAILABLE':state==='booked'?'BOOKED':'DEPOSIT HOLD';
      return '<button type="button" class="arena-slot '+state+'" data-hour="'+timeLabel(h)+'" '+(state!=='free'?'disabled':'')+'><b>'+timeLabel(h)+'</b><small>'+(targetMode?'TARGET BAY':label)+'</small></button>';
    }).join('')||'<div class="empty-state">No target-bay openings remain in this period. Try another time.</div>':'<div class="empty-state">No upcoming times in this period. Choose another date.</div>';
    select.innerHTML='<option value="">Choose an available start time…</option>'+available.map(t=>'<option value="'+t+'">'+t+'</option>').join('');
    if(available.includes(previous)){select.value=previous;grid.querySelectorAll('[data-hour]').forEach(slot=>slot.classList.toggle('chosen',slot.dataset.hour===previous));}
    grid.querySelectorAll('[data-hour]').forEach(button=>button.addEventListener('click',()=>{
      select.value=button.dataset.hour;
      grid.querySelectorAll('.arena-slot').forEach(slot=>slot.classList.toggle('chosen',slot===button));
      select.scrollIntoView({behavior:'smooth',block:'center'});
    }));
  }
  if(dateInput){dateInput.addEventListener('change',loadArenaSlots);$("#arenaDuration").addEventListener('change',loadArenaSlots);loadArenaSlots();}
  // Refresh the public availability without subscribing to private booking records.
  const fzRefreshVisibleSlots=()=>{const panel=$("#calendar");if(!document.hidden&&panel&&panel.getBoundingClientRect().bottom>0&&panel.getBoundingClientRect().top<innerHeight&&!$("#submitArenaBooking")?.disabled)loadArenaSlots();};
  if(dateInput){window.addEventListener("focus",fzRefreshVisibleSlots);document.addEventListener("visibilitychange",fzRefreshVisibleSlots);setInterval(fzRefreshVisibleSlots,30000);}
  const specialToggle=$("#specialRequest"); if(specialToggle) specialToggle.addEventListener("change",()=>{const slot=$("#arenaStartTime");slot.required=specialToggle.value!=="true";fzRenderModeInfo();});
  $("#bookingExperience")?.addEventListener('change',fzRenderModeInfo);
  document.querySelector('#arenaBookingForm [name="playerCount"]')?.addEventListener('change',fzRenderModeInfo);
  fzUpdateBookingPaymentCopy();
  async function generateCustomerBookingPdf(b){
    if(!window.jspdf?.jsPDF)throw new Error('PDF library unavailable');
    const {jsPDF}=window.jspdf;
    const doc=new jsPDF({unit:'mm',format:'a4'});
    const dark=[15,22,17],lime=[185,255,64],muted=[101,113,101],light=[241,245,237],line=[218,225,214];
    const money=n=>'LKR '+Number(n||0).toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2});
    const fmt=d=>new Date(d).toLocaleString('en-GB',{timeZone:'Asia/Colombo',dateStyle:'medium',timeStyle:'short'});
    doc.setFillColor(...dark);doc.rect(0,0,210,59,'F');doc.setFillColor(...lime);doc.rect(0,0,4,59,'F');
    doc.setFillColor(...lime);doc.roundedRect(14,13,24,24,2,2,'F');doc.setTextColor(...dark);doc.setFont('helvetica','bold');doc.setFontSize(17);doc.text('FZ',20,29);
    doc.setTextColor(255,255,255);doc.setFontSize(16);doc.text('FIELDZERO',45,22);doc.setFontSize(7);doc.setTextColor(...lime);doc.text('OWN THE FIELD. BUILD YOUR SQUAD.',45,29);
    doc.setTextColor(255,255,255);doc.setFontSize(15);doc.text(Number(b.advance_required||0)===0?'OPENING RESERVATION':'ADVANCE PAYMENT REQUEST',196,19,{align:'right'});doc.setFontSize(7);doc.setTextColor(206,216,202);doc.text(Number(b.advance_required||0)===0?(b.special_request?'SPECIAL REQUEST · AWAITING APPROVAL':'RESERVED · NO DEPOSIT DUE'):'RESERVATION · NOT YET CONFIRMED',196,27,{align:'right'});
    doc.setTextColor(206,216,202);doc.setFontSize(7);doc.text('BOOKING REFERENCE',14,48);doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(12);doc.text(String(b.booking_reference||'FZ-BOOKING'),14,54);

    doc.setFillColor(...lime);doc.roundedRect(14,70,182,38,3,3,'F');
    doc.setTextColor(...dark);doc.setFont('helvetica','bold');doc.setFontSize(7);doc.text(Number(b.advance_required||0)===0?'NO ADVANCE BEFORE OPENING':'ADVANCE REQUIRED TO SECURE YOUR BOOKING',21,80);
    doc.setFontSize(23);doc.text(money(b.advance_required||0),21,96);
    doc.setFontSize(7);doc.text(Number(b.advance_required||0)===0?'NO PAYMENT NOW':'PAY LKR 500.00',188,84,{align:'right'});doc.setFont('helvetica','normal');doc.text(Number(b.advance_required||0)===0?(b.special_request?'Await owner review. No deposit now.':'Pre-launch reservation saved.'): 'Confirmed after payment verification.',188,92,{align:'right'});

    doc.setTextColor(...dark);doc.setFont('helvetica','bold');doc.setFontSize(9);doc.text('BOOKING DETAILS',14,122);doc.setDrawColor(...line);doc.line(14,126,196,126);
    const rows=[
      ['CUSTOMER',`${b.real_name||''} · ${b.callsign||''}`],
      ['WHATSAPP / MOBILE',String(b.mobile||'')],
      ['FIELD',String(b.field_name||'FIELDZERO FIELD')],
      ['DATE & TIME',fmt(b.booking_start)],
      ['ARRIVE FOR BRIEFING',fmt(new Date(new Date(b.booking_start).getTime()-15*60000))],
      ['END TIME',fmt(b.booking_end)],
      ['EXPERIENCE',`${b.experience||'Field session'} · ${Number(b.player_count||1)} player(s)`],
      ['TEAM SESSION FEE',b.quoted_amount!=null?money(b.quoted_amount):'Price on request'],
      ['REQUEST TYPE',b.special_request?'SPECIAL REQUEST · FIELD REVIEW REQUIRED':'STANDARD BOOKING REQUEST']
    ];
    let y=133;
    rows.forEach((r,i)=>{
      if(i%2===0){doc.setFillColor(...light);doc.roundedRect(14,y-6,182,12,1,1,'F');}
      doc.setFont('helvetica','bold');doc.setFontSize(7);doc.setTextColor(...muted);doc.text(r[0],19,y+1);
      doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(...dark);doc.text(doc.splitTextToSize(String(r[1]),116),78,y+1);
      y+=12;
    });
    doc.setFillColor(...dark);doc.roundedRect(14,244,182,30,2,2,'F');
    doc.setTextColor(...lime);doc.setFont('helvetica','bold');doc.setFontSize(8);doc.text(Number(b.advance_required||0)===0?'YOUR NEXT STEP · NO DEPOSIT':'HOW TO PAY THE LKR 500 ADVANCE',20,254);
    doc.setTextColor(255,255,255);doc.setFont('helvetica','normal');doc.setFontSize(6.8);
    const paymentText=Number(b.advance_required||0)===0?(b.special_request?'SPECIAL REQUEST: Our operator will review your booking and contact you. There is no deposit to pay before opening.':'PRE-LAUNCH RESERVED: No LKR 500 deposit is due. Keep this booking ID and arrive 15 minutes early. The session fee is collected when play begins.'):b.special_request?'SPECIAL REQUEST: Wait for admin approval before paying. The LKR 500 deposit applies after acceptance.':(String(b.payment_instructions||'').trim()||'Payment instructions have not been published. Contact the field admin and quote your booking reference before paying.');
    const paymentLines=doc.splitTextToSize(paymentText.slice(0,360),168).slice(0,3);
    doc.text(paymentLines,20,262);
    if(b.payment_contact_phone){doc.setTextColor(...lime);doc.setFont('helvetica','bold');doc.setFontSize(6.3);doc.text(`FIELD CONTACT: ${String(b.payment_contact_phone).slice(0,32)}`,20,271);}
    doc.setTextColor(...muted);doc.setFontSize(6.5);doc.text(Number(b.advance_required||0)===0?'IMPORTANT: Arrive 15 minutes early for check-in and safety briefing. No deposit is payable before opening. Special requests require owner approval. Venue opening is subject to operational readiness.':'IMPORTANT: Arrive 15 minutes early for check-in and safety briefing. A deposit request is not a receipt or confirmed booking. Your reservation is confirmed after the admin verifies LKR 500.',14,283,{maxWidth:182});
    doc.setDrawColor(...lime);doc.setLineWidth(1);doc.line(14,289,196,289);
    doc.setFontSize(6);doc.text('FIELDZERO · SRI LANKA · KEEP THIS REFERENCE FOR CHECK-IN',14,294);
    doc.save(`${b.booking_reference||'FIELDZERO-BOOKING'}-${Number(b.advance_required||0)===0?'PRELAUNCH-RESERVATION':'ADVANCE-REQUEST'}.pdf`);
  }
  async function loadMonthlyMvp(){
    const host=$('#monthlyMvpGrid');if(!host)return;
    if(!db){host.innerHTML='<div class="empty-state">Monthly MVP is unavailable while the database is disconnected.</div>';return;}
    const now=new Date().toISOString();
    const {data,error}=await db.from('fz_spotlight_cards')
      .select('title,subtitle,image_url,starts_at,ends_at,created_at')
      .eq('card_type','season_mvp').eq('active',true)
      .order('created_at',{ascending:false}).limit(20);
    if(error){host.innerHTML='<div class="empty-state">Monthly MVP is temporarily unavailable.</div>';console.warn('[FIELDZERO] Monthly MVP unavailable:',error.message);return;}
    const currentTime=Date.now();
    const card=(data||[]).find(item=>(!item.starts_at||new Date(item.starts_at).getTime()<=currentTime)&&(!item.ends_at||new Date(item.ends_at).getTime()>=currentTime));
    host.innerHTML=card?'<article class="monthly-mvp-card"><div class="monthly-mvp-photo">'+(card.image_url?'<img src="'+escapeAttr(card.image_url)+'" alt="'+escapeAttr(card.title)+'" loading="lazy">':'<div class="monthly-mvp-monogram">MVP</div>')+'</div><div class="monthly-mvp-copy"><span>FIELDZERO / MONTHLY MVP</span><h3>'+escapeHtml(card.title)+'</h3><p>'+escapeHtml(card.subtitle||'Recognised for outstanding performance, teamwork and sportsmanship.')+'</p><small>'+escapeHtml(card.starts_at?new Date(card.starts_at).toLocaleDateString('en-LK',{month:'long',year:'numeric'}):'CURRENT RECOGNITION')+'</small></div></article>':'<div class="empty-state">The next Monthly MVP will be announced after verified match results are reviewed.</div>';
  }
  async function loadHallOfFame(){
    const host=$('#hallOfFameGrid');if(!host)return;
    if(!db){host.innerHTML='<div class="empty-state">Hall of Fame is unavailable while the database is disconnected.</div>';return;}
    const {data,error}=await db.from('fz_spotlight_cards').select('title,subtitle,image_url,starts_at').eq('card_type','hall_of_fame').eq('active',true).order('starts_at',{ascending:false}).limit(12);
    if(error){host.innerHTML='<div class="empty-state">Hall of Fame entries are temporarily unavailable.</div>';console.warn('[FIELDZERO] Hall of Fame unavailable:',error.message);return;}
    const rows=data||[];
    host.innerHTML=rows.length?rows.map(card=>{const date=card.starts_at?new Date(card.starts_at).toLocaleDateString('en-LK',{month:'short',year:'numeric'}):'FIELDZERO LEGEND';return `<article class="hall-of-fame-card"><div class="hall-of-fame-photo"><img src="${escapeAttr(card.image_url)}" alt="${escapeHtml(card.title)}" loading="lazy"></div><div class="hall-of-fame-copy"><span>FIELDZERO LEGEND · ${escapeHtml(date)}</span><h3>${escapeHtml(card.title)}</h3><p>${escapeHtml(card.subtitle||'Recognised for outstanding contribution to the FIELDZERO community.')}</p></div></article>`;}).join(''):'<div class="empty-state">No Hall of Fame inductees yet. FIELDZERO legends will appear here.</div>';
  }
  async function loadPublicSpotlight(){
    if(!db)return;
    const fieldId=$('#arenaFieldSelect')?.value||'';
    const modal=$('#fzSpotlightModal');
    if(!fieldId||!modal||sessionStorage.getItem('fzSpotlightSeen'))return;
    // Never stack player spotlight promotions on top of the pre-launch opening countdown.
    if(fzTodaySL()<fzLaunchISO())return;
    const {data,error}=await db.from('fz_spotlight_cards')
      .select('title,subtitle,image_url,card_type')
      .eq('field_id',fieldId)
      .eq('active',true)
      .neq('card_type','hall_of_fame')
      .order('created_at',{ascending:false})
      .limit(1);
    if(error||!data?.length)return;
    const card=data[0];
    $('#fzSpotlightTitle').textContent=card.title;
    $('#fzSpotlightSubtitle').textContent=card.subtitle||'';
    $('#fzSpotlightKicker').textContent=card.card_type==='season_mvp'?'FIELDZERO / SEASON MVP':card.card_type==='top_player'?'FIELDZERO / PLAYER OF THE MOMENT':card.card_type==='special_occasion'?'FIELDZERO / SPECIAL OCCASION':'FIELDZERO / SPOTLIGHT';
    $('#fzSpotlightImage').style.backgroundImage=`url("${String(card.image_url).replace(/"/g,'%22')}")`;
    modal.hidden=false;
    sessionStorage.setItem('fzSpotlightSeen','1');
  }
  $('#arenaFieldSelect')?.addEventListener('change',()=>loadPublicSpotlight());
  $('#fzSpotlightClose')?.addEventListener('click',()=>{$('#fzSpotlightModal').hidden=true});
  const arenaReferralInput=$('#arenaReferralCode'),arenaReferralStatus=$('#arenaReferralStatus');
  const referralFromUrl=new URLSearchParams(location.search).get('ref');
  if(referralFromUrl&&arenaReferralInput)arenaReferralInput.value=referralFromUrl.trim().toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,24);
  if(arenaReferralInput)arenaReferralInput.addEventListener('blur',async()=>{const code=arenaReferralInput.value.trim().toUpperCase();arenaReferralInput.value=code;if(!code){if(arenaReferralStatus)arenaReferralStatus.textContent='';return;}if(!db){if(arenaReferralStatus)arenaReferralStatus.textContent='Referral code validation is unavailable right now.';return;}const sessionCheck=await db.auth.getSession();if(sessionCheck.data?.session){if(arenaReferralStatus)arenaReferralStatus.textContent='Your referral code will be checked securely when you submit the booking.';return;}const {data,error}=await db.from('public_fz_referral_codes').select('code,reward_points').eq('code',code).maybeSingle();if(arenaReferralStatus){arenaReferralStatus.textContent=error||!data?'Code not recognised. Check it or leave this field blank.':`Code verified. The referring operator can earn ${Number(data.reward_points)} XP after your visit is verified.`;arenaReferralStatus.dataset.valid=(!error&&!!data)?'true':'false';}});
  const arenaForm=$("#arenaBookingForm");
  if(arenaForm)arenaForm.addEventListener('submit',async e=>{
    e.preventDefault();
    if($("#submitArenaBooking")?.disabled)return;
    const fd=new FormData(arenaForm),el=$("#arenaBookingStatus");
    if(!db){status(el,'Booking system is temporarily unavailable.','error');return;}
    const modeName=String(fd.get('experience')||''),mode=fzModeByName(modeName);
    const special=fd.get('specialRequest')==='true',specialTime=String(fd.get('specialTime')||'');
    if(!mode&&!special){status(el,'Choose a game mode first. For another idea, choose Special Booking.','error');return;}
    const chosen=String(fd.get('startTime')||'');
    if(!chosen&&!special){status(el,'Choose an available start time.','error');return;}
    if(mode&&!special){
      const n=Number(fd.get('playerCount'));
      if(n<Number(mode.min_players)||n>Number(mode.max_players)){status(el,'Select the correct player count for this game mode.','error');return;}
    }
    const date=dateInput?.value,parts=(special&&specialTime?specialTime:chosen||'09:00').split(':').map(Number);
    const start=slDateTime(date,parts[0],parts[1]||0),end=new Date(start.getTime()+Number($("#arenaDuration").value||1)*3600000);
    if(date===fzLaunchISO() && publicFields.find(f=>f.id===$("#arenaFieldSelect")?.value)?.is_main && start<slDateTime(date,15)){
      status(el,'Opening day bookings start at 15:00. Choose 15:00 or later.','error');return;
    }
    if(!Number.isFinite(start.getTime())||start<=new Date()||(!special&&(start<slDateTime(date,9)||end>slDateTime(date,22)))){
      status(el,'Choose a future session between 09:00 and 22:00.','error');return;
    }
    const fieldId=$("#arenaFieldSelect")?.value||null;
    if(!fieldId||!publicFields.some(f=>f.id===fieldId)){status(el,'Choose an available FIELDZERO field before booking. If the field list is still loading, refresh the page.','error');return;}
    if(mode&&fzTeamKeys.has(mode.package_key)&&fzGroupPrice(mode.package_key,Number(fd.get('playerCount')))==null){status(el,'Could not calculate this group fee. Please select 6–12 players and try again.','error');return;}
    const payload={
      field_id:fieldId,real_name:String(fd.get('realName')||'').trim(),
      callsign:String(fd.get('callsign')||'').trim(),mobile:String(fd.get('mobile')||'').trim(),
      customer_email:String(fd.get('customerEmail')||'').trim(),experience:modeName,
      marketing_source:resolveMarketingSource(fd.get('marketingSource')),
      referral_code:String(fd.get('referralCode')||'').trim().toUpperCase()||null,
      booking_start:start.toISOString(),booking_end:end.toISOString(),
      player_count:Number(fd.get('playerCount')),special_request:special,
      notes:[modeName?'Experience: '+modeName:'',String(fd.get('notes')||'').trim()].filter(Boolean).join(' | ').slice(0,700),
      privacy_consent:true
    };
    const button=$("#submitArenaBooking"),advance=fzAdvanceAmount(fieldId);
    button.disabled=true;button.textContent='SAVING RESERVATION…';
    let rpc;
    try{rpc=await db.rpc('fz_submit_arena_booking',{p_booking:payload});}
    catch(err){rpc={error:err};}
    finally{button.disabled=false;fzUpdateBookingPaymentCopy();}
    const {data,error}=rpc||{};
    if(error){
      if(error.code==='23P01'||/already held or confirmed|no_overlap|exclusion constraint/i.test(error.message||'')){
        status(el,'Sorry, another customer has reserved this time. Please choose a different available slot. Your booking was not created.','error');
        await loadArenaSlots();
      }else{status(el,error.message||'Could not submit reservation. Please try again.','error');}
      return;
    }
    const booking=data?.[0];if(!booking){status(el,'Reservation saved, but booking ID could not be loaded. Please contact FIELDZERO.','error');return;}
    try{
      let paymentInfo={};
      if(advance>0){
        const response=await db.rpc('fz_public_field_payment_instructions',{p_field_id:payload.field_id});
        paymentInfo=Array.isArray(response.data)?response.data[0]||{}:{};
      }
      await generateCustomerBookingPdf({...payload,...booking,...paymentInfo,
        field_name:paymentInfo.field_name||$("#arenaFieldSelect")?.selectedOptions?.[0]?.textContent||'FIELDZERO FIELD',
        advance_required:advance,
        quoted_amount:mode?(fzGroupPrice(mode.package_key,payload.player_count)??(mode.price_amount!=null?Number(mode.price_amount)*payload.player_count:null)):null});
    }catch(err){console.warn('Booking reference PDF could not be created',err);}
    arenaForm.reset();
    if(referralFromUrl&&arenaReferralInput)arenaReferralInput.value=referralFromUrl.trim().toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,24);
    if(dateInput)dateInput.value=date;
    fzRenderModeInfo();await loadArenaSlots();
    const message=advance===0
      ?(special?'PRE-LAUNCH SPECIAL REQUEST RECEIVED · '+booking.booking_reference+'. No deposit is due. The owner will review and contact you.':'PRE-LAUNCH RESERVATION SAVED · '+booking.booking_reference+'. No deposit is due. Keep your booking reference and arrive 15 minutes early. Opening remains subject to field readiness.')
      :(special?'SPECIAL REQUEST RECEIVED · '+booking.booking_reference+'. Await the operator’s acceptance before paying the LKR 500 advance.':'BOOKING REQUEST RECEIVED · '+booking.booking_reference+'. LKR 500 advance is required before confirmation.');
    status(el,message,'success');
  });
  const profileForm=$("#profileSearchForm");if(profileForm)profileForm.addEventListener('submit',async e=>{e.preventDefault();const box=$("#playerProfile"),call=$("#profileCallsign").value.trim();if(!db){box.innerHTML='<div class="empty-state">Database is not configured.</div>';return}box.innerHTML='<div class="empty-state">Retrieving verified operator record…</div>';const {data,error}=await db.from('public_player_profiles').select('callsign,player_rank,player_points,playing_hours,matches_played,wins,preferred_role,joined_on,win_rate,team_name,membership_name,membership_status,membership_expires_at').ilike('callsign',call).maybeSingle();if(error||!data){box.innerHTML='<div class="empty-state">No approved player profile found for that callsign.</div>';return}const matches=Math.max(0,Number(data.matches_played)||0),wins=Math.max(0,Number(data.wins)||0),hours=Math.max(0,Number(data.playing_hours)||0);const achievements=[{name:'FIRST DEPLOYMENT',detail:'Complete your first verified match',earned:matches>=1,value:matches,target:1},{name:'FIELD REGULAR',detail:'Complete 10 verified matches',earned:matches>=10,value:matches,target:10},{name:'FIELD VETERAN',detail:'Complete 25 verified matches',earned:matches>=25,value:matches,target:25},{name:'FIRST VICTORY',detail:'Record your first verified win',earned:wins>=1,value:wins,target:1},{name:'TEN WINS',detail:'Record 10 verified wins',earned:wins>=10,value:wins,target:10},{name:'TIME ON FIELD',detail:'Record 10 verified playing hours',earned:hours>=10,value:hours,target:10}];const earned=achievements.filter(a=>a.earned).length;box.innerHTML=`<article class="profile-card"><div class="profile-card-topline"><span>FIELDZERO / OPERATOR DOSSIER</span><span>RECORD VERIFIED</span></div><div class="profile-call">${escapeHtml(data.callsign)}</div><div class="profile-sub">${escapeHtml(data.team_name||'INDEPENDENT')} · ${escapeHtml(data.player_rank)}</div><div class="profile-membership">${escapeHtml(data.membership_status==='active'?data.membership_name:(data.membership_status==='expired'?'EXPIRED · '+data.membership_name:'RECRUIT / COMMUNITY'))}</div><div class="profile-stats"><div><b>${Number(data.player_points)}</b><span>POINTS</span></div><div><b>${hours.toFixed(1)}</b><span>PLAY HOURS</span></div><div><b>${matches}</b><span>MATCHES</span></div><div><b>${wins}</b><span>WINS</span></div><div><b>${Number(data.win_rate)||0}%</b><span>WIN RATE</span></div><div><b>${escapeHtml(data.preferred_role||'All-rounder')}</b><span>ROLE</span></div></div><div class="profile-achievement-head"><div><span>OPERATOR MILESTONES</span><b>${earned} / ${achievements.length} UNLOCKED</b></div><p>Milestones are calculated from admin-maintained match and attendance records.</p></div><div class="profile-achievements">${achievements.map(a=>`<div class="profile-achievement ${a.earned?'earned':'locked'}"><span class="achievement-mark">${a.earned?'✦':'◇'}</span><div><b>${a.name}</b><small>${a.detail}</small></div><span class="achievement-state">${a.earned?'EARNED':'LOCKED'}</span></div>`).join('')}</div><div class="profile-card-footer"><small>Roster since ${escapeHtml(data.joined_on||'—')} · Statistics maintained by FIELDZERO admin.</small><button class="button button-lime" id="shareOperatorRecord" type="button">SHARE OPERATOR RECORD ↗</button></div></article>`;const shareButton=box.querySelector('#shareOperatorRecord');shareButton?.addEventListener('click',async()=>{const shareText=`FIELDZERO / OPERATOR RECORD\n\n${data.callsign} · ${data.player_rank}\n${data.team_name||'Independent Operator'}\n${matches} matches · ${wins} wins · ${hours.toFixed(1)} playing hours\n${earned}/${achievements.length} milestones earned\n\nOWN THE FIELD. BUILD YOUR SQUAD.\nhttps://auto-0.github.io/fieldzero-community/#playerlookup`;try{if(navigator.share){await navigator.share({title:'FIELDZERO Operator Record',text:shareText});}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(shareText);shareButton.textContent='COPIED TO CLIPBOARD ✓';}else{window.prompt('Copy your FIELDZERO operator record:',shareText);}}catch(err){if(err?.name!=='AbortError')console.warn('[FIELDZERO] Share failed:',err);}});});
  async function loadChallengeTeams(){
    const ids=['leaderTeam','challengingTeam','challengedTeam'];
    if(!db){ids.forEach(id=>{const el=$('#'+id);if(el)el.innerHTML='<option value="">Database unavailable</option>'});return}
    const {data,error}=await db.from('public_challenge_teams').select('id,name,team_rank,points,member_count').order('team_rank').order('name');
    if(error){ids.forEach(id=>{const el=$('#'+id);if(el)el.innerHTML='<option value="">Squads unavailable — check database migration</option>'});const help=$('#challengeTeamHelp');if(help)help.textContent='Squad list failed to load. The site owner should apply upgrade-v6.sql and check public view permissions.';return}
    const rows=data||[];
    ids.forEach(id=>{const el=$('#'+id);if(!el)return;const previous=el.value;el.innerHTML='<option value="">'+(rows.length?'Choose a squad…':'No public squads yet — ask admin to assign approved players')+'</option>'+rows.map(t=>`<option value="${escapeAttr(t.id)}">${escapeHtml(t.name)} · ${Number(t.member_count||0)}/5 · #${Number(t.team_rank||0)}</option>`).join('');if(rows.some(t=>t.id===previous))el.value=previous;});
    const help=$('#challengeTeamHelp');if(help)help.textContent=rows.length>=2?'Choose two different active squads. Squads with 1–5 players can be challenged.':`Currently ${rows.length} public squad${rows.length===1?'':'s'}. At least two squads with approved members are needed for a challenge.`;
  }
  if(db)loadChallengeTeams();
  const leaderForm=$('#leaderForm');if(leaderForm){leaderForm.innerHTML='<div class="empty-state">Squad members can request captain status from their FIELDZERO Operator Account. The central admin will organise a YES / NO WhatsApp group poll before approval.</div>'; }
  $('#challengingTeam')?.addEventListener('change',()=>{const own=$('#challengingTeam').value,opponent=$('#challengedTeam');if(opponent&&opponent.value===own)opponent.value='';if(opponent)Array.from(opponent.options).forEach(o=>{o.disabled=!!own&&o.value===own;});});
  const challengeForm=$('#challengeForm');if(challengeForm)challengeForm.addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(challengeForm),el=$('#challengeStatus');if(!db){status(el,'Database is not configured.','error');return}if(fd.get('challengingTeam')===fd.get('challengedTeam')){status(el,'Choose two different squads.','error');return}const {error}=await db.from('team_challenges').insert({challenging_team_id:fd.get('challengingTeam'),challenged_team_id:fd.get('challengedTeam'),leader_callsign:String(fd.get('leaderCallsign')).trim(),leader_mobile:String(fd.get('leaderMobile')).trim(),proposed_format:fd.get('format'),proposed_date:fd.get('proposedDate')||null,message:String(fd.get('message')||'').trim()});status(el,error?'Could not submit challenge. Check V2 migration and choose an active squad.':'Challenge sent to FIELDZERO admin for review. The admin must contact the challenged team leader; this starter does not send automatic WhatsApp/push alerts.',error?'error':'success');if(!error)challengeForm.reset();});

  if (!db) { notConfigured(); loadFields(); }
  else Promise.all([loadRoster(), loadTeams(), loadEvents(), loadFields()]);

  // V21.2 public leaderboard: public-safe views only. Squad visibility is
  // derived from active approved membership by the V21.2 SQL migration.
  let currentBoard = "players";
  async function loadLeaderboard(board = currentBoard) {
    currentBoard = board === "teams" ? "teams" : "players";
    const target = $("#leaderboardTable");
    if (!target) return;
    document.querySelectorAll("[data-board]").forEach(button => {
      button.classList.toggle("active", button.dataset.board === currentBoard);
      button.setAttribute("aria-pressed", button.dataset.board === currentBoard ? "true" : "false");
    });

    if (!db) {
      target.innerHTML = '<div class="empty-state">The FIELDZERO database is not connected. Rankings are temporarily unavailable.</div>';
      return;
    }

    const isTeams = currentBoard === "teams";
    const view = isTeams ? "public_teams" : "public_player_profiles";
    const columns = isTeams
      ? "id,name,team_rank,points,member_count"
      : "callsign,player_rank,player_points,matches_played,wins";

    target.setAttribute("aria-live", "polite");
    target.innerHTML = '<div class="empty-state">Loading ' + (isTeams ? 'squad' : 'operator') + ' rankings…</div>';

    try {
      let query = db.from(view).select(columns).order(isTeams ? "points" : "player_points", { ascending: false });
      if (isTeams) query = query.order("team_rank", { ascending: true }).order("name", { ascending: true });
      const { data, error } = await query.limit(10);

      if (error) {
        console.error("[FIELDZERO] Public leaderboard query failed:", { view, code: error.code, message: error.message, details: error.details });
        target.innerHTML = '<div class="empty-state">' + (isTeams
          ? 'Squad rankings could not be loaded. The administrator should apply the V21.2 public squad leaderboard SQL repair and confirm public view access.'
          : 'Operator rankings could not be loaded. Please try again later.') + '</div>';
        return;
      }

      if (!Array.isArray(data) || data.length === 0) {
        target.innerHTML = '<div class="empty-state">' + (isTeams
          ? 'No public squads yet. A squad appears here when it has 1–5 active approved operators. Ask an admin to check squad membership.'
          : 'No verified operator scores yet. Rankings appear after the admin records results and points.') + '</div>';
        return;
      }

      // Keep the Top Operators visually consistent with the compact public operator roster.
      // All ten positions use the same tidy list rows; podium colours only accent the rank marker.
      const rows = data.map((row, index) => {
        const name = isTeams ? row.name : row.callsign;
        const points = Number(isTeams ? row.points : row.player_points) || 0;
        const safeName = escapeHtml(name || (isTeams ? "UNNAMED SQUAD" : "UNKNOWN OPERATOR"));
        const subtitle = isTeams
          ? `${Number(row.member_count) || 0}/5 ACTIVE OPERATORS · SQUAD RANK #${Number(row.team_rank) || index + 1}`
          : `${escapeHtml(row.player_rank || "ROOKIE")} · ${Number(row.matches_played) || 0} MATCHES · ${Number(row.wins) || 0} WINS`;
        const rank = index + 1;
        const rankClass = rank <= 3 ? ` leaderboard-top-rank-${rank}` : "";
        return `<div class="operator-row leaderboard-operator-row${rankClass}">
          <span class="operator-row-index">${String(rank).padStart(2, "0")}</span>
          <span class="operator-row-avatar" aria-hidden="true">${rank === 1 ? "★" : rank === 2 ? "◆" : rank === 3 ? "▲" : (isTeams ? "⌂" : "◎")}</span>
          <div class="operator-row-main"><b>${safeName}</b><small>${subtitle}</small></div>
          <span class="leaderboard-points">${points.toLocaleString()}<small>PTS</small></span>
          <button class="leaderboard-share" type="button" data-share-rank="${rank}" data-share-name="${escapeAttr(name || "FIELDZERO PLAYER")}" data-share-points="${points}" data-share-board="${isTeams ? "squad" : "operator"}" aria-label="Share ranking for ${safeName}">↗</button>
        </div>`;
      }).join("");
      target.innerHTML = `<div class="leaderboard-operator-list">${rows}</div>`;
      target.querySelectorAll("[data-share-rank]").forEach(button => {
        button.addEventListener("click", async () => {
          const shareText = `FIELDZERO ${button.dataset.shareBoard.toUpperCase()} RANKING\n#${button.dataset.shareRank} — ${button.dataset.shareName}\n${Number(button.dataset.sharePoints).toLocaleString()} POINTS\nOWN THE FIELD. BUILD YOUR SQUAD.\nhttps://auto-0.github.io/fieldzero-community/#leaderboards`;
          try {
            if (navigator.share) await navigator.share({ title: "FIELDZERO Field Records", text: shareText });
            else if (navigator.clipboard?.writeText) {
              await navigator.clipboard.writeText(shareText);
              button.textContent = "COPIED ✓";
            }
          } catch (shareError) {
            if (shareError?.name !== "AbortError") console.warn("[FIELDZERO] Share action unavailable:", shareError);
          }
        });
      });
    } catch (error) {
      console.error("[FIELDZERO] Unexpected leaderboard error:", error);
      target.innerHTML = '<div class="empty-state">Rankings could not be loaded right now. Please refresh the page.</div>';
    }
  }

  document.querySelectorAll("[data-board]").forEach(button => {
    button.addEventListener("click", () => loadLeaderboard(button.dataset.board));
  });
  loadLeaderboard();

  // Seasonal championship: public projection exposes callsigns and aggregate points only.
  let fieldzeroSeasons=[];
  async function loadSeasonChampionships(selectedId=''){
    const picker=$('#seasonPicker'),host=$('#seasonLeaderboard'),meta=$('#seasonMeta'),status=$('#seasonStatus');
    if(!picker||!host||!db)return;
    const {data:seasons,error}=await db.from('fz_competition_seasons')
      .select('id,title,season_code,description,starts_on,ends_on,field_id,arena_fields(name)')
      .eq('active',true).order('starts_on',{ascending:false});
    if(error){picker.innerHTML='<option value="">Season list unavailable</option>';host.innerHTML='<div class="empty-state">Season standings are temporarily unavailable. Please try again later.</div>';console.warn('[FIELDZERO] Season list unavailable:',error.message);return;}
    fieldzeroSeasons=seasons||[];
    if(!fieldzeroSeasons.length){picker.innerHTML='<option value="">No published season</option>';status.textContent='SEASON NOT ANNOUNCED';meta.innerHTML='';host.innerHTML='<div class="empty-state">The next FIELDZERO Championship has not been announced yet. Keep training and watch this space.</div>';return;}
    picker.innerHTML=fieldzeroSeasons.map(s=>`<option value="${escapeAttr(s.id)}">${escapeHtml(s.title)} · ${escapeHtml(s.season_code)}</option>`).join('');
    const chosen=fieldzeroSeasons.find(s=>s.id===selectedId)||fieldzeroSeasons[0];picker.value=chosen.id;
    const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Colombo'}).format(new Date());
    const state=today<chosen.starts_on?'UPCOMING':today>chosen.ends_on?'COMPLETED':'LIVE SEASON';
    status.textContent=state;
    meta.innerHTML=`<div><span>COMPETITION</span><b>${escapeHtml(chosen.title)}</b></div><div><span>FIELD</span><b>${escapeHtml(chosen.arena_fields?.name||'FIELDZERO ARENA')}</b></div><div><span>DATES · SRI LANKA</span><b>${escapeHtml(chosen.starts_on)} — ${escapeHtml(chosen.ends_on)}</b></div>${chosen.description?`<p>${escapeHtml(chosen.description)}</p>`:''}`;
    host.innerHTML='<div class="empty-state">Calculating verified season points…</div>';
    const {data:rows,error:rankError}=await db.from('public_fz_season_leaderboard')
      .select('callsign,season_points,season_rank')
      .eq('season_id',chosen.id).order('season_rank',{ascending:true}).order('season_points',{ascending:false}).order('callsign',{ascending:true}).limit(10);
    if(rankError){host.innerHTML='<div class="empty-state">Season rankings could not be loaded. Please contact FIELDZERO admin.</div>';console.warn('[FIELDZERO] Season leaderboard unavailable:',rankError.message);return;}
    if(!rows?.length){host.innerHTML='<div class="empty-state">No season points have been recorded yet. The standings will appear after the first verified session.</div>';return;}
    const cards=rows.map((r,i)=>{const rank=Number(r.season_rank)||i+1,points=Number(r.season_points)||0,name=escapeHtml(r.callsign||'OPERATOR');return `<article class="season-rank-row season-rank-${rank<=3?rank:'other'}"><span class="season-rank-number">${String(rank).padStart(2,'0')}</span><div><b>${name}</b><small>${rank===1?'SEASON LEADER':rank===2?'RUNNER-UP':rank===3?'THIRD PLACE':'FIELD OPERATOR'}</small></div><strong>${points.toLocaleString()}<small>XP</small></strong><button type="button" class="season-share" data-season-share="${escapeAttr(r.callsign||'OPERATOR')}" data-season-rank="${rank}" data-season-points="${points}">↗</button></article>`;}).join('');
    host.innerHTML=cards;
    host.querySelectorAll('[data-season-share]').forEach(btn=>btn.addEventListener('click',async()=>{const text=`FIELDZERO SEASON CHAMPIONSHIP\n#${btn.dataset.seasonRank} · ${btn.dataset.seasonShare}\n${Number(btn.dataset.seasonPoints).toLocaleString()} SEASON XP\nOWN THE FIELD. BUILD YOUR SQUAD.\nhttps://auto-0.github.io/fieldzero-community/#seasonChampionship`;try{if(navigator.share)await navigator.share({title:'FIELDZERO Season Championship',text});else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);btn.textContent='✓';}}catch(e){if(e?.name!=='AbortError')console.warn('[FIELDZERO] Season share unavailable:',e);}}));
  }
  $('#seasonPicker')?.addEventListener('change',e=>loadSeasonChampionships(e.target.value));
  loadSeasonChampionships();
  loadMonthlyMvp();
  loadHallOfFame();



  // Public, immediately published feedback. Display names are optional; no contact details are collected.
  const feedbackForm=$('#feedbackForm');
  let allPublicFeedback=[];
  function renderFeedback(){
    const list=$('#feedbackList'), summary=$('#feedbackSummary'); if(!list||!summary)return;
    const selected=$('#feedbackFieldFilter')?.value||'all';
    const rows=allPublicFeedback.filter(r=>selected==='all'||r.field_id===selected);
    const avg=rows.length?rows.reduce((a,r)=>a+Number(r.rating||0),0)/rows.length:0;
    summary.textContent=rows.length?`★ ${avg.toFixed(1)} / 5 · ${rows.length} RECENT`:'NO RATINGS YET';
    list.innerHTML=rows.length?rows.slice(0,12).map(r=>`<article class="feedback-card"><div class="feedback-card-top"><b>${escapeHtml(r.display_name||'FIELDZERO PLAYER')}</b><span class="feedback-stars" aria-label="${Number(r.rating)} out of 5 stars">${'★'.repeat(Math.max(0,Math.min(5,Number(r.rating)||0)))}${'☆'.repeat(5-Math.max(0,Math.min(5,Number(r.rating)||0)))}</span></div><p>${escapeHtml(r.comment)}</p><small>${escapeHtml(fieldNames.get(r.field_id)||'FIELDZERO FIELD')} · ${new Date(r.created_at).toLocaleDateString(undefined,{day:'2-digit',month:'short',year:'numeric'})}</small></article>`).join(''):'<div class="empty-state">No feedback has been published for this field yet.</div>';
  }
  async function loadFeedback(){
    const list=$('#feedbackList'), summary=$('#feedbackSummary'); if(!list||!summary)return;
    if(!db){list.innerHTML='<div class="empty-state">Feedback will appear after the site database is configured.</div>';summary.textContent='DATABASE OFFLINE';return;}
    const {data,error}=await db.from('public_feedback').select('id,display_name,rating,comment,created_at,field_id').order('created_at',{ascending:false}).limit(100);
    if(error){list.innerHTML='<div class="empty-state">Feedback could not load. The site owner should apply upgrade-v6.sql.</div>';summary.textContent='UNAVAILABLE';return;}
    allPublicFeedback=data||[];renderFeedback();
  }
  $('#feedbackFieldFilter')?.addEventListener('change',renderFeedback);
  document.querySelectorAll('.star-picker input[type="radio"]').forEach(radio=>radio.addEventListener('change',()=>{const group=radio.closest('.star-picker');group?.querySelectorAll('label').forEach(label=>label.classList.toggle('selected',Number(label.querySelector('input').value)<=Number(radio.value)));}));
  if(feedbackForm)feedbackForm.addEventListener('submit',async e=>{
    e.preventDefault();const el=$('#feedbackStatus'),button=$('#submitFeedback'),fd=new FormData(feedbackForm);
    if(!db){status(el,'Feedback is unavailable until the site database is configured.','error');return;}
    const rating=Number(fd.get('rating')),comment=String(fd.get('comment')||'').trim(),display_name=String(fd.get('displayName')||'').trim().slice(0,32);
    if(!(rating>=1&&rating<=5)){status(el,'Please select a star rating from 1 to 5.','error');return;}
    if(comment.length<5){status(el,'Please add a little more detail (at least 5 characters).','error');return;}
    button.disabled=true;const {error}=await db.from('feedback').insert({field_id:fd.get('field_id'),display_name:display_name||'FIELDZERO PLAYER',rating,comment,published:true});button.disabled=false;
    if(error){status(el,'Could not publish feedback. The site owner should apply upgrade-v6.sql and check database permissions.','error');return;}
    feedbackForm.reset();const fbField=$('#feedbackFieldSelect');if(fbField)fbField.value=publicFields.find(f=>f.is_main)?.id||publicFields[0]?.id||'';document.querySelectorAll('.star-picker label').forEach(label=>label.classList.remove('selected'));status(el,'Thanks — your feedback is now published. Please keep comments respectful.','success');await loadFeedback();
  });
  loadFeedback();

  // Session gallery: admin-uploaded public photos with lightbox and optional featured pop-up.
  const galleryGrid=$('#galleryGrid'), galleryCount=$('#galleryCount'), lightbox=$('#photoLightbox');
  let galleryPhotos=[], allGalleryPhotos=[], lightboxIndex=0;
  function renderGallery(){
    if(!galleryGrid||!galleryCount)return;
    const filter=$('#galleryFieldFilter')?.value||'all';
    galleryPhotos=allGalleryPhotos.filter(photo=>filter==='all'||photo.field_id===filter);
    galleryCount.textContent=`${galleryPhotos.length} SESSION PHOTO${galleryPhotos.length===1?'':'S'}`;
    if(!galleryPhotos.length){galleryGrid.innerHTML='<div class="empty-state gallery-empty">No session photos have been published yet. FIELDZERO highlights will appear here after the first gallery upload.</div>';return;}
    galleryGrid.innerHTML=galleryPhotos.map((photo,i)=>`<button type="button" class="gallery-card" data-gallery-index="${i}" aria-label="View ${escapeAttr(photo.title||'session photo')}"><img src="${escapeAttr(photo.image_url)}" alt="${escapeAttr(photo.title||'FIELDZERO session photo')}" loading="lazy"><span class="gallery-open-mark">↗</span><span class="gallery-card-copy"><small>${escapeHtml(photo.session_name||'FIELDZERO SESSION')}</small><b>${escapeHtml(photo.title||'FIELD MOMENT')}</b></span></button>`).join('');
    galleryGrid.querySelectorAll('[data-gallery-index]').forEach(button=>button.addEventListener('click',()=>openLightbox(Number(button.dataset.galleryIndex))));
  }
  async function loadGallery(){
    if(!galleryGrid)return;
    if(!db){galleryGrid.innerHTML='<div class="empty-state gallery-empty">Connect the FIELDZERO database to load session photos.</div>';if(galleryCount)galleryCount.textContent='GALLERY OFFLINE';galleryPopupReady=true;maybeShowAnnouncement();return;}
    const {data,error}=await db.from('public_gallery_photos').select('id,title,session_name,image_url,popup_featured,created_at,field_id').order('created_at',{ascending:false});
    if(error){galleryGrid.innerHTML='<div class="empty-state gallery-empty">The gallery database is not ready yet. The site owner should run supabase/upgrade-v7-gallery.sql.</div>';galleryCount.textContent='GALLERY UNAVAILABLE';galleryPopupReady=true;maybeShowAnnouncement();return;}
    allGalleryPhotos=data||[];renderGallery();
    featuredPhotoForPopup=allGalleryPhotos.find(photo=>photo.popup_featured)||null;
    galleryPopupReady=true;
    maybeShowAnnouncement();
  }
  function openLightbox(index){if(!galleryPhotos.length)return;lightboxIndex=(index+galleryPhotos.length)%galleryPhotos.length;const photo=galleryPhotos[lightboxIndex];$('#lightboxImage').src=photo.image_url;$('#lightboxImage').alt=photo.title||'FIELDZERO session photo';$('#lightboxCaption').textContent=`${photo.session_name||'FIELDZERO SESSION'} / ${photo.title||'FIELD MOMENT'} · ${lightboxIndex+1} OF ${galleryPhotos.length}`;lightbox.hidden=false;document.body.style.overflow='hidden';}
  function closeLightbox(){lightbox.hidden=true;document.body.style.overflow='';$('#lightboxImage').src='';}
  $('#lightboxClose')?.addEventListener('click',closeLightbox);$('#lightboxPrev')?.addEventListener('click',()=>openLightbox(lightboxIndex-1));$('#lightboxNext')?.addEventListener('click',()=>openLightbox(lightboxIndex+1));
  lightbox?.addEventListener('click',e=>{if(e.target===lightbox)closeLightbox()});
  function closeFeaturedPopup(){const popup=$('#featuredPopup');popup.hidden=true;document.body.style.overflow='';}
  $('#featuredPopupClose')?.addEventListener('click',closeFeaturedPopup);$('#featuredPopupView')?.addEventListener('click',()=>{closeFeaturedPopup();location.hash='#gallery'});
  $('#featuredPopup')?.addEventListener('click',e=>{if(e.target.id==='featuredPopup')closeFeaturedPopup()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(lightbox&&!lightbox.hidden)closeLightbox();if(!$('#featuredPopup').hidden)closeFeaturedPopup();if(announcementPopup&&!announcementPopup.hidden)closeAnnouncement();}else if(lightbox&&!lightbox.hidden&&e.key==='ArrowRight')openLightbox(lightboxIndex+1);else if(lightbox&&!lightbox.hidden&&e.key==='ArrowLeft')openLightbox(lightboxIndex-1)});

  // V18 — member account, profile, squad discovery and captain workflow.
  // Unified OPERATOR ACCOUNT: registration and login are tabs in one section.
  const operatorRegistrationForm = $('#registrationForm');
  const operatorLoginForm = $('#memberLoginForm');
  const operatorTabs = document.querySelector('.fz-operator-tabs');
  let currentOperatorTab=location.hash==='#memberArea'?'login':'register';
  function showOperatorTab(mode){
    currentOperatorTab=mode==='login'?'login':'register';
    document.querySelectorAll('[data-operator-tab]').forEach(b=>{const active=b.dataset.operatorTab===currentOperatorTab;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));});
    if(operatorRegistrationForm)operatorRegistrationForm.hidden=currentOperatorTab!=='register';
    if(operatorLoginForm)operatorLoginForm.hidden=currentOperatorTab!=='login';
  }
  document.querySelectorAll('[data-operator-tab]').forEach(tab=>tab.addEventListener('click',()=>showOperatorTab(tab.dataset.operatorTab)));
  window.addEventListener('hashchange',()=>{
    if(location.hash==='#register')showOperatorTab('register');
    else if(location.hash==='#memberArea')showOperatorTab('login');
  });
  showOperatorTab(currentOperatorTab);

  const memberLoginForm = $('#memberLoginForm');
  let memberContext = null, memberSquads = [];
  const memberMsg = (el, text, kind='') => { if(el) status(el,text,kind); };
  function showMemberRecoveryForm(){
    const form=$('#memberPasswordUpdate');
    if(!form)return;
    if(operatorRegistrationForm)operatorRegistrationForm.hidden=true;
    if(operatorLoginForm)operatorLoginForm.hidden=true;
    if(operatorTabs)operatorTabs.hidden=true;
    if($('#memberDashboard'))$('#memberDashboard').hidden=true;
    form.hidden=false;
    memberMsg($('#memberPasswordStatus'),'Reset link verified. Enter and confirm your new password.','success');
    requestAnimationFrame(()=>$('#memberArea')?.scrollIntoView({behavior:'smooth',block:'start'}));
  }
  function memberStat(label,value){return `<div><b>${escapeHtml(value ?? '0')}</b><small>${escapeHtml(label)}</small></div>`;}
  async function loadMemberAccount(){
    if(!db || !$('#memberDashboard')) return;
    const {data:{session}} = await db.auth.getSession();
    if(fzPasswordRecoveryActive && session){showMemberRecoveryForm();return;}
    if(!session){$('#memberPasswordUpdate').hidden=true;if(operatorTabs)operatorTabs.hidden=false;showOperatorTab(currentOperatorTab);$('#memberDashboard').hidden=true;memberContext=null;return;}
    $('#memberLoginForm').hidden=true;$('#registrationForm').hidden=true;if(operatorTabs)operatorTabs.hidden=true;$('#memberDashboard').hidden=false;
    const {data,error}=await db.rpc('fz_member_get_context');
    if(error){memberMsg($('#memberLoginStatus'),`Operator profile service error: ${error.message||'Unknown database error'}. Ask admin to check V18/V21 migrations and RPC permissions.`,'error');return;}
    memberContext=data;$('#memberMembershipPanel').hidden=true;
    if(data?.state==='pending'){
      const op=data.operator||{}; $('#memberWelcome').textContent=(op.callsign||'OPERATOR').toUpperCase(); $('#memberAccountStatus').textContent='APPLICATION RECEIVED · WAITING FOR ADMIN REVIEW'; $('#memberRealName').textContent=(op.real_name||'NAME NOT AVAILABLE').toUpperCase(); $('#memberCallsignTag').textContent='CALLSIGN / '+(op.callsign||'—'); $('#memberRankTag').textContent='STATUS / PENDING'; $('#memberOperatorStatusTag').textContent='PENDING REVIEW'; $('#memberPrivateEmail').textContent=op.contact_email||'—'; $('#memberPrivateMobile').textContent=op.mobile||'—'; $('#memberBlaster').textContent=op.primary_blaster||'—'; $('#memberPlayStyle').textContent=op.play_style||'—'; $('#memberApplicationState').textContent='PENDING ADMIN REVIEW'; $('#memberStats').innerHTML='<p class="empty-state">Your operator application is in the FIELDZERO queue. Wait for admin approval before your player statistics and squad access are activated.</p>'; $('#memberTeamInfo').textContent='Squad access unlocks after approval.'; $('#memberTeamActions').innerHTML=''; $('#memberSquadResults').innerHTML=''; return;
    }
    if(data?.state==='rejected'){const op=data.operator||{};$('#memberWelcome').textContent=(op.callsign||'OPERATOR').toUpperCase();$('#memberAccountStatus').textContent='APPLICATION NOT APPROVED · CONTACT FIELDZERO ADMIN';$('#memberRealName').textContent=(op.real_name||'OPERATOR').toUpperCase();$('#memberCallsignTag').textContent='CALLSIGN / '+(op.callsign||'—');$('#memberRankTag').textContent='STATUS / REVIEW REQUIRED';$('#memberOperatorStatusTag').textContent='REVIEW REQUIRED';$('#memberPrivateEmail').textContent=op.contact_email||'—';$('#memberApplicationState').textContent='REJECTED';$('#memberStats').innerHTML='<p class="empty-state">Your application was not approved. Contact FIELDZERO admin for clarification before submitting another application.</p>';$('#memberTeamInfo').textContent='Squad access is not active.';$('#memberTeamActions').innerHTML='';return;}
    if(data?.state==='not_linked'){
      $('#memberWelcome').textContent='ACCOUNT LINK REQUEST';$('#memberAccountStatus').textContent='Your existing player record is waiting for admin verification.';
      $('#memberStats').innerHTML='<p class="empty-state">Your operator profile and results will unlock after your application is approved or your existing profile is linked by an admin.</p>';
      $('#memberTeamInfo').textContent='Available after account approval.';$('#memberTeamActions').innerHTML='';$('#memberSquadResults').innerHTML='';return;
    }
    if(data?.state!=='active'){
      $('#memberWelcome').textContent='PROFILE INACTIVE';$('#memberAccountStatus').textContent='This account does not currently have an active FIELDZERO player profile. Contact the admin.';$('#memberStats').innerHTML='';return;
    }
    const p=data.player||{}, a=data.account||{}, team=data.team;
    const operator=data.operator||{};
    $('#memberWelcome').textContent=(a.display_name||p.callsign||'OPERATOR').toUpperCase();
    $('#memberRealName').textContent=(operator.real_name||a.display_name||'OPERATOR').toUpperCase(); $('#memberCallsignTag').textContent='CALLSIGN / '+(p.callsign||'—'); $('#memberRankTag').textContent='RANK / '+(p.player_rank||'ROOKIE'); $('#memberOperatorStatusTag').textContent='ACTIVE OPERATOR'; $('#memberPrivateEmail').textContent=operator.contact_email||'—'; $('#memberPrivateMobile').textContent=operator.mobile||'—'; $('#memberBlaster').textContent=operator.primary_blaster||'—'; $('#memberPlayStyle').textContent=operator.play_style||'—'; $('#memberApplicationState').textContent=operator.application_status||'APPROVED';
    $('#memberAccountStatus').textContent=team?`Active operator · ${team.name}${team.is_leader?' · Squad captain':''}`:'Active operator · Independent player';
    $('#memberCallsign').value=p.callsign||'';$('#memberDisplayName').value=a.display_name||'';
    const img=$('#memberAvatarPreview'), fallback=$('#memberAvatarFallback');
    if(a.avatar_url){img.src=a.avatar_url;img.hidden=false;fallback.hidden=true;}else{img.removeAttribute('src');img.hidden=true;fallback.hidden=false;fallback.textContent=(p.callsign||'FZ').slice(0,2).toUpperCase();}
    $('#memberStats').innerHTML=[memberStat('PLAYER POINTS',Number(p.player_points||0).toLocaleString()),memberStat('MATCHES',p.matches_played||0),memberStat('WINS',p.wins||0),memberStat('PLAY HOURS',Number(p.playing_hours||0).toFixed(1))].join('');
    $('#memberMembershipPanel').hidden=false;
    const {data:membershipData,error:membershipError}=await db.rpc('fz_member_get_membership');
    const membership=membershipData||{status:'none'};
    const activeMembership=membership.status==='active';
    $('#memberMembershipName').textContent=activeMembership?(membership.plan_name||'OPERATOR'):(membership.status==='expired'?(membership.plan_name||'MEMBERSHIP')+' · EXPIRED':'RECRUIT / COMMUNITY');
    $('#memberMembershipStatusTag').textContent=activeMembership?'ACTIVE MEMBERSHIP':String(membership.status||'none').toUpperCase();
    $('#memberMembershipNumber').textContent=membership.membership_number||'COMMUNITY ACCOUNT';
    $('#memberMembershipExpiry').textContent=activeMembership&&membership.expires_at?new Date(membership.expires_at).toLocaleDateString('en-LK',{day:'2-digit',month:'short',year:'numeric'}):'—';
    $('#memberMembershipCredits').textContent=activeMembership?String(membership.sessions_remaining??0)+' / '+String(membership.sessions_included??0):'NOT INCLUDED';
    if(membershipError) console.warn('FIELDZERO membership details unavailable:',membershipError.message);

    $('#memberTeamInfo').innerHTML=team?`<b>${escapeHtml(team.name)}</b><p>${Number(team.member_count||0)}/5 members ${team.is_leader?'· YOU ARE CAPTAIN':''}</p>`:(data.pending_join?`<p>Join request pending for <b>${escapeHtml(data.pending_join.team_name||'a squad')}</b>. The squad captain must approve it.</p>`:'<p>You are currently an independent operator.</p>');
    $('#memberTeamActions').innerHTML=team?`<button class="button button-ghost" type="button" id="memberLeaveTeam">LEAVE SQUAD</button>${team.is_leader?'':` <button class="button button-ghost" type="button" id="memberRequestLeader">REQUEST CAPTAIN STATUS</button>`}`:'';
    $('#memberLeaveTeam')?.addEventListener('click',async()=>{if(!confirm('Leave your current squad? Your player results will remain.'))return;const {error}=await db.rpc('fz_member_leave_team');if(error){memberMsg($('#memberProfileStatus'),error.message,'error');return;}await loadMemberAccount();await loadTeams();});
    $('#memberRequestLeader')?.addEventListener('click',async()=>{const {data:{session}}=await db.auth.getSession();const mobile=prompt('Confirm your WhatsApp/mobile number for admin verification:');if(!mobile)return;const {error}=await db.rpc('fz_member_request_leader',{p_team_id:team.id,p_mobile:mobile,p_email:session?.user?.email||''});memberMsg($('#memberProfileStatus'),error?error.message:'Captain request sent to FIELDZERO admin. A YES / NO poll will be arranged in the community WhatsApp group.','success');});
    await loadMemberSquads();
    if(team?.is_leader) await loadMemberCaptainQueue(); else $('#memberCaptainQueue').innerHTML='';
  }
  async function loadMemberSquads(){
    const host=$('#memberSquadResults');if(!host||!db)return;
    const {data,error}=await db.from('public_teams').select('id,name,member_count,points,team_rank').order('team_rank').limit(100);
    if(error){host.innerHTML='<p class="empty-state">Squads are temporarily unavailable.</p>';return;}
    memberSquads=data||[];renderMemberSquads();
  }
  function renderMemberSquads(){
    const host=$('#memberSquadResults');if(!host)return;const q=($('#memberSquadSearch')?.value||'').trim().toLowerCase();
    const rows=memberSquads.filter(t=>t.name.toLowerCase().includes(q));
    host.innerHTML=rows.length?rows.map(t=>`<article class="fz-member-squad-row"><div><b>${escapeHtml(t.name)}</b><small>${Number(t.member_count||0)}/5 members · ${Number(t.points||0)} pts</small></div><button class="button button-ghost" type="button" data-request-team="${escapeAttr(t.id)}" ${Number(t.member_count)>=5?'disabled':''}>REQUEST TO JOIN</button></article>`).join(''):'<p class="empty-state">No matching squads found.</p>';
    host.querySelectorAll('[data-request-team]').forEach(btn=>btn.addEventListener('click',async()=>{const {error}=await db.rpc('fz_member_request_team',{p_team_id:btn.dataset.requestTeam});memberMsg($('#memberProfileStatus'),error?error.message:'Request sent. The squad captain must approve it.','success');btn.disabled=true;btn.textContent='REQUEST SENT';}));
  }
  async function loadMemberCaptainQueue(){
    const host=$('#memberCaptainQueue');if(!host)return;const {data,error}=await db.rpc('fz_member_get_team_join_requests');
    if(error){host.innerHTML='';return;}const rows=Array.isArray(data)?data:[];
    host.innerHTML=rows.length?`<h5>JOIN REQUESTS</h5>`+rows.map(r=>`<article class="fz-member-join-row"><b>${escapeHtml(r.callsign)}</b><small>Wants to join ${escapeHtml(r.team_name)}</small><div><button class="button button-lime" data-join-review="approve" data-id="${r.id}">APPROVE</button><button class="button button-ghost" data-join-review="reject" data-id="${r.id}">DECLINE</button></div></article>`).join(''):'<p class="fz-muted">No pending join requests.</p>';
    host.querySelectorAll('[data-join-review]').forEach(btn=>btn.addEventListener('click',async()=>{const {error}=await db.rpc('fz_member_review_team_join',{p_request_id:btn.dataset.id,p_decision:btn.dataset.joinReview});if(error){memberMsg($('#memberProfileStatus'),error.message,'error');return;}await loadMemberCaptainQueue();await loadMemberAccount();}));
  }
  memberLoginForm?.addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(memberLoginForm),btn=$('#memberLoginButton');const username=String(fd.get('username')||'').trim().toLowerCase(),password=String(fd.get('password')||'');if(!/^[a-z0-9_-]{3,24}$/.test(username)){memberMsg($('#memberLoginStatus'),'Enter your FIELDZERO username.','error');return;}btn.disabled=true;btn.textContent='SIGNING IN…';const {data,error}=await db.functions.invoke('member-login',{body:{username,password}});btn.disabled=false;btn.textContent='SIGN IN ↗';if(error||!data?.access_token||!data?.refresh_token){memberMsg($('#memberLoginStatus'),'Sign in failed. Check your username and password, then try again.','error');return;}const {error:setError}=await db.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});if(setError){memberMsg($('#memberLoginStatus'),'Login session could not be started. Please try again.','error');return;}memberMsg($('#memberLoginStatus'),'Signed in. Loading your profile…','success');await loadMemberAccount();});
  $('#memberRefresh')?.addEventListener('click',loadMemberAccount);
  $('#memberPasswordUpdate')?.addEventListener('submit',async e=>{
    e.preventDefault();
    const form=e.currentTarget, password=$('#memberNewPassword').value;
    const confirmation=$('#memberConfirmPassword').value;
    const submit=form.querySelector('button[type="submit"]');
    if(password.length<8){memberMsg($('#memberPasswordStatus'),'Use at least 8 characters.','error');return;}
    if(password!==confirmation){memberMsg($('#memberPasswordStatus'),'Your passwords do not match. Please try again.','error');return;}
    submit.disabled=true;
    const {data:{session}}=await db.auth.getSession();
    if(!session){memberMsg($('#memberPasswordStatus'),'Your reset link has expired. Please request a new one.','error');submit.disabled=false;return;}
    const {error}=await db.auth.updateUser({password});
    submit.disabled=false;
    if(error){memberMsg($('#memberPasswordStatus'),error.message,'error');return;}
    fzPasswordRecoveryActive=false;
    form.reset();form.hidden=true;
    await db.auth.signOut();
    await loadMemberAccount();
    memberMsg($('#memberLoginStatus'),'Password updated successfully. Sign in with your username and new password.','success');
    location.hash='memberArea';
    $('#memberArea')?.scrollIntoView({behavior:'smooth',block:'start'});
  });
  $('#memberSignOut')?.addEventListener('click',async()=>{await db.auth.signOut();memberMsg($('#memberLoginStatus'),'You have signed out.','success');await loadMemberAccount();});
  $('#memberForgotPassword')?.addEventListener('click',async()=>{const email=prompt('Only older FIELDZERO accounts used email for login. Enter the original verified email to reset an older account. New callsign accounts: use WhatsApp support instead.');if(!email)return;const {error}=await db.auth.resetPasswordForEmail(email.trim(),{redirectTo:`${location.origin}${location.pathname}`});memberMsg($('#memberLoginStatus'),error?error.message:'If the address is registered, a password reset email will be sent. Check your inbox.',error?'error':'success');});
  $('#memberSquadSearch')?.addEventListener('input',renderMemberSquads);
  $('#memberProfileForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!db)return;const btn=e.currentTarget.querySelector('button[type=submit]');btn.disabled=true;let avatarUrl=memberContext?.account?.avatar_url||'';const file=$('#memberAvatarFile').files[0];if(file){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){memberMsg($('#memberProfileStatus'),'Choose a JPG, PNG or WEBP image up to 5 MB.','error');btn.disabled=false;return;}const {data:{user}}=await db.auth.getUser();const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';const path=`${user.id}/${crypto.randomUUID()}.${ext}`;const {error:uploadError}=await db.storage.from('fz-member-avatars').upload(path,file,{contentType:file.type,upsert:false});if(uploadError){memberMsg($('#memberProfileStatus'),uploadError.message,'error');btn.disabled=false;return;}avatarUrl=db.storage.from('fz-member-avatars').getPublicUrl(path).data.publicUrl;}
    const {error}=await db.rpc('fz_member_update_profile',{p_callsign:$('#memberCallsign').value.trim(),p_display_name:$('#memberDisplayName').value.trim(),p_avatar_url:avatarUrl});btn.disabled=false;if(error){memberMsg($('#memberProfileStatus'),error.message,'error');return;}memberMsg($('#memberProfileStatus'),'Profile saved.','success');await loadMemberAccount();await loadRoster();await loadTeams();});
  $('#memberDeleteProfile')?.addEventListener('click',async()=>{if(!confirm('Delete your public FIELDZERO profile and leave all squads? Historical verified match results will be retained.'))return;const {error}=await db.rpc('fz_member_delete_profile');if(error){memberMsg($('#memberProfileStatus'),error.message,'error');return;}await db.auth.signOut();memberMsg($('#memberLoginStatus'),'Your FIELDZERO profile has been deactivated. Historical results are retained.','success');await loadMemberAccount();await loadRoster();await loadTeams();});
  db?.auth.onAuthStateChange((event,session)=>{
    if(event==='PASSWORD_RECOVERY')fzPasswordRecoveryActive=true;
    if(fzPasswordRecoveryActive && session && (event==='PASSWORD_RECOVERY'||event==='SIGNED_IN'||event==='INITIAL_SESSION')){
      showMemberRecoveryForm();
    }else if(event==='SIGNED_IN' && session && location.hash.includes('memberArea')){
      memberMsg($('#memberLoginStatus'),'Email verified / session restored. Loading your operator dossier…','success');
    }
    if($('#memberDashboard'))setTimeout(()=>loadMemberAccount(),0);
  });
  // Handle recovery callbacks even if the auth event fired before this listener was set.
  if(db && (fzRecoveryFromLink || fzRecoveryLinkError)){
    db.auth.getSession().then(({data:{session},error})=>{
      if(fzRecoveryFromLink && session && !error){fzPasswordRecoveryActive=true;showMemberRecoveryForm();return;}
      fzPasswordRecoveryActive=false;
      memberMsg($('#memberLoginStatus'),'This reset link is invalid or expired. Please request a new reset email.','error');
      $('#memberArea')?.scrollIntoView({behavior:'smooth',block:'start'});
    }).catch(()=>{
      fzPasswordRecoveryActive=false;
      memberMsg($('#memberLoginStatus'),'Could not verify this reset link. Please request another one.','error');
    });
  }

  loadFieldWeather();
  window.setInterval(loadFieldWeather, 30 * 60 * 1000);
  loadSessionPrices();
  loadMembershipPlans();
  verifyMembershipLink();
  loadSiteSettings();
  loadSiteAppearance();
  loadSeasonalCampaigns();
  loadGallery();
})();
