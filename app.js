(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const el = (tag, name, text) => {
    const node = document.createElement(tag);
    if (name) node.className = name;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const storeKey = "hakuba-groceries-1";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(storeKey)) || {}; } catch {}
  if (typeof saved !== "object" || Array.isArray(saved)) saved = {};
  const portions = saved.portions && typeof saved.portions === "object" ? saved.portions : {};
  const done = saved.done && typeof saved.done === "object" ? saved.done : {};
  const meals = window.MEALS, ingredients = window.ING;
  const groups = {Breakfast:"Breakfast",Curry:"Curries",Rice:"Rice bowls",Noodles:"Noodles",Pasta:"Pasta",Wraps:"Wraps & tacos",Other:"Skillets & hot pots"};
  const firstPicks = [10,17,19,25,39,1,3];
  const sorted = [...firstPicks.map(id => meals.find(m => m.id === id)), ...meals.filter(m=>!firstPicks.includes(m.id))];
  const queryMeal = Number(new URLSearchParams(location.search).get("meal"));
  let meal = meals.find(m=>m.id===queryMeal) || meals.find(m=>m.id===saved.meal) || meals.find(m=>m.id===10);
  let servingCount;
  const save = () => { try { localStorage.setItem(storeKey,JSON.stringify({meal:meal.id,portions,done})); } catch {} };
  const chooseServings = () => {
    const n = portions[meal.id];
    return Number.isInteger(n) && n>=1 && n<=8 ? n : meal.group==="Breakfast" ? 1 : 2;
  };
  const listKey = () => meal.id+"/"+servingCount;
  const checked = () => new Set(Array.isArray(done[listKey()]) ? done[listKey()] : []);
  const media = matchMedia("(max-width:720px)");
  const icons = {chickenBreast:"🍗",chickenThigh:"🍗",chickenMince:"🍗",beefSlices:"🥩",beefMince:"🥩",porkLoin:"🥩",egg:"🥚",rice:"🍚",banana:"🍌",apple:"🍎",mandarin:"🍊",lemon:"🍋",tomato:"🍅",cucumber:"🥒",pepper:"🫑",potato:"🥔",sweetPotato:"🍠",carrot:"🥕",onion:"🧅",ginger:"🫚",cabbage:"🥬",spinach:"🥬",mushroom:"🍄",corn:"🌽",milk:"🥛",cheese:"🧀",butter:"🧈",honey:"🍯"};
  const aisleOrder = group => {
    const s=group.toLowerCase();
    const checks=[/produce|vegetable|fruit/,/meat|poultry/,/chill|dairy|egg|refrigerat/,/frozen/,/noodle|rice|grain|bakery|dry goods/,/pantry|spice|season|condiment/];
    const i=checks.findIndex(rule=>rule.test(s));return i===-1?checks.length:i;
  };
  const numberText = n => {
    const whole=Math.floor(n), part=Math.round((n-whole)*1000)/1000;
    const frac={0.125:"⅛",0.25:"¼",0.375:"⅜",0.5:"½",0.625:"⅝",0.75:"¾",0.875:"⅞"};
    return part && frac[part] ? (whole||"")+frac[part] : String(+n.toFixed(2));
  };
  const qty = (n,u) => {
    if (u==="pc") return numberText(n);
    if (u==="tsp" && n===0.0625) return "1 pinch";
    if (u==="g" && n>=1000) return +(n/1000).toFixed(2)+" kg";
    if (u==="ml" && n>=1000) return +(n/1000).toFixed(2)+" L";
    const countable=["pack","carton","bar","pot","sheet"].includes(u);
    return numberText(n)+" "+u+(countable && n>1?"s":"");
  };
  function shelfAmount(id,n,u){
    if(u==="pc"&&!Number.isInteger(n))return Math.ceil(n)+" whole";
    if(u==="g"){
      const whole={onion:[180,"onion","onions"],carrot:[150,"carrot","carrots"],pepper:[35,"pepper","peppers"],potato:[150,"potato","potatoes"],sweetPotato:[200,"sweet potato","sweet potatoes"],ginger:[35,"small knob","small knobs"],mushroom:[100,"pack","packs"],spinach:[200,"bunch","bunches"],springOnion:[100,"bunch","bunches"]}[id];
      if(whole){const count=Math.max(1,Math.ceil(n/whole[0]));return "≈ "+count+" "+whole[count===1?1:2];}
      if(id==="cabbage") {const q=Math.ceil(n/250)/4;return "≈ "+numberText(q)+" "+(q>1?"heads":"head");}
      if(id==="kabocha"){const count=Math.ceil(n/350);return "≈ "+count+" "+(count===1?"wedge":"wedges");}
    }
    if((id==="coconutMilk"&&u==="ml")||(id==="cannedTomato"&&u==="g")){
      const count=Math.ceil(n/400);return count+" × 400 "+u+" can"+(count>1?"s":"");
    }
    return "";
  }
  const buyHint = (id,n,u) => {
    if (u==="pc" && !Number.isInteger(n)) return "Pick up "+Math.ceil(n)+" whole. The meal uses "+numberText(n)+".";
    if (id==="rice" || id==="pasta" || id==="macaroni" || id==="soba") return "You need "+qty(n,u)+" dry. Check your cupboard before buying a pack.";
    const purchase=shelfAmount(id,n,u);
    if(purchase)return "Pick up "+purchase+". The recipe uses "+qty(n,u)+". Pack and produce sizes vary.";
    const packs={coconutMilk:400,cannedTomato:400};
    if (packs[id]) { const noun=id==="coconutMilk"?"400 ml":"400 g"; const count=Math.ceil(n/packs[id]); return "Use "+qty(n,u)+". If buying "+noun+" cans, pick up "+count+"."; }
    if (id==="tortilla") return "You need "+qty(n,u)+". In an 8-piece pack, buy "+Math.ceil(n/8)+" pack"+(n>8?"s":"")+".";
    if (u==="tsp") return "You need "+qty(n,u)+". A small pack or bottle is enough if you have none at home.";
    return "For "+servingCount+" serving"+(servingCount===1?"":"s")+" · "+qty(n,u)+(u==="pc"?" whole":"");
  };
  const info = id => {
    const item=ingredients[id];
    const source=window.MEAT?.[id] || window.PRODUCE?.[id];
    return {...item,photo:source?.photo||item.photo,url:item.url,sourceUrl:source?.url,credit:source?.credit||"",license:source?.license||"",licenseUrl:source?.licenseUrl||"",section:item.section||"Pantry"};
  };
  function visual(id, item, large=false) {
    const wrap=el("span",large?"largePic":"tile");
    const fallback=el("span",icons[id]?"pict":"tagWord",icons[id]||item.jp.split(/[（(・、/]/)[0].slice(0,large?15:6));
    wrap.append(fallback);wrap.setAttribute("aria-hidden","true");
    if (item.photo) {
      const img=el("img");img.alt="";img.loading=large?"eager":"lazy";img.decoding="async";img.referrerPolicy="no-referrer";
      img.addEventListener("error",()=>img.remove(),{once:true});img.src=item.photo;wrap.append(img);
    }
    return wrap;
  }
  function showIngredient(id,n,u) {
    const item=info(id), body=$("detailBody");
    const name=el("h2","",item.name);name.id="detailName";
    const jp=el("p","largeJp",item.jp);jp.lang="ja";
    body.replaceChildren(visual(id,item,true),name,jp,el("p","clue",item.clue),el("p","buyNote",buyHint(id,n,u)));
    const links=el("div","photos");
    for (const [label,url] of [["View Japanese product",item.url],["More photos",item.search]]) {
      if(!url || !/^https:\/\//.test(url))continue;
      const a=el("a","",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";links.append(a);
    }
    body.append(links);
    if(item.credit){
      const note=el("p","credit");
      const creditLink=el("a","",item.credit);creditLink.href=item.sourceUrl;creditLink.target="_blank";creditLink.rel="noopener noreferrer";note.append(creditLink," · ");
      if(item.license && item.licenseUrl){const a=el("a","",item.license);a.href=item.licenseUrl;a.target="_blank";a.rel="noopener noreferrer";note.append(a);}
      body.append(note);
    }
    $("detail").showModal();
  }
  function renderStatus(){
    const n=checked().size,total=meal.items.length;
    $("progress").textContent=n===total?"All "+total+" items checked":(total-n)+" of "+total+" to get";
    $("reset").hidden=n===0;
  }
  function renderShopping(){
    servingCount=chooseServings();$("portions").value=servingCount;
    $("minus").disabled=servingCount===1;$("plus").disabled=servingCount===8;
    $("mealName").textContent=meal.name;$("mealGroup").textContent=groups[meal.group] || meal.group;
    $("recipeSteps").replaceChildren(...window.RECIPES[meal.id].map(step => el("li", "", step)));
    const time=meal.minutes+" min"+(["Rice","Curry"].includes(meal.group)?" with cooked rice":"");
    const fmt=new Intl.NumberFormat("en-US");
    $("mealMeta").replaceChildren(...[time,meal.protein+" g protein","¥"+fmt.format(meal.price[0])+"–"+fmt.format(meal.price[1])+" / serving"].map(t=>el("span","",t)));
    const byAisle=new Map();
    for (const [id,amount,unit] of meal.items){
      const item=info(id);if(!byAisle.has(item.section))byAisle.set(item.section,[]);
      byAisle.get(item.section).push([id,amount*servingCount,unit,item]);
    }
    const list=$("aisles");list.replaceChildren();const collected=checked();
    for (const [label,rows] of [...byAisle].sort((a,b)=>aisleOrder(a[0])-aisleOrder(b[0]))) {
      const section=el("section","aisle");section.append(el("h3","",label));
      for (const [id,n,u,item] of rows){
        const row=el("div","item"+(collected.has(id)?" collected":""));
        const tick=el("label","tickWrap"),box=el("input");box.type="checkbox";box.checked=collected.has(id);box.setAttribute("aria-label","Collected "+item.name);
        box.addEventListener("change",()=>{const current=checked();box.checked?current.add(id):current.delete(id);done[listKey()]=[...current];save();row.classList.toggle("collected",box.checked);renderStatus()});tick.append(box);
        const button=el("button","lookup");button.type="button";button.setAttribute("aria-label","Shelf guide for "+item.name+", "+qty(n,u));
        const words=el("span","words"),jp=el("span","jp",item.jp);jp.lang="ja";words.append(el("span","en",item.name),jp);
        const arrow=el("span","arr");arrow.setAttribute("aria-hidden","true");
        const amount=el("span","amount"),purchase=shelfAmount(id,n,u);
        if(purchase){amount.append(el("span","buySize",purchase),el("span","useSize",qty(n,u)));}else{amount.textContent=qty(n,u);}
        button.append(visual(id,item),words,amount,arrow);button.addEventListener("click",()=>showIngredient(id,n,u));
        row.append(tick,button);section.append(row);
      }list.append(section);
    }
    renderStatus();
  }
  const norm = text => String(text).toLowerCase().normalize("NFKC");
  let expandedGroup = media.matches ? null : meal.group;

  function mealOption(item) {
    const button = el("button", "mealOption");
    button.type = "button";
    button.dataset.meal = item.id;
    if (item.id === meal.id) button.setAttribute("aria-current", "true");
    button.append(el("span", "", item.name), el("span", "time", item.minutes + " min"));
    button.addEventListener("click", () => {
      meal = item;
      save();
      const url = new URL(location.href);
      url.hash = "";
      url.searchParams.set("meal", item.id);
      try { history.replaceState(null, "", url); } catch {}
      renderShopping();
      $("mealList").querySelector("[aria-current]")?.removeAttribute("aria-current");
      button.setAttribute("aria-current", "true");
      if ($("picker").open) $("picker").close();
      window.scrollTo(0, 0);
    });
    return button;
  }

  function renderMenu() {
    const term = norm($("search").value.trim());
    const matches = sorted.filter(m => !term || norm([m.id, m.name, groups[m.group],
      ...m.items.flatMap(([id]) => [ingredients[id].name, ingredients[id].jp])
    ].join(" ")).includes(term));
    const list = $("mealList");
    list.replaceChildren();
    $("numMeals").textContent = matches.length;
    if (!matches.length) {
      list.append(el("p", "empty", "No matching meals. Try another ingredient."));
      return;
    }
    for (const [group, label] of Object.entries(groups)) {
      const options = matches.filter(m => m.group === group);
      if (!options.length) continue;
      const section = el("details", "mealCategory");
      section.open = Boolean(term) || group === expandedGroup;
      if (!term) {
        section.name = "meal-category";
        section.addEventListener("toggle", () => {
          if (!section.isConnected) return;
          if (section.open) expandedGroup = group;
          else if (expandedGroup === group) expandedGroup = null;
        });
      }
      const summary = el("summary");
      const count = el("span", "categoryCount", options.length);
      count.setAttribute("aria-hidden", "true");
      summary.append(el("span", "", label), count);
      section.append(summary, ...options.map(mealOption));
      list.append(section);
    }
  }
  function locateMenu(){if(!media.matches && $("picker").open)$("picker").close();(media.matches?$("picker"):$("desktopMenu")).append($("catalogue"));}
  $("recipeToggle").addEventListener("click", () => {
    const list = $("recipeSteps");
    list.hidden = !list.hidden;
    $("recipeToggle").setAttribute("aria-expanded", String(!list.hidden));
  });
  for (const box of $("reminders").querySelectorAll("input")) {
    const key = "hakuba-reminder-" + box.value;
    try { box.checked = localStorage.getItem(key) === "1"; } catch {}
    box.addEventListener("change", () => {
      try {
        if (box.checked) localStorage.setItem(key, "1");
        else localStorage.removeItem(key);
      } catch {}
    });
  }
  $("pick").addEventListener("click", () => {
    $("search").value = "";
    expandedGroup = null;
    renderMenu();
    $("picker").showModal();
    $("mealList").scrollTop = 0;
    $("closePicker").focus({preventScroll:true});
  });
  $("closePicker").addEventListener("click",()=>$("picker").close());$("closeDetail").addEventListener("click",()=>$("detail").close());
  for(const id of ["detail","picker"])$(id).addEventListener("click",e=>{if(e.target!==$(id))return;const b=$(id).getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$(id).close();});
  $("search").addEventListener("input",()=>{renderMenu();$("mealList").scrollTop=0;});
  for (const [id,delta] of [["minus",-1],["plus",1]]) $(id).addEventListener("click",()=>{portions[meal.id]=Math.max(1,Math.min(8,servingCount+delta));save();renderShopping();});
  $("reset").addEventListener("click",()=>{done[listKey()]=[];save();renderShopping();});
  if(media.addEventListener) media.addEventListener("change",locateMenu);else media.addListener(locateMenu);
  locateMenu();renderMenu();renderShopping();save();
  if("serviceWorker" in navigator && location.protocol==="https:" && !window.PORTABLE) navigator.serviceWorker.register("./sw.js").catch(()=>{});
})();
