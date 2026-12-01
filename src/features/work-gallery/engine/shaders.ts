/**
 * Shaders ported 1:1 from the reference study
 * (research/inspiration/04-michaelgatt/analysis.md + docs/06-WORK-GALLERY-3D.md).
 *
 * Do not add fog here: the reference declares fog uniforms but never uses them
 * in the fragment shader, so adding it would change the look.
 */
export const galleryVertexShader = /* glsl */ `
uniform float uCurveAmountX;
uniform float uCurveAmountY;
uniform float uImageWidth;
uniform float uImageHeight;
uniform float uSizeFactorX;
uniform float uSizeFactorY;
uniform float uTiltAngle;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 pos = position;

  float percentageX = (abs(pos.x) / (uImageWidth * 0.5)) * 1000.0;
  float percentageY = (abs(pos.y) / (uImageHeight * 0.5)) * 1000.0;
  pos.z += uCurveAmountX * pow(percentageX, 2.0) * 0.003 * uSizeFactorX;
  pos.z += uCurveAmountY * pow(percentageY, 2.0) * 0.003 * uSizeFactorY;

  pos.z += pos.y * tan(uTiltAngle);

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;
}
`

export const galleryFragmentShader = /* glsl */ `
uniform sampler2D uTexture;
uniform float uOpacity;
uniform float uWarpProgress;
uniform float uHighlight;

varying vec2 vUv;

// Print-style crop marks: short L-shaped ticks in the four corners of the
// card. They only fade in on the hovered project, so the rest of the field
// stays untouched instead of dimming away.
float segment(float value, float target, float halfWidth) {
  return 1.0 - smoothstep(halfWidth * 0.6, halfWidth, abs(value - target));
}

float span(float value, float from, float to) {
  return smoothstep(from, from + 0.004, value) * (1.0 - smoothstep(to - 0.004, to, value));
}

float cropMarks(vec2 uv) {
  float inset = 0.022;
  float len = 0.075;
  float halfWidth = 0.0022;
  float lo = inset;
  float hi = 1.0 - inset;

  float marks = 0.0;
  // horizontal ticks (top + bottom pairs)
  marks += segment(uv.y, lo, halfWidth) * (span(uv.x, lo, lo + len) + span(uv.x, hi - len, hi));
  marks += segment(uv.y, hi, halfWidth) * (span(uv.x, lo, lo + len) + span(uv.x, hi - len, hi));
  // vertical ticks (left + right pairs)
  marks += segment(uv.x, lo, halfWidth) * (span(uv.y, lo, lo + len) + span(uv.y, hi - len, hi));
  marks += segment(uv.x, hi, halfWidth) * (span(uv.y, lo, lo + len) + span(uv.y, hi - len, hi));

  return clamp(marks, 0.0, 1.0);
}

void main() {
  vec2 centeredUV = vUv - 0.5;

  float x = smoothstep(0.0, 1.0, (uWarpProgress * 2.0 + abs(centeredUV.y) * 2.0 - 1.0));

  vec2 warpedUV = mix(vUv, centeredUV * (1.0 - x) + 0.5, x);

  vec4 texColor = texture2D(uTexture, warpedUV);

  float warpOpacity = mix(1.0, 0.0, x);

  texColor.a *= uOpacity * warpOpacity;

  // Hovered card gets a small lift in exposure plus the crop marks, so it
  // reads as "selected" without touching the other projects.
  texColor.rgb *= mix(1.0, 1.06, uHighlight);
  float marks = cropMarks(vUv) * uHighlight * warpOpacity;
  texColor.rgb = mix(texColor.rgb, vec3(0.96, 0.94, 0.90), marks * 0.9);

  gl_FragColor = texColor;
}
`
