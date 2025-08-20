const BACKEND_URL = ""; 
const BASE_GIFTS = [
  "Pañales talla RN/1 (paquete)",
  "Pañitos húmedos (multiempaque)",
  "Crema antipañalitis", 
  "Shampoo/gel de baño para bebé (suave)",
  "Cobijita/blanket suave",
  "Body manga corta 0-3 meses (2-3 uds)",
  "Mediecitas antideslizantes",
  "Baberos impermeables (set)",
  "Gorrito y mitones",
  "Termómetro digital",
  "Toalla con capucha",
  "Biberón anticólicos",
  "Chupos/chupones (2 uds)",
  "Cepillo y peine para bebé",
  "Cambiador portátil",
  "Organizador para pañales",
  "Juguete sensorial suave",
  "Libro de tela para bebé",
  "Portachupos",
  "Vaselina/ungüento hidratante",
  "Ropita 3-6 meses (conjunto)",
  "Set de gasitas/pañales de tela",
  "Cortaúñas para bebé",
  "Toallitas de algodón",
  "Dispensador de bolsas para pañales"
];

const Storage = {
  key: 'babyshower:gifts:v1',
  async load(){
    if(BACKEND_URL){
      try{
        const res = await fetch(BACKEND_URL + '?op=all');
        return await res.json();
      }catch(e){ console.warn('Fallo backend', e); }
    }
    const raw = localStorage.getItem(this.key);
    return raw ? JSON.parse(raw) : null;
  },
  async save(state){
    if(BACKEND_URL){
      try{
        await fetch(BACKEND_URL, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ op:'save', data: state }) });
        return;
      }catch(e){ console.warn('Fallo backend', e); }
    }
    localStorage.setItem(this.key, JSON.stringify(state));
  }
}

const $list = document.getElementById('giftList');
const $name = document.getElementById('nameInput');
const $toast = document.getElementById('toast');
const $shuffle = document.getElementById('shuffleBtn');

const qs = new URLSearchParams(location.search);
const prefillName = qs.get('n');
if(prefillName){ $name.value = decodeURIComponent(prefillName); }

let state = { gifts: [] };

function shuffle(arr){ return arr.map(v=>[Math.random(), v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]); }
function escapeHtml(str){ return str.replace(/[&<>"]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m])); }

function pickTags(label){
  const tags = [];
  if(/pañal|pañitos|toall/i.test(label)) tags.push('Higiene');
  if(/ropa|body|gorrito|mitones|mediec/i.test(label)) tags.push('Ropita');
  if(/biberón|chupon|aliment/i.test(label)) tags.push('Alimentación');
  if(/toalla|cobija|blanket|cambiador/i.test(label)) tags.push('Confort');
  if(/juguete|libro/i.test(label)) tags.push('Estimulación');
  if(/set|organizador/i.test(label)) tags.push('Práctico');
  if(!tags.length) tags.push('Esencial');
  return tags;
}

function render(){
  $list.innerHTML = '';
  state.gifts.forEach((item, idx)=>{
    const card = document.createElement('article');
    card.className = 'gift' + (item.claimedBy ? ' claimed' : '');
    card.setAttribute('data-idx', idx);
    card.innerHTML = `
      <div>
        <h3>${item.label}</h3>
        <div class="tags">${ item.tags?.map(t=>`<span class="tag">${t}</span>`).join('') || '' }</div>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto">
        ${ item.claimedBy ? `<span class="claimer">👶 Reservado por <strong>${escapeHtml(item.claimedBy)}</strong></span>` : '<span class="tag">Disponible</span>'}
        <button class="button" ${ item.claimedBy ? 'disabled' : '' }>${ item.claimedBy ? 'Reservado' : 'Elegir' }</button>
      </div>
    `;
    $list.appendChild(card);
  });
}

function showToast(msg){
  $toast.textContent = msg; $toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(()=> $toast.classList.remove('show'), 2200);
}

$list.addEventListener('click', async (ev)=>{
  const btn = ev.target.closest('button');
  const card = ev.target.closest('.gift');
  if(!btn || !card) return;
  const idx = +card.dataset.idx;
  if(state.gifts[idx].claimedBy){ return; }
  const name = ($name.value || '').trim();
  if(!name){ showToast('Escribe tu nombre para reservar 🙂'); return; }
  if(!confirm(`¿Reservar “${state.gifts[idx].label}” a nombre de ${name}?`)) return;
  state.gifts[idx].claimedBy = name;
  await Storage.save(state);
  render();
  showToast('¡Listo! Regalo reservado 🎉');
});

$shuffle.addEventListener('click', ()=>{
  state.gifts = shuffle(state.gifts);
  render();
});

$name.addEventListener('change', ()=>{
  const n = encodeURIComponent(($name.value||'').trim());
  const url = new URL(location.href);
  if(n) url.searchParams.set('n', n); else url.searchParams.delete('n');
  history.replaceState({}, '', url);
});

(async function init(){
  const saved = await Storage.load();
  if(saved && Array.isArray(saved.gifts)){
    state.gifts = saved.gifts;
  }else{
    state.gifts = shuffle(BASE_GIFTS).map(label=>({ label, claimedBy: '', tags: pickTags(label) }));
  }
  render();
})();
window.addEventListener('DOMContentLoaded', () => {
  const welcome = document.getElementById('welcomeScreen');
  if(welcome){
    setTimeout(() => {
      welcome.style.opacity = '0';
      welcome.style.pointerEvents = 'none';
      setTimeout(() => welcome.style.display = 'none', 800);
    }, 5000); // 5 segundos
  }
});


// Agregar regalo
document.getElementById('addGiftBtn')?.addEventListener('click', async () => {
  const label = prompt('Escribe el nombre del nuevo regalo:');
  if(!label) return;
  state.gifts.unshift({ label: label.trim(), claimedBy: '', tags: pickTags(label) });
  await Storage.save(state);
  render();
  showToast('🎁 Regalo agregado');
});

// Eliminar regalo al hacer doble clic (solo si no está reclamado)
$list.addEventListener('dblclick', async (ev)=>{
  const card = ev.target.closest('.gift');
  if(!card) return;
  const idx = +card.dataset.idx;
  const item = state.gifts[idx];
  if(item.claimedBy) return showToast('No puedes eliminar un regalo ya reservado');
  if(!confirm(`¿Seguro que quieres eliminar “${item.label}”?`)) return;
  state.gifts.splice(idx, 1);
  await Storage.save(state);
  render();
  showToast('🗑️ Regalo eliminado');
});

// Compartir (simulado)
document.getElementById('shareBtn')?.addEventListener('click', () => {
  const url = location.href;
  navigator.clipboard.writeText(url);
  showToast('🔗 Link copiado al portapapeles (simulado)');
});
