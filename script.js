
const awgOhmsPer1000ft = {
  18: 6.385, 16: 4.016, 14: 2.525, 12: 1.588, 10: 0.999,
  8: 0.6282, 6: 0.3951, 4: 0.2485, 2: 0.1563, 1: 0.1239
};

function fmt(n, d=2){
  return Number(n).toLocaleString(undefined,{minimumFractionDigits:0, maximumFractionDigits:d});
}
function aspectDims(diagonal, ratio){
  const [w,h] = ratio.split(':').map(Number);
  const k = diagonal / Math.sqrt(w*w+h*h);
  return {width:w*k, height:h*k};
}
function resetResult(id){
  const el = document.getElementById(id);
  if(el) el.innerHTML = '<div class="muted">Cleared.</div>';
}
function toggleTheme(){
  document.body.classList.toggle('light');
}

function calcSpeakerCoverage(){
  const d = parseFloat(document.getElementById('sp_distance').value);
  const units = document.getElementById('sp_units').value;
  const ah = parseFloat(document.getElementById('sp_angle_h').value);
  const av = parseFloat(document.getElementById('sp_angle_v').value);
  if(!(d > 0 && ah > 0 && av > 0)) return;
  const width = 2 * d * Math.tan((ah/2)*Math.PI/180);
  const height = 2 * d * Math.tan((av/2)*Math.PI/180);
  const area = width * height;
  document.getElementById('speaker_result').innerHTML = `
    <strong>Estimated coverage footprint</strong>
    <div class="result-grid">
      <div class="stat"><div class="label">Coverage width</div><div class="value">${fmt(width)} ${units}</div></div>
      <div class="stat"><div class="label">Coverage height</div><div class="value">${fmt(height)} ${units}</div></div>
      <div class="stat"><div class="label">Approx. area</div><div class="value">${fmt(area)} ${units}²</div></div>
      <div class="stat"><div class="label">Formula</div><div class="value">2 × d × tan(θ/2)</div></div>
    </div>`;
}

function calcSPL(){
  const spl1 = parseFloat(document.getElementById('spl_ref').value);
  const d1 = parseFloat(document.getElementById('spl_ref_dist').value);
  const d2 = parseFloat(document.getElementById('spl_target_dist').value);
  const units = document.getElementById('spl_units').value;
  if(!(d1 > 0 && d2 > 0)) return;
  const spl2 = spl1 - 20 * Math.log10(d2/d1);
  const delta = spl2 - spl1;
  document.getElementById('spl_result').innerHTML = `
    <strong>Estimated free-field SPL</strong>
    <div class="result-grid">
      <div class="stat"><div class="label">Target SPL</div><div class="value">${fmt(spl2,1)} dB</div></div>
      <div class="stat"><div class="label">Level change</div><div class="value">${fmt(delta,1)} dB</div></div>
      <div class="stat"><div class="label">Target distance</div><div class="value">${fmt(d2)} ${units}</div></div>
      <div class="stat"><div class="label">Reference</div><div class="value">${fmt(spl1,1)} dB @ ${fmt(d1)} ${units}</div></div>
    </div>`;
}

function calcRackPower(){
  const watts = parseFloat(document.getElementById('rack_total_watts').value);
  const volts = parseFloat(document.getElementById('rack_voltage').value);
  const circuit = parseFloat(document.getElementById('rack_circuit').value);
  const pf = parseFloat(document.getElementById('rack_pf').value);
  if(!(volts > 0 && circuit > 0 && pf > 0)) return;
  const amps = watts / (volts * pf);
  const target = circuit * 0.8;
  const rec = Math.max(1, Math.ceil(amps / target));
  document.getElementById('rack_result').innerHTML = `
    <strong>Rack power estimate</strong>
    <div class="result-grid">
      <div class="stat"><div class="label">Current draw</div><div class="value">${fmt(amps,2)} A</div></div>
      <div class="stat"><div class="label">80% target</div><div class="value">${fmt(target,2)} A</div></div>
      <div class="stat"><div class="label">Recommended circuits</div><div class="value">${rec}</div></div>
      <div class="stat"><div class="label">Load per circuit</div><div class="value">${fmt(amps/rec,2)} A</div></div>
    </div>`;
}

function calcAmp(){
  const rms = parseFloat(document.getElementById('amp_speaker_rms').value);
  const channels = parseInt(document.getElementById('amp_channels').value,10);
  const factor = parseFloat(document.getElementById('amp_headroom').value);
  const load = parseFloat(document.getElementById('amp_load').value);
  if(!(rms > 0 && channels > 0 && factor > 0)) return;
  const perCh = rms * factor;
  const total = perCh * channels;
  document.getElementById('amp_result').innerHTML = `
    <strong>Amplifier sizing estimate</strong>
    <div class="result-grid">
      <div class="stat"><div class="label">Per channel @ ${load} Ω</div><div class="value">${fmt(perCh)} W</div></div>
      <div class="stat"><div class="label">Total across channels</div><div class="value">${fmt(total)} W</div></div>
      <div class="stat"><div class="label">Headroom factor</div><div class="value">${factor}×</div></div>
      <div class="stat"><div class="label">Rule of thumb</div><div class="value">~1.25×–2× RMS</div></div>
    </div>`;
}

function calcVoltageDrop(){
  const voltage = parseFloat(document.getElementById('vd_voltage').value);
  const current = parseFloat(document.getElementById('vd_current').value);
  const length = parseFloat(document.getElementById('vd_length').value);
  const awg = document.getElementById('vd_awg').value;
  const r = awgOhmsPer1000ft[awg];
  if(!(voltage > 0 && current >= 0 && length >= 0 && r)) return;
  const resistance = r * ((length * 2) / 1000);
  const dropV = current * resistance;
  const pct = (dropV / voltage) * 100;
  document.getElementById('vd_result').innerHTML = `
    <strong>Voltage drop estimate</strong>
    <div class="result-grid">
      <div class="stat"><div class="label">Voltage drop</div><div class="value">${fmt(dropV,2)} V</div></div>
      <div class="stat"><div class="label">Drop percentage</div><div class="value">${fmt(pct,2)}%</div></div>
      <div class="stat"><div class="label">Load voltage</div><div class="value">${fmt(voltage - dropV,2)} V</div></div>
      <div class="stat"><div class="label">Conductor</div><div class="value">AWG ${awg}</div></div>
    </div>`;
}

function calcCableGauge(){
  const voltage = parseFloat(document.getElementById('cg_voltage').value);
  const current = parseFloat(document.getElementById('cg_current').value);
  const length = parseFloat(document.getElementById('cg_length').value);
  const maxDropPct = parseFloat(document.getElementById('cg_drop').value);
  if(!(voltage > 0 && current >= 0 && length >= 0 && maxDropPct > 0)) return;
  const allowed = voltage * (maxDropPct/100);
  const sizes = Object.keys(awgOhmsPer1000ft).map(Number).sort((a,b)=>a-b);
  let chosen = null, chosenDrop = null;
  for(let i=sizes.length-1;i>=0;i--){
    const g = sizes[i];
    const resistance = awgOhmsPer1000ft[g] * ((length * 2) / 1000);
    const dropV = current * resistance;
    if(dropV <= allowed){ chosen = g; chosenDrop = dropV; }
  }
  if(chosen === null){
    document.getElementById('cg_result').innerHTML = '<strong>No listed size met the target</strong><div class="muted" style="margin-top:8px">Try a larger conductor or shorter run.</div>';
    return;
  }
  document.getElementById('cg_result').innerHTML = `
    <strong>Recommended minimum conductor</strong>
    <div class="result-grid">
      <div class="stat"><div class="label">Suggested size</div><div class="value">AWG ${chosen}</div></div>
      <div class="stat"><div class="label">Estimated drop</div><div class="value">${fmt(chosenDrop,2)} V</div></div>
      <div class="stat"><div class="label">Drop percentage</div><div class="value">${fmt((chosenDrop/voltage)*100,2)}%</div></div>
      <div class="stat"><div class="label">Target max</div><div class="value">${fmt(maxDropPct,2)}%</div></div>
    </div>`;
}

function calcProjector(){
  const lumens = parseFloat(document.getElementById('pj_lumens').value);
  const diag = parseFloat(document.getElementById('pj_diag').value);
  const ratio = document.getElementById('pj_ratio').value;
  const gain = parseFloat(document.getElementById('pj_gain').value);
  if(!(lumens >= 0 && diag > 0 && gain > 0)) return;
  const dims = aspectDims(diag, ratio);
  const areaFt2 = (dims.width/12) * (dims.height/12);
  const ftL = (lumens * gain) / areaFt2;
  const nits = ftL * 3.426;
  document.getElementById('pj_result').innerHTML = `
    <strong>Projected image brightness</strong>
    <div class="result-grid">
      <div class="stat"><div class="label">Screen size</div><div class="value">${fmt(dims.width,1)}" × ${fmt(dims.height,1)}"</div></div>
      <div class="stat"><div class="label">Screen area</div><div class="value">${fmt(areaFt2,2)} ft²</div></div>
      <div class="stat"><div class="label">Brightness</div><div class="value">${fmt(ftL,1)} ft-L</div></div>
      <div class="stat"><div class="label">Brightness</div><div class="value">${fmt(nits,1)} nits</div></div>
    </div>`;
}

function calcScreenView(){
  const diag = parseFloat(document.getElementById('sv_diag').value);
  const ratio = document.getElementById('sv_ratio').value;
  const nearM = parseFloat(document.getElementById('sv_near').value);
  const farM = parseFloat(document.getElementById('sv_far').value);
  if(!(diag > 0 && nearM > 0 && farM > 0)) return;
  const dims = aspectDims(diag, ratio);
  const nearFt = (dims.height * nearM) / 12;
  const farFt = (dims.height * farM) / 12;
  document.getElementById('sv_result').innerHTML = `
    <strong>Screen layout estimate</strong>
    <div class="result-grid">
      <div class="stat"><div class="label">Width</div><div class="value">${fmt(dims.width,1)}"</div></div>
      <div class="stat"><div class="label">Height</div><div class="value">${fmt(dims.height,1)}"</div></div>
      <div class="stat"><div class="label">Near viewing distance</div><div class="value">${fmt(nearFt,1)} ft</div></div>
      <div class="stat"><div class="label">Far viewing distance</div><div class="value">${fmt(farFt,1)} ft</div></div>
    </div>`;
}
