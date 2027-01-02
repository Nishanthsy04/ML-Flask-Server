"use strict";
(()=>{
  const panel=document.querySelector("#geography");
  const status=document.querySelector("#mapStatus");
  let map,marker,location,reading="…";
  function draw(){
    if(!map || !location) return;
    if(!marker) marker=L.marker(location.point).addTo(map);
    const label=document.createElement("b");
    label.textContent=reading;
    marker.setLatLng(location.point).unbindTooltip().bindTooltip(label,{permanent:true});
    status.textContent=location.name+" · "+reading;
  }
  window.addEventListener("place",event=>{
    location=event.detail;
    reading="…";
    if(map) map.panTo(location.point);
    draw();
  });
  window.addEventListener("reading",event=>{reading=event.detail;draw()});
  panel.ontoggle=()=>{
    if(!panel.open) return;
    if(map){map.invalidateSize();return}
    map=L.map("map",{scrollWheelZoom:false}).setView(location.point,7);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{
      maxZoom:19, attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).on("tileerror",()=>{status.textContent="Map tiles unavailable. Use location search above."}).addTo(map);
    map.on("click",e=>{
      const {lat,lng}=e.latlng.wrap();
      window.dispatchEvent(new CustomEvent("mapPick",{detail:[lat,lng]}));
    });
    draw();
  };
})();