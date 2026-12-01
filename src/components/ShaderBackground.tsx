"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { AskratesView } from "@/components/ui/liquid-glass-navbar";

const vertexShader = `
  void main() {
    gl_Position = vec4( position, 1.0 );
  }
`;

const homeShader = `
  #define TWO_PI 6.2831853072
  #define PI 3.14159265359

  precision highp float;
  uniform vec2 resolution;
  uniform float time;

  float random (in float x) {
      return fract(sin(x)*1e4);
  }
  float random (vec2 st) {
      return fract(sin(dot(st.xy,
                           vec2(12.9898,78.233)))*
          43758.5453123);
  }

  varying vec2 vUv;

  void main(void) {
    vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / min(resolution.x, resolution.y);

    vec2 fMosaicScal = vec2(4.0, 2.0);
    vec2 vScreenSize = vec2(256,256);
    uv.x = floor(uv.x * vScreenSize.x / fMosaicScal.x) / (vScreenSize.x / fMosaicScal.x);
    uv.y = floor(uv.y * vScreenSize.y / fMosaicScal.y) / (vScreenSize.y / fMosaicScal.y);

    float t = time*0.06+random(uv.x)*0.4;
    float lineWidth = 0.0008;

    vec3 color = vec3(0.0);
    for(int j = 0; j < 3; j++){
      for(int i=0; i < 5; i++){
        color[j] += lineWidth*float(i*i) / abs(fract(t - 0.01*float(j)+float(i)*0.01)*1.0 - length(uv));
      }
    }

    gl_FragColor = vec4(color[2],color[1],color[0],1.0);
  }
`;

const featuresShader = `
  #define TWO_PI 6.2831853072
  #define PI 3.14159265359

  precision highp float;
  uniform vec2 resolution;
  uniform float time;

  void main(void) {
    vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / min(resolution.x, resolution.y);
    float t = time*0.05;
    float lineWidth = 0.002;

    vec3 color = vec3(0.0);
    for(int j = 0; j < 3; j++){
      for(int i=0; i < 5; i++){
        color[j] += lineWidth*float(i*i) / abs(fract(t - 0.01*float(j)+float(i)*0.01)*5.0 - length(uv) + mod(uv.x+uv.y, 0.2));
      }
    }

    vec3 base = vec3(0.105, 0.175, 0.255);
    vec3 rays = vec3(color[0],color[1],color[2]);
    gl_FragColor = vec4(base + rays * (1.0 - base), 1.0);
  }
`;

const pricingShader = `precision highp float;
uniform vec2 resolution;
uniform float time;

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / min(resolution.x, resolution.y);
  float t = time * 0.075;
  vec3 light = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    float f = float(i);
    float wave = -0.92 + f * 0.145
      + 0.26 * sin(uv.x * 1.1 + t + f * 0.18)
      + 0.16 * uv.x * uv.x
      + 0.045 * sin(uv.x * 3.1 - t * 0.7 + f * 0.3);
    float d = uv.y - wave;
    float envelope = 0.62 + 0.38 * sin(uv.x * 0.75 + f * 0.7 + t * 0.4);
    vec3 spectral = vec3(
      exp(-abs(d - 0.018) * 55.0),
      exp(-abs(d) * 63.0),
      exp(-abs(d + 0.026) * 48.0)
    );
    vec3 glowColor = mix(vec3(0.16, 0.38, 0.85), vec3(0.88, 0.40, 0.16),
      0.5 + 0.5 * sin(uv.x * 1.5 + f * 0.7 + t * 0.35));
    float glow = exp(-abs(d) * 8.0);
    float core = exp(-d * d * 7200.0);
    light += (spectral * 0.68 + glowColor * glow * 0.25 + core * 0.19) * envelope;
  }
  float calmCenter = 1.0 - 0.52 * exp(-dot(uv * vec2(0.75, 1.05), uv * vec2(0.75, 1.05)) * 1.7);
  light *= calmCenter;
  light = 1.0 - exp(-light * 1.35);
  float vignette = 1.0 - 0.25 * smoothstep(0.7, 2.5, length(uv));
  vec3 base = vec3(0.18, 0.125, 0.23);
  gl_FragColor = vec4(base + light * vignette * (1.0 - base), 1.0);
}
`;

function shaderFor(view: AskratesView): string {
  return view === "rubric" ? pricingShader : view === "how" ? featuresShader : homeShader;
}

export default function ShaderBackground({ view }: { view: AskratesView }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Giảm chuyển động: nền vẫn chạy nhưng chậm còn 1/4, thay vì đứng yên hẳn.
    const speed = () => (reduced.matches ? 0.0125 : 0.05);

    const camera = new THREE.Camera();
    camera.position.z = 1;
    const scene = new THREE.Scene();
    const geometry = new THREE.PlaneGeometry(2, 2);
    const uniforms = {
      time: { type: "f", value: 1.0 },
      resolution: { type: "v2", value: new THREE.Vector2() },
    } as unknown as Record<string, THREE.IUniform>;
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: shaderFor(view),
    });
    materialRef.current = material;
    scene.add(new THREE.Mesh(geometry, material));

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      renderer = null;
    }
    if (!renderer) return;
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);

    let animationId = 0;
    let disposed = false;
    const onResize = () => {
      if (disposed || !renderer) return;
      renderer.setPixelRatio(window.devicePixelRatio);
      renderer.setSize(container.clientWidth, container.clientHeight);
      (uniforms.resolution.value as THREE.Vector2).set(
        renderer.domElement.width,
        renderer.domElement.height,
      );
      renderer.render(scene, camera);
    };
    const animate = () => {
      if (disposed || document.hidden) {
        animationId = 0;
        return;
      }
      animationId = requestAnimationFrame(animate);
      (uniforms.time.value as number) += speed();
      renderer!.render(scene, camera);
    };
    const sync = () => {
      cancelAnimationFrame(animationId);
      animationId = 0;
      if (disposed) return;
      if (!document.hidden) animate();
    };
    onResize();
    sync();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", sync);
    return () => {
      disposed = true;
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", sync);
      renderer!.dispose();
      geometry.dispose();
      material.dispose();
      renderer!.domElement.remove();
      materialRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const material = materialRef.current;
    if (material) {
      material.fragmentShader = shaderFor(view);
      material.needsUpdate = true;
    }
  }, [view]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full"
      style={{ opacity: 0.5, filter: "blur(1px) brightness(0.55) saturate(0.85)" }}
    />
  );
}
