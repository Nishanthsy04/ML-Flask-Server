"use strict";
(()=>{
  const slider=document.querySelector("#cursor"),chart=document.querySelector("#series");
  const caption=document.querySelector("#historical"), output=document.querySelector("#anomaly");
  let version=0;
  const cache=new Map();
  window.addEventListener("historyChoice",async ({detail:{region,index,label,average}})=>{
    const ticket=++version;
    chart.replaceChildren();
    slider.disabled=true;
    output.textContent="";
    caption.textContent="Loading records…";
    try{
      if(!cache.has(region)){
        const response=await fetch("/api/history?"+new URLSearchParams({region}));
        if(!response.ok) throw Error();
        cache.set(region,(await response.json()).years);
      }
      if(ticket!==version) return;
      const years=cache.get(region);
      const values=Array.from({length:115},(_,i)=>years[i+1901]?.[index]);
      const observed=values.filter(Number.isFinite);
      const high=Math.max(...observed);
      caption.textContent=label+" · "+observed.length+" readings from 1901–2015. Peak: "+high+" mm in "+(1901+values.indexOf(high))+".";
      function select(){
        const selected=Number(slider.value)-1901;
        const value=values[selected];
        chart.querySelector(".selected")?.classList.remove("selected");
        chart.children[selected].classList.add("selected");
        const delta=value-average;
        output.textContent=slider.value+" · "+(Number.isFinite(value)?value+" mm · "+(delta>0?"+":"")+delta.toFixed(1)+" mm vs the 1986–2015 average":"No reading recorded");
      }
      values.forEach((value,i)=>{
        const bar=document.createElement("i");
        bar.style.height=Number.isFinite(value)?Math.max(1,100*value/(high||1))+"%":"0";
        bar.title=(1901+i)+" · "+(value??"missing");
        bar.onclick=()=>{slider.value=1901+i;select()};
        chart.append(bar);
      });
      slider.disabled=false;
      slider.oninput=select;
      select();
    }catch{if(ticket===version) caption.textContent="History unavailable. Reselect a region to retry."}
  });
})();