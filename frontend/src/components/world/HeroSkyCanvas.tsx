'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { useTheme } from '@/lib/theme';

export const HeroSkyCanvas: React.FC = () => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const { resolvedTheme } = useTheme();
  const isDarkRef = useRef(resolvedTheme === 'dark');

  const envCtxRef = useRef<{
    scene: THREE.Scene | null;
    darkEnv: THREE.Texture | null;
    lightEnv: THREE.Texture | null;
    sun: THREE.DirectionalLight | null;
  }>({ scene: null, darkEnv: null, lightEnv: null, sun: null });

  useEffect(() => {
    isDarkRef.current = resolvedTheme === 'dark';
    const ctx = envCtxRef.current;
    if (ctx.scene) {
      const next = resolvedTheme === 'dark' ? ctx.darkEnv : ctx.lightEnv;
      if (next) ctx.scene.environment = next;
      if (ctx.sun) {
        ctx.sun.color.setHex(resolvedTheme === 'dark' ? 0xffe0a3 : 0xfff7e6);
        ctx.sun.intensity = resolvedTheme === 'dark' ? 2.2 : 2.8;
      }
    }
  }, [resolvedTheme]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const isMobile = window.innerWidth < 768;
    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || 640;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.65));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 400);
    camera.position.set(0, 1.5, 22);

    const hemi = new THREE.HemisphereLight(0xdceaf5, 0x223026, 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(
      isDarkRef.current ? 0xffe0a3 : 0xfff7e6,
      isDarkRef.current ? 2.2 : 2.8
    );
    sun.position.set(25, 22, 16);
    scene.add(sun);

    envCtxRef.current.scene = scene;
    envCtxRef.current.sun = sun;

    let disposed = false;
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const rgbeLoader = new RGBELoader();
    rgbeLoader.load(
      '/world/hdr/sunset.hdr',
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        const env = pmrem.fromEquirectangular(tex).texture;
        tex.dispose();
        envCtxRef.current.darkEnv = env;
        if (isDarkRef.current) scene.environment = env;
      },
      undefined,
      () => {}
    );
    rgbeLoader.load(
      '/world/hdr/daylight.hdr',
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        const env = pmrem.fromEquirectangular(tex).texture;
        tex.dispose();
        envCtxRef.current.lightEnv = env;
        if (!isDarkRef.current) scene.environment = env;
      },
      undefined,
      () => {}
    );

    const aircraftGroup = new THREE.Group();
    scene.add(aircraftGroup);

    const gltfLoader = new GLTFLoader();
    gltfLoader.load(
      '/world/models/global_hawk.glb',
      (gltf) => {
        if (disposed) return;
        const uav = gltf.scene;
        const box = new THREE.Box3().setFromObject(uav);
        const size = box.getSize(new THREE.Vector3());
        const scale = 5.0 / Math.max(size.x, size.y, size.z, 1);
        uav.scale.setScalar(scale);
        const center = box.getCenter(new THREE.Vector3()).multiplyScalar(scale);
        uav.position.sub(center);
        aircraftGroup.add(uav);
      },
      undefined,
      () => {}
    );

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Calm documentary high-altitude reconnaissance glide on right sky horizon
      const cycle = ((t * 0.045) % 1.0);
      aircraftGroup.position.x = THREE.MathUtils.lerp(-2, 16, cycle);
      aircraftGroup.position.y = 4.2 + Math.sin(t * 0.45) * 0.25;
      aircraftGroup.position.z = THREE.MathUtils.lerp(-18, -8, cycle);
      aircraftGroup.rotation.y = Math.PI * 0.34;
      aircraftGroup.rotation.z = -0.11 + Math.sin(t * 0.35) * 0.02;
      aircraftGroup.rotation.x = 0.04;

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      if (envCtxRef.current.darkEnv) envCtxRef.current.darkEnv.dispose();
      if (envCtxRef.current.lightEnv) envCtxRef.current.lightEnv.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mat) => mat.dispose());
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="absolute inset-0 z-[2] pointer-events-none opacity-80"
    />
  );
};
