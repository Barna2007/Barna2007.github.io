/* Dragon Tidy – post-processing. See FX at the bottom for the public API.
   scene (linear HDR, MSAA) -> [AO] -> [light in the air] -> bloom chain -> one composite (ACES, grade, vignette, dither, sRGB).
   The painted looks have a path of their own: their colours are final, so the scene goes into a plain target that behaves like the
   screen, and one composite adds light in the air and a little glow. With nothing to add it gives back every pixel as it was. */
(function () {
  'use strict';
  var T = window.THREE;
  var LEVELS = 5, FLAME_BOOST = 2.6;
  var R, S, C, touch = false, supported = false, quality = 1;
  var W = 0, H = 0, time = 0;
  var main = null, bloom = [], soft = [], ao = [], quad, postScene, postCam;
  var mPre, mDown, mUp, mAO, mAOBlur, mFinal, white;
  var paint = null, painted = false, vol = [], mVol, mVolBlur, mPaint, depths, volOn = false, over = [], fogWas, backWas;
  var focus = 0, focusTo = 0;
  var pulseAmt = 0, pulseDur = 1, pulseAge = 9;
  var glow = [], glowSave = [], scanIn = 0;
  var size, KINDS;

  var VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  var HEAD = 'precision highp float; varying vec2 vUv;\n';

  function mat(frag, uniforms, extra) {
    var o = { vertexShader: VERT, fragmentShader: HEAD + frag, uniforms: uniforms, depthTest: false, depthWrite: false, toneMapped: false, fog: false, blending: T.NoBlending };
    for (var k in extra) o[k] = extra[k];
    return new T.ShaderMaterial(o);
  }
  function target(format, filter) {
    var t = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, format: format || T.RGBAFormat, minFilter: filter || T.LinearFilter, magFilter: filter || T.LinearFilter, depthBuffer: false, stencilBuffer: false });
    t.texture.generateMipmaps = false;
    return t;
  }

  function build() {
    var V2 = T.Vector2, i;
    size = new V2();
    white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
    KINDS = { gold: { c: new T.Color(1.0, 0.62, 0.16), d: 0.7 }, magic: { c: new T.Color(0.30, 0.72, 1.0), d: 1.0 }, level: { c: new T.Color(1.0, 0.78, 0.36), d: 1.7 } };

    var gl = R.getContext(), want = touch ? 2 : 4, samples = 0;
    var sup = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || [];
    for (i = 0; i < sup.length; i++) if (sup[i] <= want && sup[i] > samples) samples = sup[i];
    main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, samples: samples, stencilBuffer: false });
    main.texture.generateMipmaps = false;
    main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    for (i = 0; i < LEVELS; i++) bloom.push(target());
    for (i = 0; i < 3; i++) soft.push(target());
    ao.push(target(T.RGFormat, T.NearestFilter), target(T.RGFormat, T.NearestFilter));

    // 4 bilinear taps, weighted by brightness so single hot pixels do not flicker
    var BOX = 'uniform sampler2D tMap; uniform vec2 uTexel;\n' +
      'vec3 tap(vec2 o){ return clamp(texture2D(tMap, vUv + o * uTexel).rgb, 0.0, 40.0); }\n' +
      'vec4 kw(vec3 c){ return vec4(c, 1.0) / (1.0 + max(c.r, max(c.g, c.b))); }\n';
    mPre = mat(BOX + 'uniform float uThreshold, uKnee; void main(){\n' +
      ' vec4 s = kw(tap(vec2(-1.,-1.))) + kw(tap(vec2(1.,-1.))) + kw(tap(vec2(-1.,1.))) + kw(tap(vec2(1.,1.)));\n' +
      ' vec3 c = s.rgb / s.a; float b = max(c.r, max(c.g, c.b));\n' +
      ' float k = clamp(b - uThreshold + uKnee, 0.0, 2.0 * uKnee); k = k * k / (4.0 * uKnee);\n' +
      ' gl_FragColor = vec4(c * max(k, b - uThreshold) / max(b, 1e-4), 1.0); }',
      { tMap: { value: null }, uTexel: { value: new V2() }, uThreshold: { value: 1.1 }, uKnee: { value: 0.35 } });
    mDown = mat(BOX + 'void main(){ vec3 c = tap(vec2(0.)) * 4.0 + tap(vec2(-1.,-1.)) + tap(vec2(1.,-1.)) + tap(vec2(-1.,1.)) + tap(vec2(1.,1.)); gl_FragColor = vec4(c / 8.0, 1.0); }',
      { tMap: { value: null }, uTexel: { value: new V2() } });
    mUp = mat(BOX + 'uniform float uGain; void main(){\n' +
      ' vec3 c = tap(vec2(0.)) * 4.0 + (tap(vec2(-1.,0.)) + tap(vec2(1.,0.)) + tap(vec2(0.,-1.)) + tap(vec2(0.,1.))) * 2.0\n' +
      '  + tap(vec2(-1.,-1.)) + tap(vec2(1.,-1.)) + tap(vec2(-1.,1.)) + tap(vec2(1.,1.)); gl_FragColor = vec4(c / 16.0 * uGain, 1.0); }',
      { tMap: { value: null }, uTexel: { value: new V2() }, uGain: { value: 1 } },
      { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true });

    var DEPTH = 'uniform highp sampler2D tDepth; uniform vec2 uNearFar; uniform vec2 uProj;\n' +
      'float dist(vec2 uv){ float d = texture2D(tDepth, uv).x; return uNearFar.x * uNearFar.y / (uNearFar.y - d * (uNearFar.y - uNearFar.x)); }\n';
    var nf = { value: new V2() }, pr = { value: new V2() }, dep = { value: main.depthTexture };
    mAO = mat(DEPTH + 'uniform vec2 uTexel; uniform float uRadius;\n' +
      'vec3 pos(vec2 uv){ float z = dist(uv); return vec3((uv * 2.0 - 1.0) * uProj * z, -z); }\n' +
      'void main(){ vec3 p = pos(vUv); float z = -p.z; if (z > 30.0) { gl_FragColor = vec4(1.0, z, 0.0, 1.0); return; }\n' +
      // nearest neighbour on each side: keeps normals clean on silhouettes
      ' vec3 l = p - pos(vUv - vec2(uTexel.x, 0.)), r = pos(vUv + vec2(uTexel.x, 0.)) - p;\n' +
      ' vec3 d = p - pos(vUv - vec2(0., uTexel.y)), u = pos(vUv + vec2(0., uTexel.y)) - p;\n' +
      ' vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u));\n' +
      ' float a = 6.2832 * fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));\n' +
      // two rings of looks: a narrow one for the dark line where things touch, a wide one for the soft shade of corners
      ' vec2 per = 0.5 / z / uProj; float near = 0.0, wide = 0.0;\n' +
      ' for (int i = 0; i < 16; i++) { bool w = i > 5; float t = w ? (float(i) - 5.5) / 10.0 : (float(i) + 0.5) / 6.0; float R = w ? uRadius : uRadius * 0.28; float g = a + float(i) * 2.39996;\n' +
      '  vec2 o = vec2(cos(g), sin(g)) * min(per * R, vec2(0.11)) * (0.12 + 0.88 * t); vec3 v = pos(vUv + o) - p; float vv = dot(v, v), f = max(1.0 - vv / (R * R), 0.0);\n' +
      '  float c = f * f * max(dot(v, n) - 0.01 - 0.0025 * z, 0.0) / sqrt(vv + 1e-4); if (w) wide += c; else near += c; }\n' +
      ' float o = (1.0 - clamp(near / 6.0 * 2.5, 0.0, 0.7)) * (1.0 - clamp(wide / 10.0 * 2.3, 0.0, 0.75));\n' +
      ' gl_FragColor = vec4(mix(o, 1.0, smoothstep(14.0, 30.0, z)), z, 0.0, 1.0); }',
      { tDepth: dep, uNearFar: nf, uProj: pr, uTexel: { value: new V2() }, uRadius: { value: 0.8 } });
    // smooths along surfaces only: a neighbour counts if it lies on the plane that this point and its nearer neighbour span
    mAOBlur = mat('uniform sampler2D tMap; uniform vec2 uTexel; void main(){ vec2 c = texture2D(tMap, vUv).rg; float s = c.r, w = 1.0;\n' +
      ' float l = c.g - texture2D(tMap, vUv - uTexel).g, r = texture2D(tMap, vUv + uTexel).g - c.g, d = abs(l) < abs(r) ? l : r; d = clamp(d, -0.06 * c.g, 0.06 * c.g);\n' +
      ' for (int i = -4; i <= 4; i++) { if (i == 0) continue; float e = float(i); vec2 t = texture2D(tMap, vUv + uTexel * e).rg;\n' +
      '  float k = max(0.0, 1.0 - abs(t.g - c.g - d * e) / (0.03 + 0.012 * c.g)) * exp(-e * e * 0.09); s += t.r * k; w += k; }\n' +
      ' gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }', { tMap: { value: null }, uTexel: { value: new V2() } });

    // Light in the air. From the eye to whatever is seen there: is this bit of dust in one of the hall's beams (the stencil of shafts.js: two hues),
    // and does the sun reach it past everything that casts a shadow (light.js)? r, g = light of the two hues, b = does the beam land here, a = distance
    var beam = window.Shafts && Shafts.ready ? Shafts.U : {}, volU = { tDepth: dep, uNearFar: nf, uProj: pr, uTurn: { value: new T.Matrix3() }, uEye: { value: new T.Vector3() } }, k;
    for (k in beam) volU[k] = beam[k]; for (k in window.Light ? Light.U : {}) volU[k] = Light.U[k];
    mVol = mat(DEPTH + 'uniform sampler2D uGobo, uNoise; uniform mat4 uGoboMat, uSunMat; uniform mat3 uTurn; uniform vec3 uToSun, uSide, uEye; uniform vec2 uTop, uLow; uniform vec4 uAir; uniform float uTime, uSunOn;\n' +
      '#ifdef SHADOWS\nuniform highp sampler2DShadow uSunMap;\nfloat sun(vec3 p){ vec3 q = (uSunMat * vec4(p, 1.0)).xyz; return uSunOn < 0.5 || any(greaterThan(abs(q - 0.5), vec3(0.497))) ? 1.0 : texture(uSunMap, q); }\n#else\n#define sun(p) 1.0\n#endif\n' +
      'void main(){ vec3 v = vec3((vUv * 2.0 - 1.0) * uProj, -1.0); float z = dist(vUv), l = length(v), reach = min(z * l, 46.0), dt = reach / float(STEPS); vec3 d = uTurn * v / l;\n' +
      ' float j = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); vec2 sum = vec2(0.0);\n' +
      ' for (int i = 0; i < STEPS; i++) { float t = (float(i) + j) * dt; vec3 p = uEye + d * t; vec2 g = (uGoboMat * vec4(p, 1.0)).xy, s = textureLod(uGobo, g, 0.0).rg;\n' +
      '  if (s.r < 0.01) continue; s *= smoothstep(uTop.y, uTop.x, p.y) * smoothstep(0.0, 10.0, t) * exp(-0.022 * t) * sun(p); if (s.r < 0.004) continue;\n' +
      '  if (uAir.y > 0.5) { float a = textureLod(uNoise, g * 7.0 + uTime * vec2(0.010, 0.006), 0.0).g + textureLod(uNoise, g.yx * 8.3 - uTime * vec2(0.007, 0.011), 0.0).g - 1.0; s *= 0.35 + 1.9 * smoothstep(0.26, 0.0, abs(a)); }\n' + // ripples of the surface: bright lines that wander
      '  else { float a = textureLod(uNoise, p.xz * 0.055 + p.y * vec2(0.031, -0.043) + uTime * vec2(0.0045, 0.003), 0.0).r, b = textureLod(uNoise, g * 9.0 + uTime * 0.0012, 0.0).g; s *= max(0.12, 1.0 + uAir.x * ((a - 0.5) * 2.2 + (b - 0.5) * 2.4)); }\n' + // dust that swirls slowly, and streaks along the light
      '  sum += s * (1.0 + uLow.y * exp(-0.6 * abs(p.y - uLow.x))); }\n' +
      ' float c = dot(d, uToSun), f = (1.0 - uSide.y) * (1.0 - uSide.y); f = f / (1.0 + uSide.y * uSide.y - 2.0 * uSide.y * c); f = uSide.x * 0.62 + 1.25 * f * sqrt(f);\n' + // Henyey-Greenstein, 1 towards the light
      ' vec2 w = vec2(sum.r - sum.g, sum.g) * dt * uAir.z * f; float all = w.r + w.g; w *= all / (all + 0.045); all = w.r + w.g; w *= (1.0 - exp(-all)) / max(all, 1e-4);\n' +
      ' float land = 0.0; if (z * l < 44.0) { vec3 p = uEye + d * (z * l - 0.02) + uToSun * 0.16; land = textureLod(uGobo, (uGoboMat * vec4(p, 1.0)).xy, 0.0).r * smoothstep(uTop.x, uTop.x - 3.0, p.y) * sun(p) * smoothstep(44.0, 30.0, z * l); }\n' +
      ' gl_FragColor = vec4(w, land, z); }', volU, { defines: { STEPS: 16 } });
    mVolBlur = mat('uniform sampler2D tMap; uniform vec2 uTexel; void main(){ vec4 c = texture2D(tMap, vUv), s = c; float w = 1.0;\n' +
      ' for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec4 t = texture2D(tMap, vUv + uTexel * float(i)); float k = max(0.0, 1.0 - abs(t.a - c.a) / (0.1 + 0.08 * c.a)) * (1.0 - abs(float(i)) * 0.18); s += t * k; w += k; }\n' +
      ' gl_FragColor = vec4(s.rgb / w, c.a); }', { tMap: { value: null }, uTexel: { value: new V2() } });
    var AIR = 'uniform sampler2D tVol; uniform vec2 uVolSize; uniform vec3 uCol, uCol2; uniform float uAirOn, uPool;\n' +
      'vec3 airAt(float z){ vec2 q = vUv * uVolSize - 0.5, b = floor(q), f = q - b; vec3 s = vec3(0.0); float w = 1e-5;\n' +
      ' for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1), float(i >> 1)); vec4 t = texture2D(tVol, (b + o + 0.5) / uVolSize); vec2 m = mix(1.0 - f, f, o); float k = m.x * m.y / (1.0 + 40.0 * abs(t.a - z) / z) + 1e-5; s += t.rgb * k; w += k; } return s / w; }\n';
    var airU = { tVol: { value: white }, uVolSize: { value: new V2(1, 1) }, uCol: beam.uCol || { value: new T.Vector3() }, uCol2: beam.uCol2 || { value: new T.Vector3() }, uAirOn: { value: 0 }, uPool: { value: 0 } };

    mFinal = mat(DEPTH + AIR + 'uniform sampler2D tMap, tBloom, tSoft, tAO; uniform vec2 uAOSize; uniform vec3 uPulse;\n' +
      'uniform float uExposure, uBloom, uFocus, uUseAO, uTime, uAspect;\n' +
      // same fit as three r160 ACESFilmicToneMapping
      'vec3 aces(vec3 c){ const mat3 A = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777);\n' +
      ' const mat3 B = mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602);\n' +
      ' c = A * (c * uExposure / 0.6); vec3 a = c * (c + 0.0245786) - 0.000090537, b = c * (0.983729 * c + 0.4329510) + 0.238081;\n' +
      ' return clamp(B * (a / b), 0.0, 1.0); }\n' +
      'float aoAt(float z){ vec2 q = vUv * uAOSize - 0.5, b = floor(q), f = q - b; float s = 0.0, w = 1e-4;\n' +
      ' for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1), float(i >> 1)); vec2 t = texture2D(tAO, (b + o + 0.5) / uAOSize).rg;\n' +
      '  vec2 m = mix(1.0 - f, f, o); float k = m.x * m.y / (1.0 + 60.0 * abs(t.g - z) / z) + 1e-5; s += t.r * k; w += k; } return min(s / (w - 1e-4), 1.0); }\n' +
      'float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n' +
      'void main(){ vec3 c = max(texture2D(tMap, vUv).rgb, 0.0); vec2 e = vUv - 0.5;\n' +
      ' if (uUseAO > 0.5) { float o = aoAt(dist(vUv)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722));\n' +
      '  o = mix(o, 1.0, 0.75 * smoothstep(0.5, 1.6, l)); c *= mix(vec3(0.10, 0.09, 0.12), vec3(1.0), o); }\n' +
      ' if (uAirOn > 0.0) { vec3 v = airAt(dist(vUv)) * uAirOn; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c *= 1.0 + uPool * v.b * (1.0 - smoothstep(0.5, 1.8, l)); c += (uCol * v.r + uCol2 * v.g) * (1.0 - 0.75 * smoothstep(0.25, 1.4, l)); }\n' +
      // below ~0.7 whatever sits at the subject's distance stays sharp; at 1 everything softens
      ' if (uFocus > 0.002) { float z = dist(vUv), s = dist(vec2(0.5, 0.52)); float away = smoothstep(0.12, 0.6, abs(z - s) / max(min(z, s), 0.5));\n' +
      '  float k = max(away, smoothstep(0.65, 1.0, uFocus)); c = mix(c, texture2D(tSoft, vUv).rgb, k * smoothstep(0.0, 0.6, uFocus));\n' +
      '  c *= 1.0 - uFocus * (0.16 + 0.22 * k); }\n' +
      ' c += texture2D(tBloom, vUv).rgb * uBloom; c = aces(c);\n' +
      ' float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c *= mix(vec3(0.955, 1.01, 1.05), vec3(1.022, 0.998, 0.955), smoothstep(0.02, 0.45, l));\n' +
      ' vec2 v = e * vec2(mix(1.0, uAspect, 0.35), 1.0); c *= 1.0 - (0.26 + 0.16 * uFocus) * smoothstep(0.32, 0.95, length(v) * 1.25);\n' +
      ' vec2 b = abs(e) * 2.0; float edge = 1.0 - (1.0 - pow(b.x, 7.0)) * (1.0 - pow(b.y, 7.0)); c = 1.0 - (1.0 - clamp(c, 0.0, 1.0)) * (1.0 - clamp(uPulse * edge, 0.0, 1.0));\n' +
      ' c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));\n' +
      ' float g = hash(gl_FragCoord.xy + uTime) + hash(gl_FragCoord.xy + uTime + 71.7) - 1.0; c += g * (1.6 / 255.0);\n' +
      ' gl_FragColor = vec4(c, 1.0); }',
      { tVol: airU.tVol, uVolSize: airU.uVolSize, uCol: airU.uCol, uCol2: airU.uCol2, uAirOn: airU.uAirOn, uPool: airU.uPool, tDepth: dep, uNearFar: nf, uProj: pr, tMap: { value: main.texture }, tBloom: { value: bloom[0].texture }, tSoft: { value: white }, tAO: { value: white }, uAOSize: { value: new V2(1, 1) },
        uPulse: { value: new T.Vector3() }, uExposure: { value: 1 }, uBloom: { value: 0.11 }, uFocus: { value: 0 }, uUseAO: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 } });

    // The painted looks: what the brush did stays; the light is laid over it like one more thin coat.
    var LK = window.LOOK || 'old', COAT = LK === 'a' ? 'float w = v.r + v.g; w = 0.40 * smoothstep(0.015, 0.05, w) + 0.32 * smoothstep(0.08, 0.13, w) + 0.28 * smoothstep(0.18, 0.26, w); vec3 k = (uCol * v.r + uCol2 * v.g) / max(v.r + v.g, 1e-4); c += k / 1.25 * w * 0.46 * (1.0 - c);' // storybook: two or three flat tones
      : LK === 'b' ? 'float w = 1.0 - exp(-9.0 * (v.r + v.g)); vec3 k = mix((uCol * v.r + uCol2 * v.g) / max(v.r + v.g, 1e-4) / 1.25, vec3(1.0, 0.985, 0.94), 0.55); c = mix(c, min(vec3(1.0), c * 0.35 + k * 0.70), w * 0.62);' // watercolour: the paper shines through
        : 'vec3 k = uCol * v.r + uCol2 * v.g; k = k * 1.95 / (1.0 + k); c += k * (1.0 - c * vec3(0.75, 0.85, 1.0));'; // sunset: a warm haze
    mPaint = mat(DEPTH + AIR + 'uniform sampler2D tMap, tBloom, tSoft; uniform vec3 uPulse; uniform float uBloom, uFocus, uTime;\n' +
      'float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n' +
      'void main(){ vec3 c = texelFetch(tMap, ivec2(gl_FragCoord.xy), 0).rgb; vec2 e = vUv - 0.5; float was = dot(c, vec3(1.0));\n' +
      ' if (uAirOn > 0.0) { vec3 v = airAt(dist(vUv)) * uAirOn; c *= 1.0 + uPool * v.b * (1.0 - c); if (v.r + v.g > 0.002) { ' + COAT + ' } }\n' +
      ' if (uFocus > 0.002) { float z = dist(vUv), s = dist(vec2(0.5, 0.52)); float away = smoothstep(0.12, 0.6, abs(z - s) / max(min(z, s), 0.5));\n' +
      '  float k = max(away, smoothstep(0.65, 1.0, uFocus)); c = mix(c, texture2D(tSoft, vUv).rgb, k * smoothstep(0.0, 0.6, uFocus)); c *= 1.0 - uFocus * (0.05 + 0.12 * k); }\n' +
      ' if (uBloom > 0.0) c += clamp(texture2D(tBloom, vUv).rgb * uBloom, 0.0, 1.0) * (1.0 - c);\n' +
      ' vec2 b = abs(e) * 2.0; float edge = 1.0 - (1.0 - pow(b.x, 7.0)) * (1.0 - pow(b.y, 7.0)); c = 1.0 - (1.0 - clamp(c, 0.0, 1.0)) * (1.0 - clamp(uPulse * edge, 0.0, 1.0));\n' +
      ' if (abs(dot(c, vec3(1.0)) - was) > 0.001) c += (hash(gl_FragCoord.xy + uTime) - 0.5) / 255.0;\n' + // soft light over flat colour must not show steps
      ' gl_FragColor = vec4(c, 1.0); }',
      { tVol: airU.tVol, uVolSize: airU.uVolSize, uCol: airU.uCol, uCol2: airU.uCol2, uAirOn: airU.uAirOn, uPool: airU.uPool, tDepth: dep, uNearFar: nf, uProj: pr, tMap: { value: null }, tBloom: { value: bloom[0].texture }, tSoft: { value: white },
        uPulse: mFinal.uniforms.uPulse, uBloom: { value: 0.16 }, uFocus: mFinal.uniforms.uFocus, uTime: mFinal.uniforms.uTime });
    // a target that three.js treats like the screen: tone mapping, colour space and blending are what they are there
    paint = new T.WebGLRenderTarget(4, 4, { type: T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, samples: Math.min(samples || 0, touch ? 2 : 4), stencilBuffer: false });
    paint.isXRRenderTarget = true; paint.texture.colorSpace = T.SRGBColorSpace; paint.texture.internalFormat = 'RGBA8'; paint.texture.generateMipmaps = false; paint.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    for (i = 0; i < 2; i++) vol.push(target(T.RGBAFormat, T.NearestFilter)); depths = dep; fogWas = new T.Color(); backWas = new T.Color();

    quad = new T.Mesh(new T.PlaneGeometry(2, 2), mFinal); quad.frustumCulled = false;
    postScene = new T.Scene(); postScene.matrixWorldAutoUpdate = false; postScene.add(quad);
    postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); postCam.matrixWorldAutoUpdate = false;

    // real check: some drivers advertise the extension but cannot draw to it
    var old = R.getRenderTarget(), ok = true, list = [main, bloom[0], ao[0], vol[0], paint];
    for (i = 0; i < list.length; i++) { R.setRenderTarget(list[i]); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) ok = false; }
    R.setRenderTarget(old);
    return ok;
  }

  function half(v) { return Math.max(1, Math.ceil(v / 2)); }
  function allocate(w, h) {
    if (w === W && h === H) return;
    W = w; H = h;
    (painted ? paint : main).setSize(w, h);
    var a = half(w), b = half(h), i;
    i = touch ? 3 : 2; vol[0].setSize(Math.ceil(w / i), Math.ceil(h / i)); vol[1].setSize(vol[0].width, vol[0].height); mFinal.uniforms.uVolSize.value.set(vol[0].width, vol[0].height);
    if (!painted) ao[0].setSize(a, b); if (!painted) ao[1].setSize(a, b); mFinal.uniforms.uAOSize.value.set(a, b);
    for (i = 0; i < LEVELS; i++) { bloom[i].setSize(a, b); if (i < 3) soft[i].setSize(a, b); a = half(a); b = half(b); }
  }

  function pass(m, to, from) {
    if (from) { m.uniforms.tMap.value = from.texture; m.uniforms.uTexel.value.set(1 / from.width, 1 / from.height); }
    quad.material = m; R.setRenderTarget(to); R.render(postScene, postCam);
  }

  // materials that skip tone mapping (candle flames) are lifted so they still read as light after the shared ACES
  function visit(o) {
    var m = o.material; if (!m) return;
    if (Array.isArray(m)) { for (var i = 0; i < m.length; i++) note(m[i]); } else note(m);
  }
  function note(m) { if (m.toneMapped === false && m.color && glow.indexOf(m) < 0) { glow.push(m); glowSave.push(new T.Color()); } }

  function render(dt) {
    var step = dt === undefined ? 1e3 : Math.min(dt, 0.1), i;
    time += Math.min(step, 0.1); if (window.Shafts) Shafts.tick(time);
    focus += (focusTo - focus) * (1 - Math.exp(-step * 7)); if (Math.abs(focusTo - focus) < 0.002) focus = focusTo;
    if (pulseAge < pulseDur && dt !== undefined) pulseAge += step;
    if (!quality || !supported) { R.render(S, C); return; }
    if (painted) return renderPaint(dt);

    var oldT = R.getRenderTarget(), oldClear = R.autoClear, oldInfo = R.info.autoReset, oldShadow = R.shadowMap.autoUpdate;
    R.getDrawingBufferSize(size); allocate(size.x, size.y);
    if (--scanIn < 0) { scanIn = 180; S.traverse(visit); }
    R.info.autoReset = false; R.info.reset();
    try {
      for (i = 0; i < glow.length; i++) { glowSave[i].copy(glow[i].color); glow[i].color.multiplyScalar(FLAME_BOOST); }
      try { R.setRenderTarget(main); R.autoClear = true; R.render(S, C); }
      finally { for (i = 0; i < glow.length; i++) glow[i].color.copy(glowSave[i]); }
      R.autoClear = false; R.shadowMap.autoUpdate = false;

      depths.value = main.depthTexture;
      var u = mFinal.uniforms, p = C.projectionMatrix.elements, useAO = quality > 1;
      u.uNearFar.value.set(C.near, C.far); u.uProj.value.set(1 / p[0], 1 / p[5]);
      if (useAO) {
        mAO.uniforms.uTexel.value.set(1 / ao[0].width, 1 / ao[0].height); pass(mAO, ao[0]);
        pass2(ao[1], ao[0], 1 / ao[0].width, 0); pass2(ao[0], ao[1], 0, 1 / ao[0].height);
      }
      air();
      mPre.uniforms.uThreshold.value = 1.1; mPre.uniforms.uKnee.value = 0.35; pass(mPre, bloom[0], main);
      for (i = 1; i < LEVELS; i++) pass(mDown, bloom[i], bloom[i - 1]);
      for (i = LEVELS - 1; i > 0; i--) pass(mUp, bloom[i - 1], bloom[i]);
      if (focus > 0.002) {
        pass(mDown, soft[0], main); pass(mDown, soft[1], soft[0]); pass(mDown, soft[2], soft[1]);
        mUp.blending = T.NoBlending; pass(mUp, soft[1], soft[2]); mUp.blending = T.CustomBlending;
      }
      u.tSoft.value = focus > 0.002 ? soft[1].texture : white;
      u.tAO.value = useAO ? ao[0].texture : white; u.uUseAO.value = useAO ? 1 : 0;
      u.uExposure.value = R.toneMappingExposure; u.uFocus.value = focus; u.uTime.value = Math.floor(time * 24) % 61 * 3.17; u.uAspect.value = W / H;
      flash(dt);
      pass(mFinal, oldT);
    } finally {
      R.setRenderTarget(oldT); R.autoClear = oldClear; R.info.autoReset = oldInfo; R.shadowMap.autoUpdate = oldShadow;
    }
  }
  function flash(dt) {
    var q = pulseAge < pulseDur ? pulseAge / pulseDur : 1, env = Math.min(1, q * 9 + (dt === undefined ? 1 : 0)) * (1 - q) * (1 - q) * pulseAmt;
    mFinal.uniforms.uPulse.value.set(pulseCol.r * env, pulseCol.g * env, pulseCol.b * env);
  }
  // the light in the air, small and softened; needs the depth of the picture just drawn
  function air() {
    var u = mFinal.uniforms; volOn = !!window.Shafts && Shafts.mode > 1 && FX.air > 0; u.uAirOn.value = volOn ? FX.air : 0; u.tVol.value = volOn ? vol[0].texture : white; if (!volOn) return;
    var d = mVol.defines, n = touch ? 12 : quality > 1 ? 24 : 16, sh = !!(Shafts.sunny && window.Light && Light.on && Light.map); if (d.STEPS !== n || !!d.SHADOWS !== sh) { d.STEPS = n; if (sh) d.SHADOWS = 1; else delete d.SHADOWS; mVol.needsUpdate = true; }
    mVol.uniforms.uTurn.value.setFromMatrix4(C.matrixWorld); mVol.uniforms.uEye.value.setFromMatrixPosition(C.matrixWorld); u.uPool.value = Shafts.U.uSide.value.z; pass(mVol, vol[0]);
    for (var i = 0; i < 2; i++) { mVolBlur.uniforms.tMap.value = vol[i].texture; mVolBlur.uniforms.uTexel.value.set(i ? 0 : 1 / vol[0].width, i ? 1 / vol[0].height : 0); pass(mVolBlur, vol[1 - i]); }
  }
  // three.js turns the colours of fog and sky into those of the screen only when it draws on the screen itself
  function asScreen(c, was, on) { if (!c || !c.isColor) return; if (on) { was.copy(c); c.getRGB(rgb, T.SRGBColorSpace); c.setRGB(rgb.r, rgb.g, rgb.b, T.LinearSRGBColorSpace); } else c.copy(was); }
  var rgb = {};
  function renderPaint(dt) {
    var oldT = R.getRenderTarget(), oldClear = R.autoClear, oldInfo = R.info.autoReset, i, u = mPaint.uniforms, p = C.projectionMatrix.elements;
    R.getDrawingBufferSize(size); allocate(size.x, size.y); if (--scanIn < 0) { scanIn = 180; over = []; S.traverse(function (o) { if (o.userData.over) over.push(o); }); }
    var seen = over.map(function (o) { var v = o.visible; o.visible = false; return v; });
    R.info.autoReset = false; R.info.reset();
    try {
      asScreen(S.fog && S.fog.color, fogWas, true); asScreen(S.background, backWas, true);
      try { R.setRenderTarget(paint); R.autoClear = true; R.render(S, C); } finally { asScreen(S.fog && S.fog.color, fogWas, false); asScreen(S.background, backWas, false); }
      R.autoClear = false; depths.value = paint.depthTexture; u.uNearFar.value.set(C.near, C.far); u.uProj.value.set(1 / p[0], 1 / p[5]);
      air(); u.uBloom.value = 0.16 * FX.glow;
      if (FX.glow > 0) { mPre.uniforms.uThreshold.value = 0.9; mPre.uniforms.uKnee.value = 0.1; pass(mPre, bloom[0], paint); for (i = 1; i < 4; i++) pass(mDown, bloom[i], bloom[i - 1]); for (i = 3; i > 0; i--) pass(mUp, bloom[i - 1], bloom[i]); }
      if (focus > 0.002) { pass(mDown, soft[0], paint); pass(mDown, soft[1], soft[0]); pass(mDown, soft[2], soft[1]); mUp.blending = T.NoBlending; pass(mUp, soft[1], soft[2]); mUp.blending = T.CustomBlending; }
      u.tSoft.value = focus > 0.002 ? soft[1].texture : white; u.tMap.value = paint.texture; u.uFocus.value = focus; u.uTime.value = Math.floor(time * 24) % 61 * 3.17; flash(dt); pass(mPaint, oldT);
      over.forEach(function (o, i) { o.visible = seen[i]; if (seen[i]) R.render(o, C); }); // the paper around a watercolour lies on top of everything
    } finally {
      over.forEach(function (o, i) { o.visible = seen[i]; }); R.setRenderTarget(oldT); R.autoClear = oldClear; R.info.autoReset = oldInfo;
    }
  }
  function pass2(to, from, x, y) { mAOBlur.uniforms.tMap.value = from.texture; mAOBlur.uniforms.uTexel.value.set(x, y); pass(mAOBlur, to); }
  var pulseCol = { r: 0, g: 0, b: 0 };

  function free() { if (main && W) { [main, paint].concat(bloom, soft, ao, vol).forEach(function (t) { t.dispose(); }); W = H = 0; } } // hand the memory back

  window.FX = {
    init: function (renderer, scene, camera, opts) {
      R = renderer; S = scene; C = camera; touch = !!(opts && opts.touch); supported = false;
      try {
        supported = !!R.capabilities.isWebGL2 && (R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float')) && build();
      } catch (e) { console.warn('FX off:', e); supported = false; }
      quality = !supported || touch ? 0 : 2;
      return supported;
    },
    resize: function () { if (supported && quality) { R.getDrawingBufferSize(size); allocate(size.x, size.y); } }, // w, h, pixelRatio are read from the renderer
    render: render,
    air: .7, glow: 1, // how much light in the air (every look) and how much glow (painted looks); 0 = none
    setQuality: function (q, forPaint) { // forPaint: the way of the painted looks
      if (supported && !!forPaint !== painted) { free(); painted = !!forPaint; scanIn = 0; }
      quality = supported ? Math.max(0, Math.min(2, q | 0)) : 0;
      if (!quality) free();
      return quality;
    },
    setFocus: function (a) { focusTo = Math.max(0, Math.min(1, +a || 0)); },
    pulse: function (kind, strength) {
      var k = KINDS && KINDS[kind] || KINDS && KINDS.gold; if (!k) return;
      pulseCol.r = k.c.r; pulseCol.g = k.c.g; pulseCol.b = k.c.b;
      pulseAmt = 0.24 * Math.max(0, Math.min(1.5, strength === undefined ? 1 : strength)); pulseDur = k.d; pulseAge = 0;
    },
    get quality() { return quality; }, get supported() { return supported; }
  };
})();
