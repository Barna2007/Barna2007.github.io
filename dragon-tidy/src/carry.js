// Sárkányrend – taking a save to another device: the whole save as a line of text, to be copied here and pasted there.
// Carry.start({ save: () => object, put: json => void }) wires the fieldset #move in the pause menu.
(() => {
'use strict';
const t = (...a) => window.L ? L.t(...a) : a[0], $ = id => document.getElementById(id);
const pump = async (bytes, how) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(how)).arrayBuffer());
const to64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const from64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const sum = b => { let h = 2166136261; for (const v of b) h = Math.imul(h ^ v, 16777619) >>> 0; return h.toString(36); };
const seal = (k, b) => { const x = to64(b); return `DT${k}.${sum(b)}.${x.length}.${x}`; }; // the length tells where the code ends when words follow it
async function pack(d) { const raw = new TextEncoder().encode(JSON.stringify(d)); if (!window.CompressionStream) return seal(0, raw); const z = await pump(raw, new CompressionStream('deflate')); return seal(1, z); }
async function unpack(text) {
  const m = /DT([01])\.([0-9a-z]+)\.(\d+)\.([\w-]+)/.exec(String(text).replace(/\s+/g, '')); if (!m) return null; // messengers break long lines
  try { const b = from64(m[4].slice(0, +m[3])); if (sum(b) !== m[2]) return null; const raw = m[1] === '1' ? await pump(b, new DecompressionStream('deflate')) : b, d = JSON.parse(new TextDecoder().decode(raw)); return d && d.v === 2 && typeof d.stacks === 'string' && Array.isArray(d.placed) ? d : null; } catch (e) { return null; }
}
function start(G) {
  const say = s => { $('mvsay').textContent = s; };
  $('mvcopy').onclick = async () => {
    const code = await pack(G.save()), box = $('mvcode'); box.value = code; let ok = false;
    try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { box.focus(); box.select(); try { ok = document.execCommand('copy'); } catch (x) { } }
    say(ok ? t('A kód a vágólapon van. Küldd el magadnak e-mailben, és a másik eszközön illeszd be ide.') : t('Jelöld ki és másold ki a kódot, majd a másik eszközön illeszd be ide.'));
  };
  $('mvload').onclick = async e => {
    const b = e.currentTarget, d = await unpack($('mvcode').value); if (!d) return say(t('Ez nem teljes mentéskód. Másold be újra az egészet, az elejétől a végéig.'));
    if (!b.dataset.sure) { b.dataset.sure = Date.now(); b.textContent = t('Biztos? A mostani mentés elvész'); setTimeout(() => { delete b.dataset.sure; b.textContent = t('Betöltés'); }, 4500); return; }
    if (Date.now() - b.dataset.sure < 700) return; G.put(d);
  };
}
window.Carry = { start, pack, unpack };
})();
