"use client";
import * as T from "three";
import {
  useEffect,
  useRef,
  useState,
  useMemo,
  Component,
  Suspense,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  useGLTF,
  OrbitControls,
  ContactShadows,
  Environment,
  Lightformer,
  Html,
} from "@react-three/drei";
import type { OrbitControls as Controls } from "three-stdlib";
import { Product } from "@/data/products";
export type Options = {
  p: Product;
  hero?: boolean;
  active?: boolean;
  auto?: boolean;
  angle?: string;
  split?: boolean;
  ready: () => void;
  failed: () => void;
  stop?: () => void;
  info?: (s: string) => void;
};
function Shoe({ p, hero, auto, angle, split, ready, stop, info }: Options) {
  const gltf = useGLTF("/models/" + p.slug + ".glb", false, true);
  const object = useMemo(() => gltf.scene.clone(true), [gltf]);
  const { camera, size, gl } = useThree(),
    root = useRef<T.Group>(null!),
    controls = useRef<Controls>(null!),
    light = useRef<T.DirectionalLight>(null!);
  useEffect(() => {
    object.traverse((node) => {
      if (node instanceof T.Mesh) {
        const mat = node.material;
        if (mat instanceof T.MeshStandardMaterial && mat.metalness > 0.25) {
          const physical = new T.MeshPhysicalMaterial();
          T.MeshStandardMaterial.prototype.copy.call(physical, mat);
          physical.clearcoat = 0.32;
          node.material = physical;
        }
      }
    });
    return () =>
      object.traverse((node) => {
        if (
          node instanceof T.Mesh &&
          node.material instanceof T.MeshPhysicalMaterial
        )
          node.material.dispose();
      });
  }, [object]);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const parts = useMemo(
    () =>
      object.children.map((node) => ({ node, origin: node.position.clone() })),
    [object],
  );
  const hover = useRef(false);
  const t = useRef(0),
    moved = useRef(false),
    frozen = useRef<T.Euler | null>(null),
    spread = useRef(0),
    id = p.id;
  const distance = 4.8 / Math.min(1.38, size.width / size.height);
  useEffect(() => {
    ready();
  }, [object]);
  function interrupt() {
    if (!moved.current && root.current)
      frozen.current = root.current.rotation.clone();
    moved.current = true;
    stop?.();
  }
  useEffect(() => {
    if (!angle) return;
    interrupt();
    const c = controls.current;
    const view = angle.split(":")[0];
    if (view === "+" || view === "-") {
      camera.position.setLength(
        T.MathUtils.clamp(
          camera.position.length() * (view === "+" ? 0.82 : 1.22),
          2.7,
          10,
        ),
      );
      c.update();
      return;
    }
    frozen.current = null;
    c.reset();
    camera.position.set(
      ...((view === "Сверху"
        ? [0, distance, 0.001]
        : view === "Сзади"
          ? [Math.max(distance, id === 4 ? 4.8 : 3.85), 0.28, 0]
          : view === "Подошва"
            ? [0, -distance, 0.001]
            : view === "Сбоку"
              ? [0, 0, distance]
              : [0, distance * 0.25, distance]) as [number, number, number]),
    );
    c.update();
  }, [angle]);
  useFrame((state, dt) => {
    const a = root.current,
      elapsed = (t.current += Math.min(0.05, dt)),
      k =
        reduced || moved.current || hero
          ? 0
          : Math.pow(Math.max(0, 1 - elapsed / 1.65), 3);
    const rect = gl.domElement.getBoundingClientRect(),
      scroll =
        reduced || moved.current
          ? 0
          : Math.min(
              1,
              Math.max(
                0,
                hero
                  ? (window.scrollY / innerHeight) * 1.72
                  : -rect.top / rect.height,
              ),
            );
    const idle = reduced || moved.current ? 0 : 1,
      tilt = hero ? 0.32 : 0;
    a.position.y =
      idle * 0.029 * Math.sin(elapsed * 1.6) +
      [-0.25, 0, 0.2, 0, 0.68, 0.3][id] * k;
    a.position.x = (id === 1 || id === 5 ? -3 : 0) * k;
    a.rotation.set(
      (id === 5 ? Math.PI * 2 * k : id === 2 ? -0.96 * k : 0) +
        scroll * (id === 1 ? 1.5 : 0.25),
      idle * (id === 1 ? 0 : 0.44) +
        [0.55, 0, 1.05, 0.86, 0, 0][id] * k +
        scroll * 1.48 +
        idle * (hero ? 0.04 : 0.09) * Math.sin(elapsed * 0.64),
      tilt + (id === 4 ? 0.26 * Math.sin(k * 18) * k : 0),
    );
    if (frozen.current) a.rotation.copy(frozen.current);
    a.scale.setScalar((1 + scroll * 0.14) * (1 - 0.21 * spread.current));
    if (!moved.current && !hero && !auto) {
      const orbit =
        id === 2
          ? -0.7 * k
          : id === 1
            ? -1.05 * (1 - k)
            : id === 3
              ? Math.sin(k * 7) * 0.54
              : 0;
      camera.position.y = 1.14 + orbit + scroll * 0.42;
      camera.position.z =
        distance * (1 - 0.09 * scroll + k * (id === 2 ? 0.35 : 0));
      camera.lookAt(0, 0, 0);
    }
    light.current.position.set(
      -3.8 +
        (id === 3 ? 4 : 1.55) *
          Math.sin((reduced ? 0 : elapsed) * (id === 3 ? 1.3 : 0.38)),
      5.2 - k * 2,
      3,
    );
    light.current.intensity = T.MathUtils.damp(
      light.current.intensity,
      hover.current ? 2.32 : 2.05,
      5,
      dt,
    );
    spread.current = T.MathUtils.damp(
      spread.current,
      split ? 1 : 0,
      reduced ? 500 : 7,
      dt,
    );
    for (const { node, origin } of parts) {
      node.position.copy(origin);
      const b = spread.current;
      node.position.y +=
        b *
        (node.name === "Sole" ? -0.4 : node.name === "Tongue" ? 0.54 : 0.06);
      node.position.z +=
        b *
        (node.name === "Outside" ? 0.48 : node.name === "Inside" ? -0.48 : 0);
    }
  });
  return (
    <>
      <directionalLight ref={light} intensity={1.65} />
      <group
        ref={root}
        onPointerOver={() => (hover.current = true)}
        onPointerOut={() => (hover.current = false)}
      >
        <group position-y={p.id === 4 ? -0.85 : -0.565}>
          <primitive object={object} dispose={null} />
          {p.id === 3 &&
            !hero &&
            [
              [-0.97, 0.2, 0.44],
              [0.7, 0.12, 0.43],
              [-0.65, 0.6, 0.44],
              [1.27, 0.77, 0.39],
            ].map((pos, i) => (
              <Html
                key={i}
                position={pos as [number, number, number]}
                center
                zIndexRange={[4, 3]}
              >
                <button
                  className="spot"
                  aria-label={p.features[i]}
                  onClick={() => info?.(p.features[i])}
                >
                  {i + 1}
                </button>
              </Html>
            ))}
          {split &&
            [
              [0, -0.22, "Подошва"],
              [0.11, 1.82, "Язычок"],
              [0.92, 0.88, "Замша"],
            ].map(([x, y, label]) => (
              <Html
                key={label}
                position={[Number(x), Number(y), 0.6]}
                center
                zIndexRange={[4, 3]}
              >
                <small className="part">{label}</small>
              </Html>
            ))}
        </group>
      </group>
      <OrbitControls
        ref={controls}
        enablePan={false}
        minDistance={2.7}
        maxDistance={10}
        enableDamping
        dampingFactor={0.09}
        autoRotate={!!auto && !reduced}
        autoRotateSpeed={1.18}
        onStart={interrupt}
        enableZoom={!hero}
      />
    </>
  );
}
class Boundary extends Component<
  { children: React.ReactNode; fail: () => void },
  { bad: boolean }
> {
  state = { bad: false };
  static getDerivedStateFromError() {
    return { bad: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.bad ? null : this.props.children;
  }
}
function ContextGuard({ failed, slug }: { failed: () => void; slug: string }) {
  const gl = useThree((state) => state.gl);
  const callback = useRef(failed);
  callback.current = failed;
  useEffect(() => {
    const canvas = gl.domElement;
    function lost(e: Event) {
      e.preventDefault();
      if (canvas.isConnected) callback.current();
    }
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, slug]);
  return null;
}
function heroWheel(hero?: boolean) {
  return hero ? undefined : true;
}
export default function Scene(props: Options) {
  const host = useRef<HTMLDivElement>(null),
    [visible, show] = useState(true);
  const [supported] = useState(
    () => typeof window !== "undefined" && !!window.WebGL2RenderingContext,
  );
  useEffect(() => {
    if (!supported) props.failed();
  }, [supported]);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => show(e.isIntersecting));
    o.observe(host.current!);
    return () => o.disconnect();
  }, []);
  const active = props.active !== false;
  const [soft, cpu] = useState(false);
  const weak =
    soft ||
    (typeof window !== "undefined" &&
      (window.innerWidth < 760 || navigator.hardwareConcurrency <= 4));
  return (
    <div
      ref={host}
      className="scene"
      aria-hidden={!active}
      inert={!active}
      data-lenis-prevent-wheel={heroWheel(props.hero)}
    >
      {supported && (
        <Boundary
          fail={() => {
            useGLTF.clear("/models/" + props.p.slug + ".glb");
            props.failed();
          }}
        >
          <Canvas
            frameloop={visible && active ? "always" : "never"}
            dpr={soft ? 1 : weak ? [1, 1.35] : [1, 1.75]}
            camera={{
              position: [0, props.p.id === 1 ? 0 : 1.05, 4.8],
              fov: 48,
            }}
            gl={{
              alpha: true,
              antialias: true,
              toneMapping: T.ACESFilmicToneMapping,
            }}
            onCreated={({ gl, camera, size }) => {
              const ctx = gl.getContext(),
                debug = ctx.getExtension("WEBGL_debug_renderer_info");
              if (
                debug &&
                /swiftshader|llvmpipe|basic render/i.test(
                  ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL),
                )
              )
                cpu(true);
              camera.position.z =
                4.8 / Math.min(1.38, size.width / size.height);
            }}
          >
            <ContextGuard failed={props.failed} slug={props.p.slug} />
            <hemisphereLight args={["#ffffff", "#bbbcc0", 0.78]} />
            <ambientLight intensity={0.19} />
            <directionalLight position={[2, 3, -4]} intensity={2.25} />
            {!weak && (
              <Environment resolution={64}>
                <Lightformer
                  intensity={1.4}
                  position={[0, 4, 0]}
                  rotation-x={Math.PI / 2}
                  scale={6}
                />
                <Lightformer position={[3, 0, 3]} intensity={1.1} scale={4} />
              </Environment>
            )}
            <Suspense fallback={null}>
              <Shoe {...props} />
              {!weak && !props.hero && (
                <ContactShadows
                  position-y={-1.08}
                  resolution={128}
                  opacity={0.38}
                  scale={7}
                  blur={3}
                  far={2.4}
                  frames={1}
                />
              )}
            </Suspense>
          </Canvas>
        </Boundary>
      )}
    </div>
  );
}
