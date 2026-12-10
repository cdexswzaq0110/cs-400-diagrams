// 組裝 index.html，並在 Node 中預先渲染每張圖做檢查
const fs = require('fs'), path = require('path');
const S = p => fs.readFileSync(path.join(__dirname, 'src', p), 'utf8');
const vols = fs.readdirSync(path.join(__dirname, 'src')).filter(f => /^[vxd]\d\.js$/.test(f)).sort();
const data = vols.map(S).join('\n').replace(/<\/(script)/gi, '<\\/$1'); // 避免資料中的 </script> 提前結束腳本區塊
let html = S('shell.html');
html = html.replace('/*BOOKS*/', () => S('books.js')).replace('/*ENGINE*/', () => S('engine.js')).replace('/*DATA*/', () => data);
fs.writeFileSync(path.join(__dirname, 'index.html'), html);

// 檢查
global.window = {};
eval(S('books.js')); eval(S('engine.js')); eval(data);
const B = window.BOOK; let n = 0, bad = 0;
B.vols.forEach((v, vi) => {
  if (v.items.length !== v.n) console.log(`第${vi + 1}冊：應有 ${v.n} 張，實有 ${v.items.length} 張`);
  v.books.forEach(c => { if (!B.refs[c]) console.log('未知書目', c); });
  v.items.forEach(it => {
    n++;
    const [t, d, x, k, r] = it;
    let svg = '';
    try { svg = B.render(d, t); } catch (e) { bad++; console.log('錯誤', n, t, e.message); return; }
    if (!svg) { bad++; console.log('未知圖型', n, t, d.t); }
    if (/NaN|undefined|Infinity/.test(svg)) { bad++; console.log('數值問題', n, t, (svg.match(/.{40}(NaN|undefined|Infinity).{20}/) || [])[0]); }
    if (!x || !k || !r) { bad++; console.log('缺欄位', n, t); }
    String(r).split(';').forEach(p => { const c = p.split('·')[0].trim(); if (!B.refs[c]) console.log('未知出處', n, t, c); });
    const vb = svg.match(/viewBox="0 0 (\d+) (\d+)"/); if (vb && (+vb[1] > 900)) console.log('偏寬', n, t, vb[1]);
  });
});
const titles = new Set(B.vols.flatMap(v => v.items.map(i => i[0]))), mo = B.more || {};
const miss = [...titles].filter(t => !mo[t]), orphan = Object.keys(mo).filter(t => !titles.has(t));
Object.entries(mo).forEach(([t, m]) => { if (!Array.isArray(m) || m.length < 3 || !m[0] || !m[1] || !m[2]) { bad++; console.log('說明不完整', t); } });
if (orphan.length) { bad += orphan.length; console.log('說明找不到對應的圖', orphan.join('、')); }
console.log(`詳細說明：${titles.size - miss.length}/${titles.size} 張`);
console.log(`共 ${n} 張圖，問題 ${bad} 個，HTML ${(html.length / 1024).toFixed(0)} KB`);
