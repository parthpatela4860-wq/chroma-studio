import {
  COLOR_BANDS,
  type EditorAdjustments,
  type ExportFormat,
  type TransformState,
} from '../types/editor';

const VERTEX_SHADER = `#version 300 es
in vec2 a_position;
in vec2 a_texCoord;
out vec2 v_texCoord;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  v_texCoord = a_texCoord;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D u_image;
uniform vec4 u_crop;       // x, y, width, height in [0, 1] top-down
uniform float u_rotation;  // 0, 1, 2, 3 (x90 deg CW)
uniform vec2 u_flip;       // flipH, flipV (0 or 1)
uniform float u_bypass;    // 1.0 = show original (still applies transform/crop)

// Basic Light (-1 to 1)
uniform float u_exposure;
uniform float u_brightness;
uniform float u_contrast;
uniform float u_highlights;
uniform float u_shadows;
uniform float u_whites;
uniform float u_blacks;

// Basic Color (-1 to 1)
uniform float u_temperature;
uniform float u_tint;
uniform float u_vibrance;
uniform float u_saturation;

// 8-band HSL Color Mixer: vec3(hue, saturation, luminance) in [-1, 1]
uniform vec3 u_mixer[8];
uniform float u_bandCenters[8];
uniform float u_bandRadii[8];

in vec2 v_texCoord;
out vec4 outColor;

vec3 rgb2hsl(vec3 c) {
  float maxC = max(max(c.r, c.g), c.b);
  float minC = min(min(c.r, c.g), c.b);
  float l = (maxC + minC) * 0.5;
  float s = 0.0;
  float h = 0.0;

  if (maxC != minC) {
    float d = maxC - minC;
    s = l > 0.5 ? d / (2.0 - maxC - minC) : d / (maxC + minC);
    if (maxC == c.r) {
      h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
    } else if (maxC == c.g) {
      h = (c.b - c.r) / d + 2.0;
    } else {
      h = (c.r - c.g) / d + 4.0;
    }
    h *= 60.0;
  }
  return vec3(h, s, l);
}

float hue2rgb(float p, float q, float t) {
  if (t < 0.0) t += 1.0;
  if (t > 1.0) t -= 1.0;
  if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
  if (t < 0.5) return q;
  if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
  return p;
}

vec3 hsl2rgb(vec3 hsl) {
  float h = mod(hsl.x, 360.0) / 360.0;
  if (h < 0.0) h += 1.0;
  float s = clamp(hsl.y, 0.0, 1.0);
  float l = clamp(hsl.z, 0.0, 1.0);

  if (s == 0.0) {
    return vec3(l);
  }
  float q = l < 0.5 ? l * (1.0 + s) : l + s - l * s;
  float p = 2.0 * l - q;
  return vec3(
    hue2rgb(p, q, h + 1.0 / 3.0),
    hue2rgb(p, q, h),
    hue2rgb(p, q, h - 1.0 / 3.0)
  );
}

float getLuminance(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

void main() {
  // v_texCoord is top-down (0,0 top-left, 1,1 bottom-right)
  vec2 uv = u_crop.xy + v_texCoord * u_crop.zw;

  if (u_flip.x > 0.5) uv.x = 1.0 - uv.x;
  if (u_flip.y > 0.5) uv.y = 1.0 - uv.y;

  vec2 texUV = uv;
  if (u_rotation > 0.5 && u_rotation < 1.5) {
    texUV = vec2(uv.y, 1.0 - uv.x);
  } else if (u_rotation >= 1.5 && u_rotation < 2.5) {
    texUV = vec2(1.0 - uv.x, 1.0 - uv.y);
  } else if (u_rotation >= 2.5) {
    texUV = vec2(1.0 - uv.y, uv.x);
  }

  vec4 sampled = texture(u_image, clamp(texUV, 0.0, 1.0));
  vec3 rgb = sampled.rgb;

  if (u_bypass > 0.5) {
    outColor = vec4(rgb, sampled.a);
    return;
  }

  // 1. White Balance: Temperature & Tint (luminance-preserving)
  if (abs(u_temperature) > 0.001 || abs(u_tint) > 0.001) {
    float origLum = getLuminance(rgb);
    rgb.r += u_temperature * 0.14 + u_tint * 0.06;
    rgb.g -= u_tint * 0.12;
    rgb.b -= u_temperature * 0.14 - u_tint * 0.06;
    rgb = max(rgb, 0.0);
    float newLum = getLuminance(rgb);
    if (newLum > 0.0001) {
      rgb *= mix(1.0, origLum / newLum, 0.65);
    }
    rgb = clamp(rgb, 0.0, 1.0);
  }

  // 2. Exposure (stops) with smooth highlight rolloff
  if (abs(u_exposure) > 0.001) {
    float mult = pow(2.0, u_exposure * 1.8);
    rgb = rgb * mult;
    // Soft rolloff above 0.85 to preserve highlight detail
    vec3 over = max(rgb - 0.85, 0.0);
    rgb = min(rgb, 0.85) + over / (1.0 + over * 1.5);
    rgb = clamp(rgb, 0.0, 1.0);
  }

  // 3. Brightness (midtone gamma lift/drop)
  if (abs(u_brightness) > 0.001) {
    float gamma = pow(2.0, -u_brightness * 0.55);
    rgb = pow(clamp(rgb, 0.0, 1.0), vec3(gamma));
  }

  // 4. Blacks & Whites (independent extreme tonal anchors)
  float lum = getLuminance(rgb);

  if (abs(u_blacks) > 0.001) {
    // Strictly targets darkest tones (lum < 0.36)
    float blackWeight = pow(1.0 - smoothstep(0.0, 0.36, lum), 1.6);
    if (u_blacks < 0.0) {
      // Crush darkest tones toward 0 without shifting midtones
      float crush = 1.0 + u_blacks * 0.85 * blackWeight;
      rgb *= max(crush, 0.0);
      rgb = max(rgb + u_blacks * 0.08 * blackWeight, 0.0);
    } else {
      // Lift shadow floor smoothly
      rgb += (1.0 - rgb) * (u_blacks * 0.24 * blackWeight);
    }
    rgb = clamp(rgb, 0.0, 1.0);
    lum = getLuminance(rgb);
  }

  if (abs(u_whites) > 0.001) {
    // Strictly targets brightest tones (lum > 0.62)
    float whiteWeight = pow(smoothstep(0.62, 1.0, lum), 1.35);
    if (u_whites > 0.0) {
      rgb += (1.0 - rgb) * (u_whites * 0.65 * whiteWeight);
    } else {
      rgb += u_whites * 0.28 * whiteWeight;
    }
    rgb = clamp(rgb, 0.0, 1.0);
    lum = getLuminance(rgb);
  }

  // 5. Shadows & Highlights
  if (abs(u_shadows) > 0.001) {
    float shadowWeight = pow(1.0 - smoothstep(0.04, 0.62, lum), 1.25);
    if (u_shadows > 0.0) {
      rgb += (1.0 - rgb) * (u_shadows * 0.42 * shadowWeight);
    } else {
      rgb *= 1.0 + u_shadows * 0.48 * shadowWeight;
    }
    rgb = clamp(rgb, 0.0, 1.0);
    lum = getLuminance(rgb);
  }

  if (abs(u_highlights) > 0.001) {
    float highlightWeight = pow(smoothstep(0.38, 0.96, lum), 1.25);
    if (u_highlights < 0.0) {
      // Recover highlights
      rgb *= 1.0 + u_highlights * 0.42 * highlightWeight;
    } else {
      rgb += (1.0 - rgb) * (u_highlights * 0.42 * highlightWeight);
    }
    rgb = clamp(rgb, 0.0, 1.0);
  }

  // 6. Contrast (smooth S-curve around 0.5)
  if (abs(u_contrast) > 0.001) {
    float c = u_contrast;
    if (c > 0.0) {
      vec3 sCurve = rgb * rgb * (3.0 - 2.0 * rgb);
      rgb = mix(rgb, sCurve, c * 0.85);
      float factor = 1.0 + c * 0.45;
      rgb = (rgb - 0.5) * factor + 0.5;
    } else {
      float factor = 1.0 + c * 0.65;
      rgb = (rgb - 0.5) * factor + 0.5;
    }
    rgb = clamp(rgb, 0.0, 1.0);
  }

  // 7. 8-Band HSL Color Mixer
  vec3 hsl = rgb2hsl(rgb);
  float chromaGate = smoothstep(0.015, 0.11, hsl.y);
  if (chromaGate > 0.001) {
    float hueShift = 0.0;
    float satMult = 0.0;
    float lumShift = 0.0;

    for (int i = 0; i < 8; i++) {
      vec3 adj = u_mixer[i];
      if (abs(adj.x) > 0.001 || abs(adj.y) > 0.001 || abs(adj.z) > 0.001) {
        float dist = abs(mod(hsl.x - u_bandCenters[i] + 180.0, 360.0) - 180.0);
        float radius = u_bandRadii[i];
        if (dist < radius) {
          float w = 0.5 * (1.0 + cos(3.14159265 * (dist / radius)));
          w *= chromaGate;
          hueShift += adj.x * 36.0 * w;
          satMult += adj.y * w;
          lumShift += adj.z * 0.34 * w;
        }
      }
    }

    hsl.x = mod(hsl.x + hueShift + 360.0, 360.0);
    if (satMult >= 0.0) {
      hsl.y = clamp(hsl.y + (1.0 - hsl.y) * satMult * 0.75, 0.0, 1.0);
    } else {
      hsl.y = clamp(hsl.y * max(0.0, 1.0 + satMult), 0.0, 1.0);
    }
    // Preserve detail when shifting luminance
    float lumDamp = 1.0 - abs(2.0 * hsl.z - 1.0) * 0.35;
    hsl.z = clamp(hsl.z + lumShift * lumDamp, 0.0, 1.0);

    rgb = hsl2rgb(hsl);
  }

  // 8. Vibrance (boosts muted colors, protects skin tones & saturated colors)
  if (abs(u_vibrance) > 0.001) {
    float maxC = max(max(rgb.r, rgb.g), rgb.b);
    float minC = min(min(rgb.r, rgb.g), rgb.b);
    float sat = maxC - minC;
    float l = getLuminance(rgb);
    // Skin-tone protection around orange-red
    float skinProtect = 1.0 - 0.35 * smoothstep(0.0, 0.25, max(rgb.r - rgb.b, 0.0)) * (1.0 - smoothstep(0.15, 0.6, rgb.g - rgb.b));
    float amt = u_vibrance * (1.0 - sat) * 1.15 * skinProtect;
    rgb = mix(vec3(l), rgb, max(0.0, 1.0 + amt));
    rgb = clamp(rgb, 0.0, 1.0);
  }

  // 9. Global Saturation
  if (abs(u_saturation) > 0.001) {
    float l = getLuminance(rgb);
    rgb = mix(vec3(l), rgb, max(0.0, 1.0 + u_saturation));
    rgb = clamp(rgb, 0.0, 1.0);
  }

  outColor = vec4(rgb, sampled.a);
}
`;

export function getTransformedDimensions(
  sourceWidth: number,
  sourceHeight: number,
  transform: TransformState
): { width: number; height: number } {
  const isRotated90 = transform.rotation === 90 || transform.rotation === 270;
  const baseW = isRotated90 ? sourceHeight : sourceWidth;
  const baseH = isRotated90 ? sourceWidth : sourceHeight;
  return {
    width: Math.max(1, Math.round(baseW * transform.crop.width)),
    height: Math.max(1, Math.round(baseH * transform.crop.height)),
  };
}

export class WebGLImageProcessor {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private texture: WebGLTexture | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private sourceWidth = 0;
  private sourceHeight = 0;
  private maxTextureSize = 4096;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
      antialias: false,
    });
    if (!gl) {
      throw new Error('WebGL2 is not supported in this browser.');
    }
    this.gl = gl;
    this.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;

    const vs = this.compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = this.compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram();
    if (!program) throw new Error('Failed to create WebGL program.');
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program);
      throw new Error(`Shader link error: ${info}`);
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    this.program = program;
    gl.useProgram(program);

    // Fullscreen quad (top-down texCoord: (0,0) top-left, (1,1) bottom-right)
    const vertices = new Float32Array([
      -1, -1, 0, 1,
       1, -1, 1, 1,
      -1,  1, 0, 0,
       1,  1, 1, 0,
    ]);

    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'a_position');
    const texLoc = gl.getAttribLocation(program, 'a_texCoord');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(texLoc);
    gl.vertexAttribPointer(texLoc, 2, gl.FLOAT, false, 16, 8);
    gl.bindVertexArray(null);
    this.vao = vao;

    const uniformNames = [
      'u_image',
      'u_crop',
      'u_rotation',
      'u_flip',
      'u_bypass',
      'u_exposure',
      'u_brightness',
      'u_contrast',
      'u_highlights',
      'u_shadows',
      'u_whites',
      'u_blacks',
      'u_temperature',
      'u_tint',
      'u_vibrance',
      'u_saturation',
      'u_mixer',
      'u_bandCenters',
      'u_bandRadii',
    ];
    for (const name of uniformNames) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }

    // Upload static band centers & radii
    gl.uniform1fv(
      this.uniforms.u_bandCenters,
      new Float32Array(COLOR_BANDS.map((b) => b.centerHue))
    );
    gl.uniform1fv(
      this.uniforms.u_bandRadii,
      new Float32Array(COLOR_BANDS.map((b) => b.radius))
    );
  }

  private compileShader(type: number, source: string): WebGLShader {
    const shader = this.gl.createShader(type);
    if (!shader) throw new Error('Failed to create shader.');
    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);
    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
      const info = this.gl.getShaderInfoLog(shader);
      this.gl.deleteShader(shader);
      throw new Error(`Shader compile error: ${info}`);
    }
    return shader;
  }

  public setSource(source: TexImageSource, width: number, height: number): void {
    const gl = this.gl;
    if (this.texture) {
      gl.deleteTexture(this.texture);
      this.texture = null;
    }

    const texture = gl.createTexture();
    if (!texture) throw new Error('Failed to create WebGL texture.');
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

    this.texture = texture;
    this.sourceWidth = width;
    this.sourceHeight = height;
  }

  public getMaxTextureSize(): number {
    return this.maxTextureSize;
  }

  public render(
    adjustments: EditorAdjustments,
    options?: { bypass?: boolean; ignoreCrop?: boolean }
  ): void {
    if (!this.texture || this.sourceWidth === 0 || this.sourceHeight === 0) return;
    const gl = this.gl;
    const { transform, light, color, mixer } = adjustments;

    const effectiveTransform: TransformState = options?.ignoreCrop
      ? { ...transform, crop: { x: 0, y: 0, width: 1, height: 1 } }
      : transform;

    const outDims = getTransformedDimensions(
      this.sourceWidth,
      this.sourceHeight,
      effectiveTransform
    );

    if (this.canvas.width !== outDims.width || this.canvas.height !== outDims.height) {
      this.canvas.width = outDims.width;
      this.canvas.height = outDims.height;
    }

    gl.viewport(0, 0, outDims.width, outDims.height);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.uniform1i(this.uniforms.u_image, 0);

    const { crop } = effectiveTransform;
    gl.uniform4f(this.uniforms.u_crop, crop.x, crop.y, crop.width, crop.height);
    gl.uniform1f(this.uniforms.u_rotation, transform.rotation / 90);
    gl.uniform2f(this.uniforms.u_flip, transform.flipH ? 1 : 0, transform.flipV ? 1 : 0);
    gl.uniform1f(this.uniforms.u_bypass, options?.bypass ? 1 : 0);

    gl.uniform1f(this.uniforms.u_exposure, light.exposure / 100);
    gl.uniform1f(this.uniforms.u_brightness, light.brightness / 100);
    gl.uniform1f(this.uniforms.u_contrast, light.contrast / 100);
    gl.uniform1f(this.uniforms.u_highlights, light.highlights / 100);
    gl.uniform1f(this.uniforms.u_shadows, light.shadows / 100);
    gl.uniform1f(this.uniforms.u_whites, light.whites / 100);
    gl.uniform1f(this.uniforms.u_blacks, light.blacks / 100);

    gl.uniform1f(this.uniforms.u_temperature, color.temperature / 100);
    gl.uniform1f(this.uniforms.u_tint, color.tint / 100);
    gl.uniform1f(this.uniforms.u_vibrance, color.vibrance / 100);
    gl.uniform1f(this.uniforms.u_saturation, color.saturation / 100);

    const mixerArray = new Float32Array(24);
    COLOR_BANDS.forEach((band, idx) => {
      const b = mixer[band.id];
      mixerArray[idx * 3] = b.hue / 100;
      mixerArray[idx * 3 + 1] = b.saturation / 100;
      mixerArray[idx * 3 + 2] = b.luminance / 100;
    });
    gl.uniform3fv(this.uniforms.u_mixer, mixerArray);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }

  public dispose(): void {
    const gl = this.gl;
    if (this.texture) {
      gl.deleteTexture(this.texture);
      this.texture = null;
    }
    if (this.vao) {
      gl.deleteVertexArray(this.vao);
      this.vao = null;
    }
    gl.deleteProgram(this.program);
  }
}

/**
 * Downscales an image source to fit within maxDim for fast preview or thumbnailing.
 */
export function createScaledCanvas(
  source: HTMLImageElement | ImageBitmap,
  sourceWidth: number,
  sourceHeight: number,
  maxDim: number
): { canvas: HTMLCanvasElement; width: number; height: number } {
  const scale = Math.min(1, maxDim / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, width, height);
  }
  return { canvas, width, height };
}

/**
 * Exports the edited photo at target resolution using an offscreen WebGL2 processor.
 */
export async function exportEditedImage(
  source: HTMLImageElement | ImageBitmap,
  sourceWidth: number,
  sourceHeight: number,
  adjustments: EditorAdjustments,
  format: ExportFormat,
  quality: number,
  maxDimension: number | null
): Promise<Blob> {
  const offscreen = document.createElement('canvas');
  const processor = new WebGLImageProcessor(offscreen);
  try {
    const gpuLimit = Math.min(processor.getMaxTextureSize(), 4096);
    const limit = maxDimension ? Math.min(maxDimension, gpuLimit) : gpuLimit;

    if (Math.max(sourceWidth, sourceHeight) > limit) {
      const scaled = createScaledCanvas(source, sourceWidth, sourceHeight, limit);
      processor.setSource(scaled.canvas, scaled.width, scaled.height);
    } else {
      processor.setSource(source, sourceWidth, sourceHeight);
    }

    processor.render(adjustments);

    return await new Promise<Blob>((resolve, reject) => {
      offscreen.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to encode exported image.'));
        },
        format,
        format === 'image/png' ? undefined : quality
      );
    });
  } finally {
    processor.dispose();
  }
}
