// Draws a person's flavour chart as a PNG for the match email.
// /api/radar?u=0.2,0.5,0.3,0.8,0.1,0.4&s=4   (u = their six values 0-1, s = matched style 1-5)
// Contains only taste numbers, nothing personal.
import { ImageResponse } from '@vercel/og';
export const config = { runtime: 'edge' };

const STYLES = [
  [0.92,0.85,0.18,0.12,0.9,0.32],
  [0.62,0.38,0.6,0.4,0.62,0.62],
  [0.2,0.1,0.9,0.62,0.25,0.92],
  [0.3,0.15,0.55,0.85,0.3,0.6],
  [0.95,0.45,0.35,0.2,0.68,0.5]
];
const LABELS = ['Fruity','Floral','Chocolatey','Nutty','Zingy','Rich'];
const W = 640, H = 560, CX = 320, CY = 280, R = 170;

function pt(i, v){ const a = (-90 + i * 60) * Math.PI / 180; return [CX + Math.cos(a) * R * v, CY + Math.sin(a) * R * v]; }
function poly(vals){ return vals.map((v, i) => pt(i, v).map(n => n.toFixed(1)).join(',')).join(' '); }
function clean(str){ const a = (str || '').split(',').map(Number); return a.length === 6 && a.every(n => isFinite(n)) ? a.map(n => Math.max(0, Math.min(1, n))) : null; }

export default function handler(req) {
  const q = new URL(req.url).searchParams;
  const u = clean(q.get('u'));
  const si = parseInt(q.get('s'), 10);
  if (!u || !(si >= 1 && si <= 5)) return new Response('bad request', { status: 400 });
  const st = STYLES[si - 1];
  const e = (type, props, children) => ({ type, props: Object.assign({}, props, children === undefined ? {} : { children }) });

  const rings = [1, 0.66, 0.33].map(k => e('polygon', { points: poly([k,k,k,k,k,k]), fill: 'none', stroke: 'rgba(18,18,18,0.18)', strokeWidth: 2 }));
  const spokes = [0,1,2].map(i => { const a = pt(i, 1), b = pt(i + 3, 1); return e('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: 'rgba(18,18,18,0.18)', strokeWidth: 2 }); });
  const dots = u.map((v, i) => { const p = pt(i, v); return e('circle', { cx: p[0], cy: p[1], r: 7, fill: '#2b3bff', stroke: '#ffffff', strokeWidth: 3 }); });
  const svg = e('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, style: { position: 'absolute', left: 0, top: 0 } }, [
    ...rings, ...spokes,
    e('polygon', { points: poly(u), fill: 'rgba(43,59,255,0.16)', stroke: '#2b3bff', strokeWidth: 4, strokeLinejoin: 'round' }),
    e('polygon', { points: poly(st), fill: 'none', stroke: '#121212', strokeWidth: 3, strokeDasharray: '10 8', strokeLinejoin: 'round' }),
    ...dots
  ]);
  const labels = LABELS.map((t, i) => {
    const p = pt(i, 1.2);
    return e('div', { style: { position: 'absolute', left: p[0] - 70, top: p[1] - 14, width: 140, display: 'flex', justifyContent: 'center', fontSize: 24, color: '#4a4a46' } }, t);
  });
  const root = e('div', { style: { width: W, height: H, display: 'flex', position: 'relative', background: '#ffffff' } }, [svg, ...labels]);
  return new ImageResponse(root, { width: W, height: H, headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
