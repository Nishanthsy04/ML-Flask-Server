const el = id => document.getElementById(id);
const locations = JSON.parse(el("locations").textContent);
const city = el("city"), month = el("month"), year = el("year");
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const today = new Date(new Date().toLocaleString("en-US", {timeZone:"Asia/Kolkata"}));
months.forEach((name,i) => month.add(new Option(name,i+1)));
month.value = today.getMonth()+1;
year.value = today.getFullYear();
const saved = localStorage.getItem("monsoon-city");
if (Object.hasOwn(locations,saved)) city.value = saved;

function chart(){
  const {region, averages} = locations[city.value];
  el("region").textContent = region + " · 1986–2015 monthly averages";
  el("chart").replaceChildren(...averages.map((mm,i)=>{
    const bar = document.createElement("button");
    bar.title = months[i]+" · "+mm+" mm";
    bar.setAttribute("aria-label", bar.title);
    bar.setAttribute("aria-pressed", month.value == i+1);
    bar.innerHTML = '<i style="height:'+Math.max(2,mm/Math.max(...averages)*80)+'%"></i>'+months[i];
    bar.onclick = ()=>{month.value=i+1;chart();el("chart").children[i].focus()};
    return bar;
  }));
  el("average").textContent = months[month.value-1]+" average · "+averages[month.value-1]+" mm";
  el("result").textContent = "";
}
month.onchange = chart;
year.oninput = ()=>el("result").textContent="";
function condition(code){
  if(code===0) return "Clear";
  if(code<=3) return ["","Mostly clear","Partly cloudy","Overcast"][code];
  if(code<=48) return "Fog";
  if(code<=57) return "Drizzle";
  if(code<=67) return "Rain";
  if(code<=77 || code===85 || code===86) return "Snow";
  return code>=95 ? "Thunderstorms" : "Showers";
}
async function get(url){
  const response = await fetch(url);
  if(!response.ok) throw Error(response.status);
  return response.json();
}
let sequence=0;
async function weather(){
  const ticket=++sequence;
  el("place").textContent=city.value+", India";
  el("now").textContent="Updating weather…";
  for(const id of ["metrics","summary","days"]) el(id).replaceChildren();
  try{
    const {current:c,daily:d}=await get("/api/weather/"+city.value);
    if(ticket!==sequence) return;
    const chance=d.precipitation_probability_max;
    const rows=d.time.map((date,i)=>{
      const label=i===0?"Today":new Date(date+"T12:00").toLocaleDateString("en-IN",{weekday:"short",day:"numeric"});
      const row=document.createElement("div");
      row.className="row";
      row.innerHTML="<b>"+label+"</b><span>"+(chance[i]??"–")+"%</span><span>"+(d.precipitation_sum[i]??"–")+" mm</span><span>"+d.temperature_2m_min[i].toFixed(0)+"° / "+d.temperature_2m_max[i].toFixed(0)+"°</span>";
      return row;
    });
    el("days").replaceChildren(...rows);
    el("now").innerHTML="<b>"+c.temperature_2m.toFixed(0)+"°C</b>"+condition(c.weather_code);
    el("metrics").innerHTML=[ "Feels like "+c.apparent_temperature.toFixed(0)+"°", "Humidity "+Number(c.relative_humidity_2m)+"%", "Wind "+Number(c.wind_speed_10m)+" km/h", "As of "+c.time.slice(11)+" IST"].map(v=>"<span>"+v+"</span>").join("");
    const peak=Math.max(...chance);
    el("summary").textContent=peak>0?"Highest rain chance · "+peak+"% on "+d.time[chance.indexOf(peak)]:"No positive rain probability reported";
  }catch{
    if(ticket===sequence){
      el("now").textContent="Weather unavailable";
      el("summary").textContent="Use ↻ to retry. Regional history is still available.";
    }
  }
}
el("model").onsubmit=async event=>{
  event.preventDefault();
  const key=[city.value,month.value,year.value].join("/");
  el("result").textContent="Estimating…";
  let message;
  try{
    const {mm}=await get("/api/estimate/"+key);
    const diff=mm-locations[city.value].averages[month.value-1];
    message=mm+" mm · "+(diff>0?"+":"")+diff.toFixed(1)+" mm vs average";
  }catch{message="Estimate unavailable. Check the year or retry."}
  if(key===[city.value,month.value,year.value].join("/")) el("result").textContent=message;
};
city.onchange=()=>{chart();weather();localStorage.setItem("monsoon-city",city.value)};
el("refresh").onclick=weather;
chart();
weather();
setInterval(weather,600000);
