/* Dragon Tidy – post-processing. See FX at the bottom for the public API.
   scene (linear HDR, MSAA) -> [AO] -> bloom chain -> one composite (ACES, grade, vignette, dither, sRGB). */
(function () {
  'use strict';
  var T = window.THREE;
  var LEVELS = 5, FLAME_BOOST = 2.6;
  var R, S, C, touch = false, supported = false, quality = 1;
  var W = 0, H = 0, time = 0;
  var main = null, bloom = [], soft = [], ao = [], quad, postScene, postCam;
  var mPre, mDown, mUp, mAO, mAOBlur, mFinal, white;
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
      ' vec2 rad = min(uRadius / z / uProj * 0.5, vec2(0.09)); float occ = 0.0, r2 = uRadius * uRadius;\n' +
      ' for (int i = 0; i < 10; i++) { float t = (float(i) + 0.5) / 10.0; float g = a + float(i) * 2.39996;\n' +
      '  vec3 v = pos(vUv + vec2(cos(g), sin(g)) * rad * t) - p; float vv = dot(v, v); float f = max(1.0 - vv / r2, 0.0);\n' +
      '  occ += f * f * max(dot(v, n) - 0.012 - 0.0025 * z, 0.0) / sqrt(vv + 1e-4); }\n' +
      ' float o = 1.0 - clamp(occ / 10.0 * 4.2, 0.0, 1.0);\n' +
      ' gl_FragColor = vec4(mix(o, 1.0, smoothstep(14.0, 30.0, z)), z, 0.0, 1.0); }',
      { tDepth: dep, uNearFar: nf, uProj: pr, uTexel: { value: new V2() }, uRadius: { value: 0.42 } });
    mAOBlur = mat('uniform sampler2D tMap; uniform vec2 uTexel; void main(){ vec2 c = texture2D(tMap, vUv).rg; float s = c.r, w = 1.0;\n' +
      ' for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 t = texture2D(tMap, vUv + uTexel * float(i)).rg;\n' +
      '  float k = max(0.0, 1.0 - abs(t.g - c.g) / (0.05 + 0.03 * c.g)) * (1.0 - abs(float(i)) * 0.2); s += t.r * k; w += k; }\n' +
      ' gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }', { tMap: { value: null }, uTexel: { value: new V2() } });

    mFinal = mat(DEPTH + 'uniform sampler2D tMap, tBloom, tSoft, tAO; uniform vec2 uAOSize; uniform vec3 uPulse;\n' +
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
      { tDepth: dep, uNearFar: nf, uProj: pr, tMap: { value: main.texture }, tBloom: { value: bloom[0].texture }, tSoft: { value: white }, tAO: { value: white }, uAOSize: { value: new V2(1, 1) },
        uPulse: { value: new T.Vector3() }, uExposure: { value: 1 }, uBloom: { value: 0.11 }, uFocus: { value: 0 }, uUseAO: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 } });

    quad = new T.Mesh(new T.PlaneGeometry(2, 2), mFinal); quad.frustumCulled = false;
    postScene = new T.Scene(); postScene.matrixWorldAutoUpdate = false; postScene.add(quad);
    postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); postCam.matrixWorldAutoUpdate = false;

    // real check: some drivers advertise the extension but cannot draw to it
    var old = R.getRenderTarget(), ok = true, list = [main, bloom[0], ao[0]];
    for (i = 0; i < list.length; i++) { R.setRenderTarget(list[i]); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) ok = false; }
    R.setRenderTarget(old);
    return ok;
  }

  function half(v) { return Math.max(1, Math.ceil(v / 2)); }
  function allocate(w, h) {
    if (w === W && h === H) return;
    W = w; H = h;
    main.setSize(w, h);
    var a = half(w), b = half(h), i;
    ao[0].setSize(a, b); ao[1].setSize(a, b); mFinal.uniforms.uAOSize.value.set(a, b);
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
    time += Math.min(step, 0.1);
    focus += (focusTo - focus) * (1 - Math.exp(-step * 7)); if (Math.abs(focusTo - focus) < 0.002) focus = focusTo;
    if (pulseAge < pulseDur && dt !== undefined) pulseAge += step;
    if (!quality || !supported) { R.render(S, C); return; }

    var oldT = R.getRenderTarget(), oldClear = R.autoClear, oldInfo = R.info.autoReset, oldShadow = R.shadowMap.autoUpdate;
    R.getDrawingBufferSize(size); allocate(size.x, size.y);
    if (--scanIn < 0) { scanIn = 180; S.traverse(visit); }
    R.info.autoReset = false; R.info.reset();
    try {
      for (i = 0; i < glow.length; i++) { glowSave[i].copy(glow[i].color); glow[i].color.multiplyScalar(FLAME_BOOST); }
      try { R.setRenderTarget(main); R.autoClear = true; R.render(S, C); }
      finally { for (i = 0; i < glow.length; i++) glow[i].color.copy(glowSave[i]); }
      R.autoClear = false; R.shadowMap.autoUpdate = false;

      var u = mFinal.uniforms, p = C.projectionMatrix.elements, useAO = quality > 1;
      u.uNearFar.value.set(C.near, C.far); u.uProj.value.set(1 / p[0], 1 / p[5]);
      if (useAO) {
        mAO.uniforms.uTexel.value.set(1 / ao[0].width, 1 / ao[0].height); pass(mAO, ao[0]);
        pass2(ao[1], ao[0], 1 / ao[0].width, 0); pass2(ao[0], ao[1], 0, 1 / ao[0].height);
      }
      pass(mPre, bloom[0], main);
      for (i = 1; i < LEVELS; i++) pass(mDown, bloom[i], bloom[i - 1]);
      for (i = LEVELS - 1; i > 0; i--) pass(mUp, bloom[i - 1], bloom[i]);
      if (focus > 0.002) {
        pass(mDown, soft[0], main); pass(mDown, soft[1], soft[0]); pass(mDown, soft[2], soft[1]);
        mUp.blending = T.NoBlending; pass(mUp, soft[1], soft[2]); mUp.blending = T.CustomBlending;
      }
      u.tSoft.value = focus > 0.002 ? soft[1].texture : white;
      u.tAO.value = useAO ? ao[0].texture : white; u.uUseAO.value = useAO ? 1 : 0;
      u.uExposure.value = R.toneMappingExposure; u.uFocus.value = focus; u.uTime.value = Math.floor(time * 24) % 61 * 3.17; u.uAspect.value = W / H;
      var q = pulseAge < pulseDur ? pulseAge / pulseDur : 1, env = Math.min(1, q * 9 + (dt === undefined ? 1 : 0)) * (1 - q) * (1 - q) * pulseAmt;
      u.uPulse.value.set(pulseCol.r * env, pulseCol.g * env, pulseCol.b * env);
      pass(mFinal, oldT);
    } finally {
      R.setRenderTarget(oldT); R.autoClear = oldClear; R.info.autoReset = oldInfo; R.shadowMap.autoUpdate = oldShadow;
    }
  }
  function pass2(to, from, x, y) { mAOBlur.uniforms.tMap.value = from.texture; mAOBlur.uniforms.uTexel.value.set(x, y); pass(mAOBlur, to); }
  var pulseCol = { r: 0, g: 0, b: 0 };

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
    setQuality: function (q) {
      quality = supported ? Math.max(0, Math.min(2, q | 0)) : 0;
      if (!quality && main && W) { // hand the memory back
        main.dispose(); bloom.concat(soft, ao).forEach(function (t) { t.dispose(); }); W = H = 0;
      }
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
