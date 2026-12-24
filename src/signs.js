// Wooden fingerposts that point the way.
import * as THREE from 'three';
import { Kit, PAT } from './kit.js';

export function signpost(pos, heading, text, mat) {
  const g = new THREE.Group(); g.position.copy(pos);
  const k = new Kit(), w = { c: '#b98149', c2: '#6d422b', p: PAT.wood, r: .7, s: .4, nc: 1 }; k.cyl(.09, 2.2, w, [0, 1.1, 0]); k.sph(.14, { c: '#ffffff', p: PAT.puff, r: .95, nc: 1 }, [0, 2.24, 0]);
  const post = new THREE.Mesh(k.geometry(), mat); post.castShadow = true; g.add(post);
  const c = document.createElement('canvas'); c.width = 768; c.height = 160; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const paint = flip => { x.clearRect(0, 0, 768, 160); x.fillStyle = '#8a5a34'; x.beginPath(); for (const [px, py] of [[0, 0], [690, 0], [768, 80], [690, 160], [0, 160]]) x.lineTo(flip ? 768 - px : px, py); x.fill(); x.fillStyle = '#fff6e6'; x.font = '88px "Lilita One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, flip ? 420 : 348, 84); tex.needsUpdate = true; };
  // one board per side, each with its arrow pointing the same way in the world
  const c2 = document.createElement('canvas'); c2.width = 768; c2.height = 160; const tex2 = new THREE.CanvasTexture(c2); tex2.colorSpace = THREE.SRGBColorSpace;
  const draw = () => { paint(false); c2.getContext('2d').clearRect(0, 0, 768, 160); paint(true); c2.getContext('2d').drawImage(c, 0, 0); paint(false); tex2.needsUpdate = true; };
  draw(); document.fonts?.load('88px "Lilita One"').then(draw).catch(() => { });
  const boards = new THREE.Group(); boards.rotation.y = heading - Math.PI / 2; boards.position.y = 1.75; g.add(boards);
  for (const [t, z, r] of [[tex, .06, 0], [tex2, -.06, Math.PI]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .46), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .5, color: '#d0d0d0' })); m.position.set(.45, 0, z); m.rotation.y = r; if (r) m.position.x = .45; boards.add(m); }
  return g;
}
