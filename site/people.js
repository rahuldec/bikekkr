// How people, cows and dogs look while they move. walk.js decides where they go; the graphics card swings the limbs.
import * as THREE from 'three';
import { cow, dog, tinted } from './street.js';
import { now, BREATH, MEN, SLOW, STRIDE, WOMEN, stills, troupe } from './folk.js';
import { deck } from './plots.js';
import { COW } from './walk.js';
import { habit, outfit, PARTS, seated } from './motion.js';

const COATS = ['#7f6b55', '#8e7c66', '#6d5743', '#9c8d79', '#5c4838', '#262120', '#7f6b55', '#d6cfc2'], HIDES = ['#c6bfb4', '#b9b0a2', '#8a857f', '#85573a', '#cdc8c0'], PLAIN = ['#f3efe4', '#d9e4ee', '#e6cf9a', '#c9b79a', '#b9c7d6', '#c9744a', '#8b9a72'], SARIS = ['#c8324a', '#d9822b', '#2f7f78', '#7a3f8f', '#e0b52f', '#d4567f', '#3f6fb0'];
const DYES = { boy: ['#d9e4ee', '#7f9cc4', '#e8dcc0', '#b8574a', '#7a9a86', '#8d92a0'], clerk: ['#e4e4dc', '#b9c7d6', '#c9d2c0', '#d8b89a'], kurta: PLAIN, farmer: ['#f3efe4', '#ece4d2', '#dfe3e2'], elder: PLAIN, police: ['#ffffff', '#fbfaf6', '#f6f4ee'], bather: ['#e9862a', '#f4f0e6', '#c4283a'], girl: SARIS, mother: SARIS, granny: ['#f0ebe0', '#d8d3e0', '#c9b79a', '#b9c7c0', '#d7a07a'] };
// gait: x step phase, y how big the steps are, z a slow clock for the tail
// a cow walks on four beats: each hoof stands still on the ground for STAND of the cycle while the body passes over it, then is picked up, knee or hock bent, and set down in front
const MOVE = `float y0 = position.y, ax0 = abs(position.x), ph = fract((gait.x + (position.x > 0. ? 0. : 3.1416) + (position.z > 0. ? 1.5708 : 0.)) / 6.2832), leg = smoothstep(.95, .55, y0) * smoothstep(.07, .13, ax0) * max(smoothstep(.36, .2, abs(position.z + .52)), smoothstep(.36, .2, abs(position.z - .74)));
    float air = clamp((ph - .64) / .36, 0., 1.), go = max(0., gait.y), lift = sin(air * 3.1416) * go, reach = ph < .64 ? ph / .32 - 1. : 1. - 2. * air * air * (3. - 2. * air);
    transformed.z += (reach * go * ${(COW * .32).toFixed(3)} * clamp((.92 - y0) / .92, 0., 1.) + lift * (position.z > 0. ? .1 : .2) * smoothstep(.48, .1, y0) - lift * .1 * smoothstep(.2, .0, abs(y0 - .5))) * leg; transformed.y += lift * .13 * smoothstep(.5, .12, y0) * leg;
    float fore = smoothstep(-.6, -1.2, position.z), flap = smoothstep(.06, .0, ax0) * smoothstep(1., .78, y0) * smoothstep(-.3, -.5, position.z); transformed.y += (sin(gait.x * 2.) * go * .028 + sin(gait.z * .6) * .025) * fore; transformed.x += sin(gait.z * .37) * .06 * fore + sin(gait.x - .6) * go * .03 * flap + sin(gait.x) * go * .014 * smoothstep(.5, .95, y0);
    transformed.y += pow(max(0., sin(gait.z * 1.3 + position.x * 3.)), 14.) * .06 * smoothstep(.13, .32, ax0) * step(1.24, y0) * step(y0, 1.48) * fore;
    transformed.x += sin(gait.z * 1.7 - (1.2 - y0)) * .16 * smoothstep(1.15, .5, y0) * step(.88, position.z) * step(ax0, .07) * (1. - .8 * max(0., -gait.y)) + position.x * sin(gait.z * 1.1) * .014 * step(1., 1.6 - abs(position.z));
    if (gait.y < 0.) { float z0 = position.z, sx = sign(position.x), up = smoothstep(.6, .72, y0), limb = smoothstep(.06 + .04 * up, .12 + .05 * up, ax0); vec3 lie = vec3(position.x, max(.02 + y0 * .03, y0 - .53), z0);      // lying down: knees folded under the chest, hind legs forward beside the belly
      if (z0 < 0. && y0 < .92 && abs(z0 + .53) < .32) { float off = z0 + .5 + .05 * smoothstep(.13, .0, y0); vec3 arm = vec3(position.x + sx * .03, .39 - (.92 - y0) * .62 - off * .6 * smoothstep(.8, .5, y0), -.5 - (.92 - y0) * .8 + off), shin = vec3(position.x + sx * .035, .055 + off * .8, -.91 + (.41 - y0));
        lie = mix(lie, mix(arm, shin, smoothstep(.45, .37, y0)), limb * smoothstep(.92, .68, y0) * smoothstep(.32, .2, abs(z0 + .53))); }
      if (z0 > .5 && z0 < .9 && y0 < .56 && ax0 > .09) { float off = z0 - mix(.69, .8, smoothstep(0., .42, y0)); lie = mix(lie, vec3(position.x + sx * .12, .055 - off * .8, .76 - (.47 - y0)), smoothstep(.56, .44, y0)); }
      if (z0 > .88 && ax0 < .07 && y0 < .57) { float s = .57 - y0; lie = vec3(position.x + s * .8, .035 + (z0 - .96) * .6, z0 + s * .45); }      // the tail lies along the ground
      lie.x += smoothstep(.0, .5, lie.y) * .05 - .025; lie.y = max(lie.y, .008); transformed.x += sin(gait.z * 5.) * .009 * smoothstep(1.16, 1.11, y0) * smoothstep(-1.15, -1.3, z0);      // chewing the cud
      transformed += (lie - position) * mix(smoothstep(0., .6, -gait.y), smoothstep(.4, 1., -gait.y), smoothstep(-.5, .6, z0)); }`;
// the same for a dog, which trots; y below 0 is how far it has lain down: forelegs stretched out in front, hind legs folded beside it, tail on the ground
const TROT = `float y0 = position.y, z0 = position.z, ax0 = abs(position.x), ph = gait.x + (position.x * z0 > 0. ? 0. : 3.1416), leg = smoothstep(.44, .34, y0) * step(.035, ax0), go = max(0., gait.y), down = max(0., -gait.y), lift = max(0., cos(ph)) * go;
    transformed.z += (lift * .16 * smoothstep(.24, .05, y0) - sin(ph) * go * max(0., .44 - y0)) * leg; transformed.y += lift * .13 * smoothstep(.24, 0., y0) * leg + abs(sin(gait.x)) * go * .03 * (1. - leg);
    float tail = step(.3, z0) * step(.5, y0) * step(ax0, .034) * smoothstep(.33, .37, z0 + max(0., y0 - .6)); transformed.x += sin(gait.z * 9.) * .06 * smoothstep(.56, .8, y0) * tail * (1. - down); transformed.y += sin(gait.z * 1.1) * .008 * smoothstep(-.25, -.35, z0) * step(.5, y0);
    if (down > 0.) { vec3 lie = vec3(position.x, y0 - .36, z0); float a = .4 - y0;
      if (y0 < .4 && ax0 > .028) { if (z0 < 0.) lie = vec3(position.x, .03 + clamp(-.2 - z0, -.024, .026), -.21 - a * .72);
        else { float mid = y0 > .36 ? .19 + (y0 - .36) * .3 : y0 > .212 ? mix(.316, .19, (y0 - .212) / .148) : .278 + (y0 - .034) * .21; lie = vec3(position.x + sign(position.x) * .035 * smoothstep(.4, .34, y0), (y0 > .3 ? .08 : mix(.026, .08, max(0., (y0 - .2) / .1))) + clamp(mid - z0, -.05, .05) * (y0 > .3 ? 1.1 : .8), y0 > .3 ? mix(.06, .2, (y0 - .3) / .1) : y0 > .2 ? mix(.27, .06, (y0 - .2) / .1) : mix(.05, .27, y0 / .2)); } }
      else if (tail > 0.) { float t = (y0 - .54) / .27 + max(0., .39 - z0) * step(.75, y0) * 4., mid = y0 < .685 ? mix(.325, .428, smoothstep(.52, .7, y0)) : .428 - (y0 - .685) * .3;      // swept round to one side
        lie = mix(lie, vec3(.17 * t * t + position.x * .8, mix(.18, .024, smoothstep(0., .5, t)) + clamp(z0 - mid, -.018, .02) * step(z0, .5), .335 + .13 * sin(min(t, 1.5) * 1.9) + position.x * .6), smoothstep(-.02, .12, t)); }
      transformed = mix(transformed, lie, down); }`;
// short hair lying back along the body, darker down the back, white on throat, belly, paws and tail tip; pale dogs have brown patches. Too fine to be seen from far away
const FUR = `float hush = smoothstep(11., 2.5, length(vViewPosition)); vec3 P = vFur; float hair = hideNoise(P * vec3(230., 200., 62.)) * .65 + hideNoise(P * vec3(420., 380., 120.)) * .35, blot = hideNoise(P * 9. + 5.) * .65 + hideNoise(P * 24.) * .35;
    float ax = abs(P.x), y = P.y + (hair - .5) * .03, z = P.z + (hair - .5) * .025, light = min(diffuseColor.r, diffuseColor.b), face = step(z, -.3) * step(.64, P.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .105, .05), smoothstep(.4, .55, light) * smoothstep(.5, .56, hideNoise(P * vec3(7., 7., 6.) + 11.) + (hair - .5) * .1 + smoothstep(.72, .78, y) * step(z, -.2) * .3));
    diffuseColor.rgb *= mix(1.12, .62, smoothstep(.5, .6, y) * smoothstep(-.34, -.24, z) * (.6 + .5 * blot)) * (.86 + .26 * blot);
    float pale = max(smoothstep(.115, .07, y + (blot - .5) * .05), max(smoothstep(.05, .015, z + .285 + (y - .43) * .5) * smoothstep(.07, .04, ax) * smoothstep(.7, .67, y) * smoothstep(.35, .39, y), max(smoothstep(-.35, -.75, vFurN.y) * smoothstep(.37, .4, y) * step(ax, .06) * .8, max(smoothstep(.697, .685, P.y) * smoothstep(-.4, -.44, z), smoothstep(.345, .315, z) * step(.77, y) * step(0., z)))));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6, .54, .46) * (.85 + .25 * blot), pale * .88); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .18, .12), .4 * smoothstep(.1, .0, P.y) + .16 * smoothstep(.45, .3, P.y) * blot);      // street dust
    float rib = sin((P.z + (P.y - .5) * .4) * 125.) * smoothstep(-.17, -.1, P.z) * smoothstep(.13, .05, P.z) * smoothstep(.43, .47, P.y) * smoothstep(.57, .53, P.y); diffuseColor.rgb *= (1. + .05 * rib) * (1. + (hair - .5) * .75 * hush); hideBump = rib * .0012 + (hair - .5) * .0016 * hush;
    diffuseColor.rgb *= 1. - .5 * smoothstep(-.47, -.535, P.z + (hair - .5) * .03) * smoothstep(.69, .7, P.y);
    float inner = smoothstep(.783, .8, P.y) * step(.036, ax) * step(P.z, -.33) * smoothstep(.35, .75, -vFurN.z) * step(P.y, .84); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .13, .1) * (.7 + .5 * hair), inner * .8);
    float ey = length(vec2((P.y - .7475) * 1.35 + (P.z + .431) * .35, P.z + .431)), side = step(.02, ax) * face, ball = smoothstep(.0112, .0098, ey) * side;
    diffuseColor.rgb *= 1. - .8 * smoothstep(.019, .0115, ey) * side; diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.004), vec3(.11, .045, .014), smoothstep(.0045, .0075, ey)), ball); diffuseColor.rgb += .5 * smoothstep(.0021, .001, length(vec2(P.y - .7508, P.z + .4335))) * side;
    float nose = smoothstep(-.541, -.546, P.z) * smoothstep(.6995, .7035, P.y), lip = smoothstep(.003, .001, abs(P.y - .692 - (P.z + .5) * -.06)) * smoothstep(-.425, -.445, P.z), toes = smoothstep(.0022, .0008, abs(ax - (P.z > 0. ? .07 : .063))) * smoothstep(.034, .024, P.y) * step(P.z, P.z > 0. ? .262 : -.224);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012), max(nose, max(lip * .85, toes * .8))); diffuseColor.rgb *= 1. - .8 * nose * smoothstep(.0045, .003, length(vec2(ax - .0075, P.y - .7125))); hideWet = max(ball, nose * .7); hideBump *= 1. - max(ball, nose);`;
// a cow's hide: short hair, grey over the hump, neck and haunches, dust below, ribs under the skin; black muzzle with a pale ring, dark-rimmed eyes, horns, hooves and the tuft of the tail
const HIDE = `float hush = smoothstep(14., 3., length(vViewPosition)); vec3 P = vFur; float ax = abs(P.x), y = P.y, z = P.z;
    #define N3(q) hideNoise(q)
    float hair = N3(P * vec3(260., 210., 70.)), blot = N3(P * 5. + 3.) * .6 + N3(P * 13.) * .4;
    float grey = max(max(smoothstep(.34, .1, length(vec2(y - 1.38, (z + .45) * .8))), smoothstep(-.6, -.78, z) * smoothstep(1.3, 1., y) * .6), max(smoothstep(.5, .85, z) * smoothstep(1.2, .8, y) * .6, smoothstep(.62, .3, y) * .35));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.3, .29, .3), grey * (.5 + .5 * blot)) * (.88 + .2 * blot);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .22, .14), .5 * smoothstep(.62, .05, y + (blot - .5) * .3) + .22 * smoothstep(.95, .66, y) * smoothstep(.45, .7, blot));
    float rib = sin((z + (y - 1.) * .35) * 58.) * smoothstep(-.34, -.18, z) * smoothstep(.4, .2, z) * smoothstep(.74, .86, y) * smoothstep(1.16, 1.02, y); diffuseColor.rgb *= 1. + .035 * rib; hideBump = rib * .0032 + (hair - .5) * .0011 * hush + (blot - .5) * .006;
    float fold = sin((z * .9 + y * .35) * 74. + N3(P * vec3(7., 5., 7.)) * 8.) * smoothstep(-.5, -.62, z) * smoothstep(-1.1, -1., z) * smoothstep(1.24, 1.05, y) * (.35 + .65 * blot); hideBump += fold * .0055; diffuseColor.rgb *= 1. + .1 * fold;      // loose skin hanging in pleats under the neck
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .4, .33) * (.8 + .3 * blot), smoothstep(.71, .67, y) * step(ax, .125) * smoothstep(.34, .39, z) * smoothstep(.63, .59, z));      // udder
    diffuseColor.rgb *= 1. + (hair - .5) * .34 * hush;
    float snout = length(vec3(ax * .75, y - 1.122, z + 1.462)) + (blot - .5) * .03, face = step(z, -1.02);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .73, .66), .75 * smoothstep(.145, .115, snout) * face); float black = smoothstep(.086, .07, length(vec3(ax * .8, (y - 1.15) * 1.25, z + 1.47)) + (blot - .5) * .02) * step(1.108, y) * face;
    float nostril = smoothstep(.017, .011, length(vec2((ax - .034) * .8, (y - 1.142) * 1.3))) * step(z, -1.45), mouth = smoothstep(.005, .002, abs(y - 1.098 - (z + 1.45) * -.12)) * step(z, -1.38) * step(snout, .12);
    float ey = length(vec2((y - 1.376) * 1.6 + (z + 1.17) * .35 + max(0., y - 1.384) * 1.6, z + 1.17)), side = step(.07, ax) * face; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .026, .024), smoothstep(.042, .025, ey) * side * .9);
    float ball = smoothstep(.0215, .019, ey) * side;
    float horn = smoothstep(1.5, 1.515, y + ax * .16 - .012) * step(.055, ax) * step(z, -.9), hoof = smoothstep(.078, .07, y + (blot - .5) * .01), tuft = smoothstep(.64, .56, y + (hair - .5) * .1) * step(.88, z) * step(ax, .075);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .21, .18) * (.7 + .5 * hair), step(.14, ax) * step(1.28, y) * step(y, 1.47) * step(z, -.95) * smoothstep(.2, .6, -vFurN.z) * smoothstep(.33, .27, ax) * .85);      // inside the ears
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.24, .2, .16), vec3(.03, .026, .024), smoothstep(1.55, 1.7, y)) * (.75 + .5 * N3(vec3(y * 120., ax * 9., 1.))), horn); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .042, .036) * (.7 + .6 * blot), hoof); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02, .017, .015) * (.5 + hair), tuft);
    diffuseColor.rgb *= 1. - .7 * hoof * smoothstep(.006, .002, abs(ax - .157)) * step(z, z > 0. ? .69 : -.53);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.022, .02, .021) * (.7 + .6 * blot), black); diffuseColor.rgb *= 1. - .9 * max(nostril, mouth * .8);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.004), vec3(.05, .022, .01), smoothstep(.009, .018, ey)), ball); diffuseColor.rgb += .5 * smoothstep(.0032, .0014, length(vec2(y - 1.382, z + 1.177))) * side;
    hideWet = max(ball, max(black * .45, max(hoof, horn) * .4)); hideBump *= 1. - max(ball, horn);`;
const HIDEN = 'varying vec3 vFur, vFurN; float hideBump = 0., hideWet = 0.; float hash3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); } float hideNoise(vec3 q) { vec3 k = floor(q), w = fract(q); w = w * w * (3. - 2. * w); vec2 o = vec2(0., 1.); return mix(mix(mix(hash3(k), hash3(k + o.yxx), w.x), mix(hash3(k + o.xyx), hash3(k + o.yyx), w.x), w.y), mix(mix(hash3(k + o.xxy), hash3(k + o.yxy), w.x), mix(hash3(k + o.xyy), hash3(k + o.yyy), w.x), w.y), w.z); }';
const coated = (code, name) => m => { const before = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFur, vFurN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFur = position; vFurN = normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HIDEN).replace('#include <color_fragment>', '#include <color_fragment>\n{' + code + '}').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .16, hideWet);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec3 lean = sign(det) * (dFdx(hideBump) * r1 + dFdy(hideBump) * r2); lean *= min(1., .6 * abs(det) / max(length(lean), 1e-12)); normal = normalize(abs(det) * normal + lean); }'); }; m.customProgramCacheKey = () => key + name; return m; }, hide = coated(HIDE, 'hide'), furry = coated(FUR, 'fur');
const moving = (m, code) => { const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { before?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 gait;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + code); }; const key = m.customProgramCacheKey?.() ?? ''; m.customProgramCacheKey = () => key + code; return m; };

export const runs = speed => Math.max(0, Math.min(1, (speed - 2.2) / .9));      // walking 0, running 1
const RIDERS = ['clerk', 'boy', 'clerk', 'farmer', 'boy', 'kurta'];
export function peopleLook(scene, crowd, folk, lite, riders = []) {
  const { clips } = folk, look = troupe(scene, folk, lite ? [2, 10, 40] : [8, 26, 80]), NEAR = lite ? [4, 13] : [8, 26];
  const herd = (model, code, levels, coat = m => m) => { const skin = coat(moving(tinted(.85, 0), code)), shade = moving(new THREE.MeshDepthMaterial(), code); return levels.map(([cell, n]) => {
    const g = model(cell), gait = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('gait', gait);
    const mesh = new THREE.InstancedMesh(g, skin, n); mesh.customDepthMaterial = shade; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.setColorAt(0, new THREE.Color()); mesh.count = 0; scene.add(mesh); return { mesh, gait, n };
  }); }, cows = herd(cow, MOVE, [[lite ? .032 : .022, 10], [.055, 130]], hide), dogs = herd(dog, TROT, [[lite ? .018 : .0115, 16], [.03, 60]], furry), beasts = [...cows, ...dogs], beast = a => a.kind === 'cow' || a.kind === 'dog';
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), size = new THREE.Vector3(), hue = new THREE.Color(), eye = new THREE.Vector3(), ahead = new THREE.Vector3();
  const who = a => { const all = a.kind === 'man' ? MEN : a.kind === 'woman' ? WOMEN : [a.kind], k = a.look * all.length, name = all[Math.floor(k)], hues = DYES[name]; return [name, a.dye ?? hues[Math.floor(k % 1 * hues.length)]]; };
  let clock = 0, lapse = 0; const self = (a, name) => a.self ??= outfit(name, a.look);
  // where the eyes go: now and then to you when you are near, or else round about; down to the telephone
  const glance = (a, heading, phone, mate, heed = 0) => {
    const x = eye.x - a.x, y = -eye.z - a.y, d = Math.hypot(x, y), side = Math.atan2(x, y) - heading, to = Math.atan2(Math.sin(side), Math.cos(side)), sees = d < 8 && Math.abs(to) < 1.25 && (a.stare > 0 || Math.sin(clock * .31 + a.self.habit * 40) > .15), wander = Math.sin(clock * .43 + a.self.habit * 60) * Math.sin(clock * .19 + a.self.habit * 25), k = Math.min(1, lapse * 3.2);
    const yaw = (sees ? Math.max(-.85, Math.min(.85, to)) : wander * .6) * (1 - phone) * (1 - heed) + phone * .1 + (mate ? mate.side * .8 * heed * (.75 + .25 * Math.sin(clock * .8 + a.self.habit * 20)) : 0), nod = phone * .42 + (sees ? 0 : .05 * Math.sin(clock * .27 + a.self.habit * 33)) + .09 * heed * Math.max(0, Math.sin(clock * 5)) * Math.max(0, Math.sin(clock * .9 + a.self.habit * 9)); a.yaw = (a.yaw ?? yaw) + (yaw - (a.yaw ?? yaw)) * k; a.nod = (a.nod ?? nod) + (nod - (a.nod ?? nod)) * k; return [-a.yaw, a.nod];
  };
  // who else is on this bench
  const mate = a => { if (a.mate !== undefined) return a.mate; const o = stills.find(o => o !== a && o.clip === 'bench' && Math.hypot(o.x - a.x, o.y - a.y) < 1.1); if (!o) return a.mate = null; const to = Math.atan2(o.x - a.x, o.y - a.y) - a.heading; return a.mate = { side: Math.sign(Math.sin(to)), seed: (a.look + o.look) % 1, first: a.look > o.look }; };
  const [WALK, STEPS] = clips.walk, REACH = lite ? 70 : 140;
  return { meshes: [...look.meshes, ...beasts.map(l => l.mesh)], draw(camera) { now.value = performance.now() / 1000 % 5000;
    camera.getWorldDirection(ahead); eye.copy(camera.position); look.clear(); lapse = Math.max(0, Math.min(.1, crowd.clock - clock)); clock = crowd.clock; for (const l of beasts) l.mesh.count = 0; const seen = [];
    for (const list of [crowd.list, stills]) for (const a of list) {
      if (a.away) continue;
      const x = a.x - eye.x, z = -a.y - eye.z, d = Math.hypot(x, z); if (d > (a.kind === 'cow' ? 1e9 : a.kind === 'dog' ? 90 : REACH) || d > 12 && x * ahead.x + z * ahead.z < d * .35) continue;      // too far, or behind the camera
      if (!beast(a)) { seen.push([d, a]); continue; }
      const pack = a.kind === 'dog', [fine, plain] = pack ? dogs : cows, coats = pack ? COATS : HIDES, near = d < (pack ? 14 : 12) && fine.mesh.count < fine.n ? fine : plain, i = near.mesh.count; if (i >= near.n) continue;
      near.mesh.count++; near.mesh.setMatrixAt(i, M.compose(p.set(a.x, deck(a.x, a.y), -a.y), q.setFromAxisAngle(Y, -Math.atan2(a.hx, a.hy)), size.setScalar(a.size)));
      near.mesh.setColorAt(i, hue.set(coats[Math.floor(a.look * coats.length)])); near.gait.setXYZ(i, a.phase, pack ? a.speed > .05 ? Math.min(.8, a.speed * .55) : -a.down : a.down ? -a.down : Math.min(1, a.speed * 2.5), crowd.clock + a.sway);
    }
    for (const a of riders) {                                 // on motorbikes, scooters, rickshaws and tractors
      const x = a.x - eye.x, z = -a.y - eye.z, d = Math.hypot(x, z); if (d > 12 && x * ahead.x + z * ahead.z < d * .35) continue;
      const k = a.look * RIDERS.length, dyes = DYES[RIDERS[Math.floor(k)]], [name, dye] = a.kind ? who(a) : [RIDERS[Math.floor(k)], dyes[Math.floor(k % 1 * dyes.length)]]; look.add(name, d < NEAR[0] ? 0 : d < NEAR[1] ? 1 : 2, a.x, a.h, a.y, a.heading, 1, dye, clips[a.clip][0], 0, 0, a.lean, self(a, name), a.self.worn & (PARTS.glasses | PARTS.gamcha));
    }
    for (const [d, a] of seen.sort((a, b) => a[0] - b[0])) {                                          // the nearest get the most detail
      const [name, dye] = who(a), level = d < NEAR[0] ? 0 : d < NEAR[1] ? 1 : 2, sway = a.sway ?? a.look * 50, me = self(a, name);
      if (a.clip === 'bench') { const by = mate(a), [at, n] = clips.sit, [what, much, heed] = seated(name, me.habit, clock, by), [b, m] = clips[what], phone = what === 'read' ? much : 0; look.add(name, level, a.x, a.h, a.y, a.heading, a.size, dye, at + (clock * SLOW + sway * 7) % n, b + (clock * BREATH + sway) % m, much, 0, me, (me.worn & ~(PARTS.bag | PARTS.backpack)) + (phone > .35 ? PARTS.phone : 0), ...glance(a, a.heading, phone, by, heed)); continue; }
      if (a.clip === 'idle' && !a.mix?.[1]) { const [at, n] = clips.idle, [what, much] = habit(name, me.habit, clock), [b, m] = clips[what], phone = what === 'phone' ? much : 0; look.add(name, level, a.x, a.h, a.y, a.heading, a.size, dye, at + (clock * BREATH + sway) % n, b + (clock * BREATH + sway) % m, much, 0, me, me.worn + (phone > .35 ? PARTS.phone : 0), ...glance(a, a.heading, phone)); continue; }
      if (a.clip) { const [at, n] = clips[a.clip], to = a.mix?.[1] ? a.mix : null; look.add(name, level, a.x, a.h, a.y, a.heading, a.size, dye, at + (n > 1 ? a.beat !== undefined ? a.beat * n : (crowd.clock * BREATH + sway) % n : 0), to ? clips[to[0]][0] : 0, to ? to[1] : 0, 0, me, me.worn & ~(PARTS.bag | PARTS.backpack | PARTS.topi)); continue; }
      const stride = folk.people[name].stride * a.size, [at, n] = clips.idle;                         // walk.js counts 1.366 m a cycle; the feet must not slide
      // a sari allows only short, quick steps
      const up = deck(a.x, a.y) + Math.sin(Math.PI * (a.leap ?? 0) / .36) * .2, facing = Math.atan2(a.hx, a.hy), sari = name === 'mother' || name === 'granny', soft = 1 - Math.exp(-lapse * 6), gait = a.gait = (a.gait ?? 0) + (Math.min(1, a.speed / .55) - (a.gait ?? 0)) * soft, rush = a.rush = (a.rush ?? 0) + (runs(a.speed) - (a.rush ?? 0)) * soft, fast = rush < .02 ? 0 : rush * (sari ? .45 : 1), long = sari ? 1.9 : STRIDE; if (fast) { look.add(name, level, a.x, up, a.y, Math.atan2(a.hx, a.hy), a.size, dye, WALK + a.phase / 6.2832 * 1.366 / long % 1 * STEPS, clips.run[0] + a.phase / 6.2832 * 1.366 / long % 1 * clips.run[1], fast, 0, me); continue; }
      if (a.hail && a.speed < .1) { look.add(name, level, a.x, up, a.y, Math.atan2(a.hx, a.hy), a.size, dye, at + (crowd.clock * BREATH + sway) % n, clips.jai[0], .55 + .45 * Math.sin(crowd.clock * 5), 0, me, me.worn, ...glance(a, facing, 0)); continue; }      // waving for a lift
      const [what, much] = a.speed < .05 ? habit(name, me.habit, clock) : ['phone', 0], [b, m] = clips[what], phone = what === 'phone' ? much : 0, idle = at + (crowd.clock * BREATH + sway) % n;
      if (much) { look.add(name, level, a.x, up, a.y, facing, a.size, dye, idle, b + (clock * BREATH + sway) % m, much, 0, me, me.worn + (phone > .35 ? PARTS.phone : 0), ...glance(a, facing, phone)); continue; }
      look.add(name, level, a.x, up, a.y, facing, a.size, dye, WALK + a.phase / 6.2832 * 1.366 * a.size / stride % 1 * STEPS, idle, 1 - gait, 0, me, me.worn, ...glance(a, facing, 0));
    }
    look.done(); for (const { mesh, gait } of beasts) { mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = gait.needsUpdate = true; }
  } };
}
