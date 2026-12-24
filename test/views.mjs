// node test/views.mjs outdir name...   renders named views and one contact sheet (sheet.png)
import { spawn } from 'child_process';
const [, , O, ...names] = process.argv;
const at = `const v=(i,yo=0,p=.22,d=6.4)=>{const s=g.L.steps[i];g.toSelect(false);g.start();g.run(2);const q=(s.mv?s.exit:s.way[0]||s.enter).clone();q.y+=.1;g.me.reset(q);const n=g.L.steps[i+2]||g.L.steps[i];const y=Math.atan2(n.enter.x-q.x,n.enter.z-q.z)+yo;g.me.yaw=y;g.run(70);g.cv.yaw=y;g.cv.pitch=p;g.cv.dist=d;g.run(40);};`;
const V = {
  title: [''], sel: ['g.toSelect(false);g.run(120)'], mobtitle: ['', '390x844'], mob: ['g.toSelect(true);g.run(120)', '390x844'], friends: ['g.toSelect(true);g.run(120)'],
  start: ['g.toSelect(false);g.start();g.run(60);g.cv.pitch=.12;g.run(20)'], up: [at + 'v(116,.9,-.45,7)'], land: ['g.toSelect(false);g.start();g.run(60)', '844x390'],
  top: ['g.toSelect(false);g.start();g.run(2);g.me.reset(g.L.steps.at(-1).enter.clone().setY(g.L.topY+.1));g.run(40);g.cv.yaw=Math.atan2(-g.me.pos.x,-g.me.pos.z);g.cv.pitch=-.05;g.cv.dist=9;g.run(75)'],
  lake: ['g.toSelect(false);g.start();g.run(2);g.me.pos.set(-98,1,42);g.run(30);g.cv.yaw=-1.2;g.cv.pitch=.15;g.run(40)'],
  count: [`const S={};g.post.rp.scene.traverse(m=>{if(m.geometry){const c=m.isInstancedMesh?m.count:1,k=m.type+(m.isInstancedMesh?m.count:'');S[k]=(S[k]||0)+Math.round((m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3*c)}});return S`, '640x360'],
};
const get = n => V[n] || [at + `v(${n.slice(1)})`]; const run = n => new Promise(r => { const [js, size = '1280x720'] = get(n); const c = spawn('node', ['test/shot.mjs', `${O}/${n}.png`, size, process.env.Q || '', js]); let o = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', () => { console.log(n, o.split('\n').filter(l => l && !/^warning|^ready/.test(l)).join('\n')); r(); }); });
const q = [...names]; await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) await run(q.shift()); }));
const py = `import sys\nfrom PIL import Image\no=sys.argv[1];f=sys.argv[2:];r=(len(f)+1)//2;W=Image.new('RGB',(2560,720*r))\nfor i,n in enumerate(f):\n  m=Image.open(f'{o}/{n}.png').convert('RGB');m.thumbnail((1280,720));W.paste(m,((i%2)*1280,(i//2)*720))\nW.resize((1800,506*r)).save(o+'/sheet.png')`;
await new Promise(r => spawn('python3', ['-c', py, O, ...names], { stdio: 'inherit' }).on('close', r));
