// Local-only reference probes. These collect source observations; they never
// write character, quest, input, camera or save state inside the preserved game.
export async function mountSourceDiagnostics() {
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) throw new Error('Source diagnostics require a local origin.');
  const response = await fetch('/__source_diagnostics/manifest.json');
  if (!response.ok) throw new Error('Start the local server with a verified diagnostic output directory before enabling sourceTrace.');
  const manifest = await response.json();
  if (manifest.schema !== 'classic-source-diagnostics/v1' || manifest.diagnosticOnly !== true) throw new Error('Invalid source diagnostic manifest.');
  const panel = document.createElement('section');
  panel.setAttribute('aria-label', 'Source movement diagnostics');
  panel.style.cssText = 'position:fixed;z-index:9999;bottom:10px;left:10px;width:min(430px,calc(100vw - 20px));box-sizing:border-box;padding:10px;border:2px solid #ffdc69;border-radius:6px;background:#112c44;color:white;font:13px/1.4 Arial,sans-serif';
  const details = document.createElement('details');
  details.innerHTML = '<summary style="cursor:pointer;font-weight:bold">Diagnostic reference · derived AS2 build</summary><p>Read-only source probes; Ruffle timing is the observed reference. Recording never changes movement or quest state.</p><button type="button">Record source</button> <button type="button">Stop source recording</button> <button type="button">View source trace</button><textarea readonly hidden aria-label="Source movement trace JSON" spellcheck="false" style="box-sizing:border-box;width:100%;height:220px;margin-top:10px;background:#071c2d;color:white;font:12px/1.4 monospace"></textarea>';
  const status = document.createElement('output');
  status.style.cssText = 'display:block;white-space:pre-wrap;margin-top:7px';
  status.setAttribute('aria-label', 'Source movement status');
  status.textContent = 'Waiting for source tick probes…';
  panel.append(details,status);document.body.append(panel);
  const buttons = details.querySelectorAll('button'), field = details.querySelector('textarea');
  let recording = false, samples = [], latest;
  // The preserved framework does not forward arbitrary FlashVars to gameplay.
  // Derived probes use this explicit local, read-only opt-in handshake instead.
  window.ClassicSourceDiagnosticsEnabledV1 = () => true;
  window.ClassicSourceSampleV1 = sample => {
    if (sample?.schema !== 'classic-source-tick/v1') return;
    latest = sample;
    if (recording) {
      if (samples.length >= 30000) recording = false;
      else samples.push(JSON.parse(JSON.stringify(sample)));
    }
    if (sample.phase === 'post-hits') status.textContent = `Source tick ${sample.tick} · ${sample.charState} · frame ${sample.avatarFrame}\nx ${sample.x} · y ${sample.y} · speed ${sample.speed} · vSpeed ${sample.vSpeed}\n${recording ? 'Recording' : 'Stopped'} · ${samples.length} probe events`;
  };
  buttons[0].addEventListener('click',()=>{samples=[];recording=true;field.hidden=true;status.textContent='Recording source probes…';});
  buttons[1].addEventListener('click',()=>{recording=false;status.textContent=`Stopped · ${samples.length} probe events. Latest source tick ${latest?.tick ?? 'none'}.`;});
  buttons[2].addEventListener('click',()=>{
    recording=false;
    const rooms = [...new Set(samples.map(sample => `${sample.island}/${sample.scene}`))];
    field.value=JSON.stringify({schema:'classic-source-recording/v1',runtime:'Ruffle 0.8.0',origin:location.origin,room:rooms.length === 1 ? rooms[0] : 'mixed-or-empty',sourceCharSha256:manifest.outputs.char.originSha256,undefinedValues:manifest.undefinedValues ?? 'omitted',sourceManifest:manifest,samples},null,2);
    field.hidden=false;
    status.textContent=`Showing ${samples.length} probe events. Recording stopped.`;
  });
  return panel;
}
