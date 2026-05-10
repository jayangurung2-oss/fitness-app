const checkboxes = document.querySelectorAll(".check");

let chart;

/* WEEK RESET */
function weekKey() {
  let d = new Date();
  let sunday = new Date(d);
  sunday.setDate(d.getDate() - d.getDay());
  return sunday.toDateString();
}

/* SAVE */
function save() {
  let data = JSON.parse(localStorage.getItem("fit")) || {};
  data[weekKey()] = Array.from(checkboxes).map(c => c.checked);
  localStorage.setItem("fit", JSON.stringify(data));
}

/* LOAD */
function load() {
  let data = JSON.parse(localStorage.getItem("fit")) || {};
  let w = weekKey();

  if (data[w]) {
    checkboxes.forEach((c,i)=>{
      c.checked = data[w][i];
      if (c.checked) c.disabled = true;
    });
  }
}

/* CHART */
function initChart() {
  chart = new Chart(document.getElementById("chart"), {
    type: "doughnut",
    data: {
      labels: ["Done","Left"],
      datasets: [{
        data: [0,0],
        backgroundColor: ["#d4af37","#222"]
      }]
    }
  });
}

/* UPDATE */
function update() {
  let done = 0;
  checkboxes.forEach(c => {
    if (c.checked) done++;
  });

  chart.data.datasets[0].data = [done, checkboxes.length - done];
  chart.update();
  save();
}

/* GLOW */
checkboxes.forEach(cb => {
  cb.addEventListener("change", () => {
    cb.style.transform = "scale(1.4)";
    setTimeout(()=>cb.style.transform="scale(1.2)",150);
    update();
  });
});

/* RUN TRACKER */
let map, marker, polyline, watchId;
let last = null;
let distance = 0;

/* TIMER */
let startTime = 0;
let elapsedBeforeStop = 0;
let running = false;
let timer;

/* FORMAT TIME */
function formatTime(sec){
  let h = Math.floor(sec/3600);
  let m = Math.floor((sec%3600)/60);
  let s = sec%60;
  return `${h}h ${m}m ${s}s`;
}

/* MAP */
function initMap(){
  map = L.map("map").setView([28.2096,83.9856],16);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(map);

  polyline = L.polyline([], {color:"#d4af37"}).addTo(map);
}

/* DIST */
function dist(a,b){
  const R=6371e3;
  const toRad=x=>x*Math.PI/180;

  let dLat=toRad(b.lat-a.lat);
  let dLon=toRad(b.lng-a.lng);

  let h=Math.sin(dLat/2)**2+
        Math.cos(toRad(a.lat))*Math.cos(toRad(b.lat))*
        Math.sin(dLon/2)**2;

  return R*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
}

/* TIMER */
function startTimer(){
  if(running) return;
  startTime = Date.now();
  running = true;
  timer = setInterval(updateRunUI,500);
}

function stopTimer(){
  if(!running) return;
  elapsedBeforeStop += Date.now()-startTime;
  running = false;
  clearInterval(timer);
}

/* START */
function startRun(){
  last=null;
  distance=0;
  polyline.setLatLngs([]);
  startTimer();

  watchId = navigator.geolocation.watchPosition(pos=>{
    let lat=pos.coords.latitude;
    let lng=pos.coords.longitude;

    if(!marker){
      marker = L.marker([lat,lng]).addTo(map);
      map.setView([lat,lng],16);
    } else {
      marker.setLatLng([lat,lng]);
      map.panTo([lat,lng]);
    }

    polyline.addLatLng([lat,lng]);

    if(last){
      distance += dist(last,{lat,lng});
    }

    last={lat,lng};
  });
}

/* STOP */
function stopRun(){
  navigator.geolocation.clearWatch(watchId);
  stopTimer();
  updateRunUI(true);
}

/* RESET */
function resetRun(){
  navigator.geolocation.clearWatch(watchId);
  stopTimer();

  distance=0;
  last=null;
  elapsedBeforeStop=0;
  startTime=0;
  running=false;

  polyline.setLatLngs([]);

  if(marker){
    map.removeLayer(marker);
    marker=null;
  }

  document.getElementById("runInfo").innerHTML="Ready";
}

/* UI */
function updateRunUI(finished=false){

  let sec=Math.floor(
    (elapsedBeforeStop + (running?Date.now()-startTime:0))/1000
  );

  let km=distance/1000;
  let pace=km>0.05?(sec/60)/km:0;

  document.getElementById("runInfo").innerHTML=
    finished
    ? `FINISHED<br>${distance.toFixed(0)} m (${km.toFixed(2)} km)<br>${formatTime(sec)}<br>${pace.toFixed(2)} min/km`
    : `RUNNING<br>${distance.toFixed(0)} m (${km.toFixed(2)} km)<br>${formatTime(sec)}<br>${pace.toFixed(2)} min/km`;
}

/* INIT */
window.onload=function(){
  load();
  initChart();
  initMap();
  update();
};
