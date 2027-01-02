"use strict";
const $ = id => document.getElementById(id);
const {cities, regions, coords, report} = JSON.parse($("data").textContent);
const names = Object.keys(regions);
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const ist = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",year:"numeric",month:"numeric"});
const [currentMonth,currentYear] = ist.format(new Date()).split("/").map(Number);
const title = s => ({"MATATHWADA":"Marathwada","RAYALSEEMA":"Rayalaseema","ORISSA":"Odisha","NAGA MANI MIZO TRIPURA":"Nagaland, Manipur, Mizoram & Tripura"}[s]||s).toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
const text = (id,s) => $(id).textContent=s;
function node(tag,value,cls=""){
  const n=document.createElement(tag);
  n.textContent=value;
  n.className=cls;
  return n;
}
function read(key){
  try{return localStorage.getItem(key)}catch{return null}
}
function save(key,value){
  try{localStorage.setItem(key,value)}catch{}
}
function picker(id, label, values, current, choose){
  $(id).onclick=()=>{
    text("prompt",label);
    const search=$("search");
    search.value="";
    search.oninput=()=>{
      const matches=values.filter(v=>(title(v)+" "+v).toLowerCase().includes(search.value.trim().toLowerCase()));
      $("options").replaceChildren(...matches.map(v=>{
        const b=node("button",title(v)+(v===current()?"  ✓":""));
        b.onclick=()=>{$("picker").close();choose(v)};
        return b;
      }));
      if(!matches.length) text("options","No matches. Try a shorter name.");
    };
    search.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();$("options").firstElementChild?.click()}};
    search.oninput();
    $("picker").showModal();
    search.focus();
  };
}
$("close").onclick=()=>$("picker").close();

function bars(id, keys, selected, choose){
  const max=Math.max(...keys.flatMap(k=>regions[k]));
  $(id).replaceChildren(...months.map((m,i)=>{
    const b=node("button","","bar");
    b.setAttribute("aria-pressed",i===selected);
    b.title=m+" · "+keys.map(k=>title(k)+" "+regions[k][i]+" mm").join(", ");
    b.setAttribute("aria-label",b.title);
    for(const k of keys){
      const bar=node("i","");
      bar.style.height=regions[k][i]/max*96+"%";
      b.append(bar);
    }
    b.append(node("span",m));
    b.onclick=()=>{choose(i);$(id).children[i].focus()};
    return b;
  }));
}

function explorer(){
  const query=new URLSearchParams(location.search);
  let region=names.includes(query.get("region"))?query.get("region"):"KERALA";
  let compare=names.includes(query.get("compare"))?query.get("compare"):"TAMIL NADU";
  if(compare===region) compare=names.find(n=>n!==region);
  let index=months.includes(query.get("month"))?months.indexOf(query.get("month")):currentMonth-1;
  months.forEach((m,i)=>$("month").add(new Option(m,i)));
  $("year").value=currentYear;
  let version=0;
  function reset(){version++;text("result","")}
  function select(v){
    if(compare===v) compare=region;
    region=v;
    render();
  }
  picker("region","Choose a region",names,()=>region,select);
  picker("compare","Compare regions",names,()=>compare,v=>{
    if(v===region) region=compare;
    compare=v;
    render();
  });
  function render(){
    reset();
    history.replaceState(null,"","/regions?"+new URLSearchParams({region,compare,month:months[index]}));
    text("region",title(region));
    text("compare",title(compare));
    $("legend").replaceChildren(...[region,compare].map(k=>node("span",title(k))));
    bars("chart",[region,compare],index,i=>{index=i;render()});
    window.dispatchEvent(new CustomEvent("historyChoice",{detail:{region,index,label:title(region)+" · "+months[index],average:regions[region][index]}}));
    const a=regions[region][index], b=regions[compare][index];
    text("insight",months[index]+" · "+title(region)+" "+a+" mm vs "+title(compare)+" "+b+" mm. Difference: "+Math.abs(a-b).toFixed(1)+" mm.");
    const peak=Math.max(...regions[region]);
    text("peak",title(region)+" typically peaks in "+months[regions[region].indexOf(peak)]+" at "+peak+" mm.");
    const scores=report[region];
    text("scores",title(region)+" · "+scores.monthly.n+" held-out months · Errors in millimetres");
    $("metricsTable").replaceChildren(...[["Method","MAE","RMSE","R²"],
      ...Object.entries(scores).map(([k,s])=>[k==="monthly"?"Monthly mean":"Forest",s.mae,s.rmse,s.r2])].map(values=>{
        const row=node("div","","row");
        row.append(...values.map(v=>node("span",v)));
        return row;
      }));
    text("target","Compare a model estimate for "+title(region)+" with its historical monthly average.");
    $("month").value=index;
    text("ranking",months[index]+" · Wettest first. Select a region to view it above.");
    $("rank").replaceChildren(...[...names].sort((a,b)=>regions[b][index]-regions[a][index]).map((k,i)=>{
      const row=node("button",(i+1)+". "+title(k)+" · "+regions[k][index]+" mm");
      row.onclick=()=>{select(k);$("region").focus()};
      return row;
    }));
  }
  $("month").onchange=()=>{index=Number($("month").value);render()};
  $("year").oninput=reset;
  $("estimate").onsubmit=async e=>{
    e.preventDefault();
    const ticket=++version;
    text("result","Estimating…");
    try{
      const response=await fetch("/regions",{method:"POST",headers:{Accept:"application/json"},
        body:new URLSearchParams({Month:index+1,Year:$("year").value,Subdivision:region})});
      const data=await response.json();
      if(ticket===version) text("result",months[index]+" "+data.year+" · "+data.mm+" mm estimated vs "+regions[region][index]+" mm typical.");
    }catch{if(ticket===version) text("result","Estimate unavailable. Please retry.")}
  };
  $("download").onclick=()=>{
    const csv=["Region,"+months.join(","),...names.map(k=>[k,...regions[k]].join(","))].join("\n");
    const link=node("a","");
    link.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
    link.download="rainatlas-1986-2015.csv";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  render();
}

function forecast(){
  const choices=Object.keys(cities).sort();
  let city=choices.includes(read("city"))?read("city"):"Kochi";
  let favorites=(read("favorites")||"").split("|").filter(k=>choices.includes(k));
  let fahrenheit=read("unit")==="F", data, sequence=0;
  const temp=v=>Number.isFinite(v)?Math.round(fahrenheit?v*1.8+32:v)+"°":"—";
  const unit=()=>fahrenheit?"F":"C";
  function pins(){
    text("save",favorites.includes(city)?"★ Saved":"☆ Save");
    $("save").setAttribute("aria-pressed",favorites.includes(city));
    $("saved").replaceChildren(...favorites.map(k=>{
      const b=node("button",k);
      b.onclick=()=>choose(k);
      return b;
    }));
  }
  $("save").onclick=()=>{
    favorites=favorites.includes(city)?favorites.filter(k=>k!==city):[...favorites,city];
    save("favorites",favorites.join("|"));
    pins();
  };
  let locationPoint;
  const search=$("world");
  let searchId=0;
  search.onsubmit=async event=>{
    event.preventDefault();
    const id=++searchId;
    text("matches","Searching…");
    try{
      const response=await fetch("/api/search?q="+encodeURIComponent(search.querySelector("input").value.trim()));
      if(!response.ok) throw Error();
      const {results}=await response.json();
      if(id!==searchId) return;
      $("matches").replaceChildren(...results.map(r=>{
        const name=[r.name,r.admin1,r.country].filter(Boolean).join(", ");
        const option=node("button",name);
        option.onclick=()=>{
          search.reset();
          choose(name,[r.latitude,r.longitude]);
        };
        return option;
      }));
      if(!results.length) text("matches","No matches. Try another spelling.");
    }catch{if(id===searchId) text("matches","Search unavailable. Try the city menu.");}
  };
  function choose(v,point){
    searchId++;
    text("matches","");
    locationPoint=point||coords[v];
    $("save").hidden=Boolean(point);
    $("history").hidden=Boolean(point);
    $("week").style.gridColumn=point?"1/-1":"";
    window.dispatchEvent(new CustomEvent("place",{detail:{name:v,point:locationPoint}}));
    city=v;
    if(!point) save("city",city);
    text("city",city);
    pins();
    const region=cities[city];
    if(!point) text("local",title(region));
    function preview(i){
      text("usual",months[i]+" typically brings "+regions[region][i]+" mm across this region (1986–2015). Select a month to explore.");
      bars("mini",[region],i,preview);
      $("explore").href="/regions?"+new URLSearchParams({region,month:months[i]});
    }
    if(!point) preview(currentMonth-1);
    data=null;
    for(const id of ["hours","days","metrics","window","temp","stamp"]) text(id,"");
    text("condition","Checking conditions…");
    update();
  }
  window.addEventListener("mapPick",({detail:[lat,lon]})=>{
    choose(lat.toFixed(2)+"°, "+lon.toFixed(2)+"°",[lat,lon]);
  });
  picker("city","Choose a city",choices,()=>city,choose);
  $("units").onclick=()=>{
    fahrenheit=!fahrenheit;
    save("unit",unit());
    text("units","°"+unit()+" ⇄");
    if(data) render();
  };
  function render(){
    const {current:c,daily:d,hourly:h}=data;
    text("temp",temp(c.temperature_2m)+unit());
    window.dispatchEvent(new CustomEvent("reading",{detail:$("temp").textContent}));
    text("stamp",c.time.replace("T"," · ")+" "+data.timezone_abbreviation);
    text("zone",data.timezone.replaceAll("_"," "));
    const code=c.weather_code;
    const scene=document.querySelector(".scene");
    scene.classList.toggle("night",c.time<d.sunrise[0] || c.time>=d.sunset[0]);
    scene.classList.toggle("clear",code===0);
    const condition=code<=3?["Clear","Mostly clear","Partly cloudy","Overcast"][code]:
      code<=48?"Fog":code<=57?"Drizzle":code<=67?"Rain":code<=77?"Snow":code<=82?"Showers":code<=86?"Snow showers":"Thunderstorms";
    text("condition",condition+" · Feels like "+temp(c.apparent_temperature));
    document.querySelector(".rain").classList.toggle("wet",code>=51);
    const metrics={"Humidity":c.relative_humidity_2m+"%","Wind":c.wind_speed_10m+" km/h",
      "Rain today":(d.precipitation_probability_max[0]??"—")+"%","Peak UV":d.uv_index_max[0]??"—",
      Sunrise:d.sunrise[0].slice(11),Sunset:d.sunset[0].slice(11)};
    $("metrics").replaceChildren(...Object.entries(metrics).map(([k,v])=>{
      const item=node("span",k);
      item.append(node("b",v));
      return item;
    }));
    const hours=h.time.map((t,i)=>({t:t.slice(11),chance:h.precipitation_probability[i],v:h.temperature_2m[i],date:t}))
      .filter(x=>x.date>c.time).slice(0,12);
    $("hours").replaceChildren(...hours.map(x=>{
      const item=node("div",x.t,"hour");
      item.append(node("b",temp(x.v)),node("span",(x.chance??"—")+"%"));
      return item;
    }));
    const pairs=hours.slice(0,-1).map((x,i)=>[x,hours[i+1]]).filter(p=>p.every(x=>Number.isFinite(x.chance)));
    const risk=p=>Math.max(...p.map(x=>x.chance));
    pairs.sort((a,b)=>risk(a)-risk(b));
    const best=pairs[0];
    text("window",best?"Lowest rain chances at "+best[0].t+" and "+best[1].t+" · "+risk(best)+"% or less each hour.":"Hourly rain probabilities unavailable.");
    $("days").replaceChildren(...d.time.map((date,i)=>{
      const label=i?new Date(date+"T12:00").toLocaleDateString("en-IN",{weekday:"short",day:"numeric"}):"Today";
      const row=node("div","","row");
      row.append(node("b",label),node("strong",(d.precipitation_probability_max[i]??"—")+"%"),
        node("span",(d.precipitation_sum[i]??"—")+" mm"),node("span",temp(d.temperature_2m_min[i])+" / "+temp(d.temperature_2m_max[i])));
      return row;
    }));
  }
  async function update(){
    const ticket=++sequence;
    text("refresh","…");
    try{
      const response=await fetch(choices.includes(city)?"/api/weather/"+city:"/api/point?"+new URLSearchParams({lat:locationPoint[0],lon:locationPoint[1]}));
      if(!response.ok) throw Error();
      const next=await response.json();
      if(ticket!==sequence) return;
      data=next;
      render();
    }catch{
      if(ticket===sequence) text("condition",data?"Refresh failed · showing last update":"Weather unavailable · tap ↻ to retry");
    }finally{if(ticket===sequence) text("refresh","↻")}
  }
  $("refresh").onclick=update;
  text("units","°"+unit()+" ⇄");
  choose(city);
  setInterval(update,600000);
}
if($("region")) explorer(); else forecast();
