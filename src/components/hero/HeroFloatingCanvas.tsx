import { useEffect, useState, useMemo, useRef } from "react";
import {
  m,
  motionValue,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type MotionValue,
} from "framer-motion";

const COMPACT_SCREEN = "(max-width: 63.99rem)";

// On phones the ten centers trace an oval, with one product at each pole.
// The side pairs frame the copy. Wider screens keep the open arch.
const images = [
  { src: "/hero/personal-protection.webp", position: "left-[11%] top-[63%] sm:left-[16%] sm:top-[79%]", rotate: -4 },
  { src: "/hero/food-containers.webp", position: "left-[76%] top-[82%] sm:left-[9%] sm:top-[52%]", rotate: 4 },
  { src: "/hero/cleaning-tools.webp", position: "left-[50%] top-[11%] sm:left-[18%] sm:top-[29%]", rotate: -3 },
  { src: "/hero/paper-hygiene.webp", position: "left-[24%] top-[19%] sm:left-[30%] sm:top-[20%]", rotate: 4 },
  { src: "/hero/air-fresheners.webp", position: "left-[76%] top-[19%] sm:left-[43%] sm:top-[17%]", rotate: -3 },
  { src: "/hero/packaging.webp", position: "left-[89%] top-[37%] sm:left-[57%] sm:top-[17%]", rotate: 3 },
  { src: "/hero/alcohol-hygiene.webp", position: "left-[89%] top-[63%] sm:left-[70%] sm:top-[20%]", rotate: 5 },
  { src: "/hero/industrial-plastics.webp", position: "left-[11%] top-[37%] sm:left-[82%] sm:top-[29%]", rotate: -4 },
  { src: "/hero/waste-bags.webp", position: "left-[50%] top-[91%] sm:left-[91%] sm:top-[52%]", rotate: 3 },
  { src: "/hero/industrial-cleaners.webp", position: "left-[24%] top-[82%] sm:left-[84%] sm:top-[79%]", rotate: -3 },
];

/** Per-cloud drift parameters, derived once from the index. */
function driftParams(index: number, ampScale: number) {
  return {
    ampX1: (9 + (index % 3) * 3) * ampScale,
    ampX2: (4 + (index % 2) * 2) * ampScale,
    ampY1: (10 + ((index + 1) % 3) * 3.5) * ampScale,
    ampY2: 5 * ampScale,
    periodX1: 10 + (index % 4) * 1.5,
    periodX2: 6 + (index % 3),
    periodY1: 9 + ((index * 2) % 5),
    periodY2: 5.5 + (index % 2) * 1.5,
    periodRot: 11 + (index % 3),
    phase1: index * 1.7,
    phase2: index * 2.3,
    phase3: index * 2.9,
    phase4: index * 1.3,
    // Keep parallax within the same bounds as the drift.
    depth: (5 + (index % 4) * 2.5) * ampScale,
  };
}

interface Cloud {
  img: (typeof images)[number];
  index: number;
  x: MotionValue<number>;
  y: MotionValue<number>;
  rotate: MotionValue<number>;
  params: ReturnType<typeof driftParams>;
}

function FloatingCloud({ cloud }: { cloud: Cloud }) {
  const { img, x, y, rotate } = cloud;
  return (
    <m.div
      className={`absolute -translate-x-1/2 -translate-y-1/2 size-[clamp(44px,min(15vw,8dvh),76px)] sm:size-[min(10vw,92px)] lg:size-[min(8.5vw,120px)] ${img.position}`}
      style={{ x, y, z: 0, rotate }}
    >
      {/* Above the fold: no loading="lazy". Lazy images are invisible to the
          preload scanner and are only requested after layout, which delays the
          very paint this hero is measured on. */}
      <img
        src={img.src}
        alt=""
        width={240}
        height={240}
        decoding="async"
        fetchPriority={cloud.index < 4 ? "high" : "auto"}
        className="w-full h-full object-contain pointer-events-none"
        style={{ WebkitTransform: "translateZ(0)" }}
        draggable={false}
      />
    </m.div>
  );
}

export default function HeroFloatingCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [compact, setCompact] = useState(() => window.matchMedia(COMPACT_SCREEN).matches);

  useEffect(() => {
    const query = window.matchMedia(COMPACT_SCREEN);
    const sync = () => setCompact(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // Freeze all per-frame work (blobs + floating clouds) while the hero is
  // scrolled out of view.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) =>
      setInView(entry.isIntersecting)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // One shared animation loop drives the entire set.
  const clouds = useMemo<Cloud[]>(() => {
    const ampScale = compact ? 0.35 : 0.7;
    return images.map((img, index) => ({
      img,
      index,
      x: motionValue(0),
      y: motionValue(0),
      rotate: motionValue(img.rotate),
      params: driftParams(index, ampScale),
    }));
  }, [compact]);

  const reduceMotion = useReducedMotion();
  // Disable heavy blur animations on mobile to prevent GPU performance drops
  const blobsAnimate = !reduceMotion && inView && !compact;

  // Cursor-follow parallax: normalized viewport position smoothed by a soft
  // spring, applied per cloud inside the shared animation frame.
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const parallaxX = useSpring(mouseX, { stiffness: 40, damping: 25, mass: 1.2 });
  const parallaxY = useSpring(mouseY, { stiffness: 40, damping: 25, mass: 1.2 });

  useEffect(() => {
    if (reduceMotion) return;
    // Pointer parallax is a no-op on touch devices — skip the listener there so
    // mobile never pays for scroll-adjacent pointer events.
    if (typeof window !== "undefined" && !window.matchMedia("(pointer: fine)").matches) return;
    const handleMove = (e: MouseEvent) => {
      mouseX.set((e.clientX / window.innerWidth - 0.5) * 2);
      mouseY.set((e.clientY / window.innerHeight - 0.5) * 2);
    };
    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, [mouseX, mouseY, reduceMotion]);

  // One loop for every cloud, instead of one loop per cloud.
  const staticOnly = (reduceMotion ?? false) || !inView;
  useAnimationFrame((time) => {
    if (staticOnly) return;
    const t = time / 1000;
    const px = parallaxX.get();
    const py = parallaxY.get();

    for (const cloud of clouds) {
      const p = cloud.params;
      const floatX =
        Math.sin((t / p.periodX1) * Math.PI + p.phase1) * p.ampX1 +
        Math.cos((t / p.periodX2) * Math.PI + p.phase2) * p.ampX2;
      const floatY =
        Math.cos((t / p.periodY1) * Math.PI + p.phase3) * p.ampY1 +
        Math.sin((t / p.periodY2) * Math.PI + p.phase4) * p.ampY2;
      cloud.x.set(floatX + px * p.depth);
      cloud.y.set(floatY + py * p.depth);
      cloud.rotate.set(
        cloud.img.rotate + Math.sin((t / p.periodRot) * Math.PI + cloud.index) * 2.5
      );
    }
  });

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      {/* Cyan/white diffusion background. Translate-only drift (no scale/rotate)
          so the browser can cache each blurred bitmap and just move it, instead
          of re-rasterizing a huge blur every frame. */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <m.div
          animate={blobsAnimate ? { x: [0, 50, -40, 20, 0], y: [0, -40, 50, -20, 0] } : undefined}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-[10%] -left-[10%] w-[70%] h-[70%] bg-cyan-200 rounded-full blur-[70px] opacity-50"
        />
        <m.div
          animate={blobsAnimate ? { x: [0, -60, 40, -30, 0], y: [0, 50, -40, 20, 0] } : undefined}
          transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[20%] -right-[15%] w-[60%] h-[60%] bg-sky-100 rounded-full blur-[70px] opacity-60"
        />
        <m.div
          animate={blobsAnimate ? { x: [0, 40, -50, 30, 0], y: [0, -50, 40, -10, 0] } : undefined}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-[15%] left-[10%] w-[55%] h-[55%] bg-white rounded-full blur-[70px] opacity-70"
        />
      </div>

      {/* Radial clearing for the centered text panel */}
      <div
        className="absolute inset-0 z-[15] pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at center, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.08) 45%, transparent 70%)",
        }}
      />

      {/* Floating product illustrations */}
      <div className="absolute inset-0 z-20">
        {clouds.map((cloud) => (
          <FloatingCloud key={cloud.img.src} cloud={cloud} />
        ))}
      </div>
    </div>
  );
}
