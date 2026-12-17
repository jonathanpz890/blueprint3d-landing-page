import * as T from 'three';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

// A narrow highlight per print layer. Fade frequencies above the pixel grid.
function printed(color: string) {
  const mat = new T.MeshStandardMaterial({ color, roughness: 0.34, vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float elevation;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nelevation = position.y;',
      );
    shader.fragmentShader =
      'varying float elevation;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 float z=elevation*3.;
 float detail=1.-smoothstep(.26,.52,fwidth(z));
 diffuseColor.rgb *= 1. + detail*(.18*cos(6.283*z)-.07*cos(12.566*z));
 diffuseColor.rgb *= .76+.24*smoothstep(-24.,18.,elevation);`,
      );
  };
  return mat;
}

function reel(group: T.Group, thread: T.MeshStandardMaterial) {
  const black = new T.MeshStandardMaterial({ color: 0x282932, roughness: 0.39 });
  const rim = new T.MeshStandardMaterial({ color: 0x43444b, roughness: 0.35 });
  const reel = new T.Group();
  group.add(reel);
  reel.rotation.set(0.22, -0.88, 0.26);
  function add(geometry: T.BufferGeometry, mat: T.Material, z = 0) {
    const part = new T.Mesh(geometry, mat);
    part.position.z = z;
    reel.add(part);
    return part;
  }
  const circle = (r: number) => new T.Shape().absarc(0, 0, r, 0, Math.PI * 2, false);
  const plate = circle(24);
  plate.holes.push(circle(6));
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const window = new T.Path();
    window.absarc(0, 0, 20, a + 0.08, a + 0.96, false);
    window.absarc(0, 0, 10, a + 0.92, a + 0.12, true);
    window.closePath();
    plate.holes.push(window);
  }
  const flange = new T.ExtrudeGeometry(plate, {
    depth: 1,
    bevelSegments: 4,
    bevelThickness: 0.24,
    bevelSize: 0.24,
    curveSegments: 64,
  });
  const ring = new T.TorusGeometry(23.4, 0.32, 12, 144);
  for (const side of [-1, 1]) {
    add(flange, black, side * 11 - 0.5);
    add(ring, rim, side * 11.65);
    add(new T.TorusGeometry(7, 0.55, 12, 96), rim, side * 11.66);
  }
  const core = new T.CylinderGeometry(6, 6, 23, 96, 1, true);
  core.rotateX(Math.PI / 2);
  const liner = new T.MeshStandardMaterial({ color: 0x16171e, side: T.DoubleSide });
  add(core, liner);
  const roll = circle(21.4);
  roll.holes.push(circle(6.1));
  add(new T.ExtrudeGeometry(roll, { depth: 21, bevelEnabled: false, curveSegments: 80 }), thread, -10.5);
  const strand = new T.TorusGeometry(21.4, 0.298, 12, 168);
  for (let i = 0; i < 36; i++) add(strand, thread, (i - 17.5) * 0.59);
  for (let i = 0; i < 21; i++) add(new T.TorusGeometry(9 + i * 0.59, 0.297, 10, 144), thread, 10.46);
  const tail = new T.CatmullRomCurve3(
    [
      [-3, 21, 2],
      [14, 18, 5],
      [27, 6, 8],
      [32, -5, 9],
      [21, -12, 15],
      [20, -21, 19],
      [32, -28, 21],
    ].map((v) => new T.Vector3(...v)),
  );
  group.add(new T.Mesh(new T.TubeGeometry(tail, 96, 0.33, 12), thread));
  return reel;
}

export function mountStudio(
  canvas: HTMLCanvasElement,
  kind: 'boat' | 'spool',
  ready: () => void,
  failed: () => void,
) {
  const boat = kind === 'boat';
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const camera = new T.OrthographicCamera(-40, 40, 32, -32, 1, 300);
  camera.position.z = 120;
  const scene = new T.Scene(),
    group = new T.Group();
  scene.add(group, new T.HemisphereLight(0xfffafa, 0xffddcc, 1.52));
  for (const [x, y, z, power] of [
    [-5, 8, 4, 2.12],
    [6, 4, -5, 3.6],
    [4, 1, 5, 0.78],
    [-4, -1, -4, 1.1],
  ]) {
    const light = new T.DirectionalLight(0xffffff, power);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const mat = boat ? printed('#ff6505') : new T.MeshStandardMaterial({ roughness: 0.29 });
  const rotor = boat ? group : reel(group, mat);
  const target = new T.Color(0xf97316);
  const abort = new AbortController();
  let frame = 0,
    visible = false,
    loaded = !boat,
    first = true,
    last = 0,
    playing = false,
    turn = 0,
    angle = -0.56,
    tilt = 0.215;
  let report = (value: number) => {
    void value;
  };
  function wake() {
    if (visible && loaded && !frame) frame = requestAnimationFrame(draw);
  }
  function draw(time: number) {
    frame = 0;
    if (!visible || !loaded) return;
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    if (boat) {
      if (playing) angle += dt * 0.155;
      group.rotation.set(tilt, angle, 0, 'XYZ');
      group.position.set(1.5, 1.2, 0);
      report(T.MathUtils.euclideanModulo((angle * 180) / Math.PI, 360));
    } else {
      const factor = 1 - Math.exp(-6 * dt);
      rotor.rotation.z += (turn - rotor.rotation.z) * factor;
    }
    mat.color.lerp(target, 1 - Math.exp(-9 * dt));
    if (
      Math.abs(mat.color.r - target.r) + Math.abs(mat.color.g - target.g) + Math.abs(mat.color.b - target.b) <
      0.0001
    )
      mat.color.copy(target);
    renderer.render(scene, camera);
    if (first) {
      first = false;
      ready();
    }
    if (playing || (!boat && Math.abs(turn - rotor.rotation.z) > 0.001) || !mat.color.equals(target)) wake();
  }
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 1800 / w));
    renderer.setSize(w, h, false);
    const half = Math.max(boat ? 34 : 29, ((boat ? 37 : 36) * h) / w);
    camera.top = half;
    camera.bottom = -half;
    camera.right = (half * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    wake();
  });
  resize.observe(canvas);
  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      wake();
    },
    { rootMargin: '80px' },
  );
  observer.observe(canvas);
  if (boat) {
    fetch('/home/benchy.ply', { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Error('Preview unavailable');
        return r.arrayBuffer();
      })
      .then((data) => {
        if (abort.signal.aborted) return;
        const source = new PLYLoader().parse(data);
        // The PLY contains ambient occlusion baked into the vertex colors.
        const geometry = toCreasedNormals(source, 0.55);
        source.dispose();
        group.add(new T.Mesh(geometry, mat));
        loaded = true;
        wake();
      })
      .catch(() => {
        if (!abort.signal.aborted) failed();
      });
  }
  return {
    spin(active: boolean, callback: typeof report) {
      playing = active;
      report = callback;
      wake();
    },
    orbit(dx: number, dy: number) {
      angle += dx * 0.011;
      tilt = T.MathUtils.clamp(tilt + dy * 0.008, -0.48, 0.48);
      wake();
    },
    seek(value: number) {
      angle = (value * Math.PI) / 180;
      wake();
    },
    select(hex: string, reduced: boolean) {
      target.set(hex);
      if (first || reduced || !visible) mat.color.copy(target);
      if (!boat) turn = first || reduced ? rotor.rotation.z : turn + Math.PI * 0.72;
      wake();
    },
    dispose() {
      abort.abort();
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      const materials = new Set<T.Material>([mat]);
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          materials.add(obj.material);
        }
      });
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
