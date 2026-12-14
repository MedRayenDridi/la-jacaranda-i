/* Ambient occlusion for the site maquette: the scene is rendered to a half-float target, SSAO darkens the
   creases (under cornices, window reveals, pilaster sides, pergola slats), then one pass applies the AO and the
   sRGB output (three r147 already tone-maps into render targets). Desktop / WebGL2 only. */
(function () {
  window.makeAO = function (R, scene, cam) {
    const T = THREE; if (!R.capabilities.isWebGL2 || !T.SSAOPass) return null;
    const size = new T.Vector2(); R.getDrawingBufferSize(size);
    const ssao = new T.SSAOPass(scene, cam, size.x, size.y);
    ssao.kernelRadius = 1.1; ssao.minDistance = .000025; ssao.maxDistance = .0016;
    ssao.output = T.SSAOPass.OUTPUT.Blur;
    ssao.beautyRenderTarget.dispose();
    // depth + stencil renderbuffer = 24-bit depth (a plain depth buffer is 16-bit here and z-fights at 1.5 km)
    const beauty = new T.WebGLRenderTarget(size.x, size.y, { type: T.HalfFloatType, stencilBuffer: true }); beauty.samples = 4;
    ssao.beautyRenderTarget = beauty;
    const sink = new T.WebGLRenderTarget(1, 1);
    const mat = new T.ShaderMaterial({
      uniforms: { tBeauty: { value: beauty.texture }, tAO: { value: ssao.blurRenderTarget.texture }, tDepth: { value: ssao.normalRenderTarget.depthTexture }, near: { value: .1 }, far: { value: 1500 }, exposure: { value: 1 }, strength: { value: .9 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `uniform sampler2D tBeauty, tAO, tDepth; uniform float exposure, strength, near, far; varying vec2 vUv;
        vec3 fit(vec3 v){ vec3 a = v * (v + .0245786) - .000090537; vec3 b = v * (.983729 * v + .4329510) + .238081; return a / b; }
        vec3 aces(vec3 c){ const mat3 I = mat3(vec3(.59719,.07600,.02840), vec3(.35458,.90834,.13383), vec3(.04823,.01566,.83777));
          const mat3 O = mat3(vec3(1.60475,-.10208,-.00327), vec3(-.53108,1.10813,-.07276), vec3(-.07367,-.00605,1.07602));
          c *= exposure / .6; return clamp(O * fit(I * c), 0., 1.); }
        vec3 srgb(vec3 c){ return mix(pow(c, vec3(.41666)) * 1.055 - .055, c * 12.92, vec3(lessThanEqual(c, vec3(.0031308)))); }
        void main(){ vec3 c = texture2D(tBeauty, vUv).rgb; float ao = texture2D(tAO, vUv).r; float d = texture2D(tDepth, vUv).x; float vz = (near * far) / ((far - near) * d - far); ao = mix(ao, 1., smoothstep(140., 260., -vz));
          c *= mix(1., ao * ao, strength); gl_FragColor = vec4(srgb(clamp(c, 0., 1.)), 1.); }`,
      depthTest: false, depthWrite: false
    });
    const quad = new T.FullScreenQuad(mat);
    const api = {
      strength: .9,
      render() {
        R.getDrawingBufferSize(size);
        if (size.x !== beauty.width || size.y !== beauty.height) { ssao.setSize(size.x, size.y); beauty.setSize(size.x, size.y); }
        const u = ssao.ssaoMaterial.uniforms; u.cameraNear.value = cam.near; u.cameraFar.value = cam.far;
        u.cameraProjectionMatrix.value.copy(cam.projectionMatrix); u.cameraInverseProjectionMatrix.value.copy(cam.projectionMatrixInverse);
        ssao.render(R, sink);
        mat.uniforms.exposure.value = R.toneMappingExposure; mat.uniforms.near.value = cam.near; mat.uniforms.far.value = cam.far; mat.uniforms.strength.value = api.strength;
        R.setRenderTarget(null); quad.render(R);
      },
      dispose() { ssao.dispose(); beauty.dispose(); sink.dispose(); mat.dispose(); quad.dispose(); }
    };
    return api;
  };
})();
