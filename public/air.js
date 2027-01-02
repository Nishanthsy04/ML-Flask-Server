"use strict";
(()=>{
  const output=document.getElementById("air");
  let point,version=0;
  async function update(){
    const id=++version;
    const [lat,lon]=point;
    output.textContent="Loading air quality…";
    try{
      const response=await fetch("/api/air?"+new URLSearchParams({lat,lon}));
      const {current:c,timezone_abbreviation:zone}=await response.json();
      if(!Number.isFinite(c?.us_aqi)) throw Error();
      if(id!==version) return;
      output.textContent="AQI "+c.us_aqi+" · PM2.5 "+(c.pm2_5??"—")+" µg/m³ · PM10 "+(c.pm10??"—")+" µg/m³ · "+c.time.replace("T"," ")+" "+zone;
    }catch{
      if(id===version) output.textContent="Air quality unavailable for this location. We’ll retry in 10 minutes.";
    }
  }
  window.addEventListener("place",e=>{point=e.detail.point;update()});
  document.querySelector("#refresh").addEventListener("click",update);
  setInterval(update,600000);
})();