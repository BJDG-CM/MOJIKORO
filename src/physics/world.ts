import {
  Bodies,
  Body,
  Composite,
  Constraint,
  Engine,
  Events,
  Query,
  Runner,
  Vector,
  type IEventCollision,
} from "matter-js";
import { DictionaryService } from "../dictionary/DictionaryService";
import type { DictionaryEntry } from "../dictionary/types";
import { splitGraphemes } from "../japanese/graphemes";
import { classifyCharacter } from "../japanese/classify";
import { combineComposition, compositionParts, orderedMergeCandidates } from "../gameplay/composition";
import { makePhysicsProfile } from "../semantics/physicsMapping";
import { getLanguageObject, type CompositionNode, type LanguageBody, type LanguageObject } from "./languageBody";

interface WorldCallbacks {
  onInspect: (object: LanguageObject | null, x?: number, y?: number) => void;
  onNotice: (message: "limit" | "merged" | "broken" | "notWord" | "cantBreak" | "recipeReady" | "randomSummoned") => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const MAX_TEXT_LENGTH = 12;
const MERGE_SPEED = 4.6;
const BREAK_SPEED = 11.5;
const KANJI_BREAK_SPEED = 15;
const RANDOM_WORDS = [
  "火", "氷", "雲", "羽", "鉄", "風船", "磁石", "爆発", "雷", "雪", "光", "影", "波", "嵐", "夢", "猫", "跳ぶ", "滑る", "速い", "重い", "静か",
] as const;

export class LanguageWorld {
  private readonly engine = Engine.create({ gravity: { x: 0, y: 1, scale: .001 } });
  private readonly runner = Runner.create();
  private readonly context: CanvasRenderingContext2D;
  private boundaries: Body[] = [];
  private particles: Particle[] = [];
  private dragConstraint?: Constraint;
  private grabbed?: Body;
  private mergeTarget?: LanguageBody;
  private pointerStart = { x: 0, y: 0 };
  private lastTapId = -1;
  private lastTapAt = 0;
  private frame = 0;
  private dpr = 1;
  private width = 0;
  private height = 0;
  private paused = false;
  private mergeLocks = new Set<number>();
  private readonly resizeObserver: ResizeObserver;
  private nextId = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly dictionary: DictionaryService,
    private readonly callbacks: WorldCallbacks,
  ) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D is not supported.");
    this.context = context;
    this.engine.positionIterations = 8;
    this.engine.velocityIterations = 6;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
    this.resize();
    this.bindEvents();
    Events.on(this.engine, "beforeUpdate", () => this.applyAmbientForces());
    Events.on(this.engine, "collisionStart", (event) => void this.handleCollisions(event));
    Runner.run(this.runner, this.engine);
    this.draw();
  }

  async spawn(text: string, asWord: boolean, options: Partial<{ x: number; y: number; velocityX: number; velocityY: number; composition: CompositionNode; kind: LanguageObject["kind"] }> = {}): Promise<LanguageBody | undefined> {
    const clean = text.trim().normalize("NFC");
    if (!clean) return;
    if (!asWord) {
      const characters = splitGraphemes(clean).filter((value) => !/^\s+$/u.test(value));
      const center = options.x ?? this.width / 2;
      await Promise.all(characters.map((character, index) => this.spawnOne(character, false, {
        ...options,
        x: center + (index - (characters.length - 1) / 2) * 62,
        y: (options.y ?? 68) - Math.abs(index - characters.length / 2) * 5,
      })));
      return;
    }
    return this.spawnOne(clean.slice(0, 32), true, options);
  }

  reset(): void {
    for (const body of this.languageBodies()) Composite.remove(this.engine.world, body);
    this.particles = [];
    void Promise.all([
      this.spawn("日", true, { x: this.width * .4, y: 70 }),
      this.spawn("本", true, { x: this.width * .5, y: 44 }),
      this.spawn("語", true, { x: this.width * .6, y: 76 }),
    ]);
  }

  async spawnRecipe(parts: string[]): Promise<void> {
    const gap = this.width < 700 ? 66 : 88;
    const center = this.width * (this.width < 700 ? .5 : .56);
    await Promise.all(parts.map((part, index) => this.spawn(part, true, {
      x: center + (index - (parts.length - 1) / 2) * gap,
      y: 66 - (index % 2) * 18,
      velocityY: .4,
    })));
    this.callbacks.onNotice("recipeReady");
  }

  async spawnRandom(): Promise<void> {
    const word = RANDOM_WORDS[Math.floor(Math.random() * RANDOM_WORDS.length)];
    await this.spawn(word, true, {
      x: this.width * (.32 + Math.random() * .42),
      y: 56,
      velocityX: (Math.random() - .5) * 4,
      velocityY: .4,
    });
    this.callbacks.onNotice("randomSummoned");
  }

  shake(): void {
    for (const body of this.languageBodies()) {
      Body.applyForce(body, body.position, { x: (Math.random() - .5) * .022 * body.mass, y: -.018 * body.mass });
    }
  }

  togglePause(): boolean {
    this.paused = !this.paused;
    this.runner.enabled = !this.paused;
    return this.paused;
  }

  setGravity(value: number): void {
    this.engine.gravity.y = value;
  }

  destroy(): void {
    Runner.stop(this.runner);
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
  }

  private async spawnOne(text: string, asWord: boolean, options: Partial<{ x: number; y: number; velocityX: number; velocityY: number; composition: CompositionNode; kind: LanguageObject["kind"] }>): Promise<LanguageBody | undefined> {
    const bodies = this.languageBodies();
    const maxBodies = this.width < 700 ? 48 : 78;
    if (bodies.length >= maxBodies) {
      const oldest = bodies.filter((body) => body.speed < .8 && body !== this.grabbed).sort((a, b) => (getLanguageObject(a)?.bornAt ?? 0) - (getLanguageObject(b)?.bornAt ?? 0))[0];
      if (oldest) Composite.remove(this.engine.world, oldest);
      else { this.callbacks.onNotice("limit"); return; }
    }

    const entry = asWord ? await this.dictionary.lookupWord(text).catch(() => undefined) : undefined;
    const kanji = splitGraphemes(text).length === 1 ? this.dictionary.getKanji(text) : undefined;
    const profile = makePhysicsProfile(text, entry, (literal) => this.dictionary.getKanji(literal));
    const fontSize = asWord && splitGraphemes(text).length > 1 ? 31 : 42;
    this.context.font = `700 ${fontSize}px "Yu Gothic", "Hiragino Maru Gothic ProN", sans-serif`;
    const textWidth = this.context.measureText(text).width;
    const width = Math.max(58, Math.min(this.width * .78, textWidth + (asWord ? 40 : 24)));
    const height = asWord && textWidth > 45 ? 62 : 66;
    const body = Bodies.rectangle(
      options.x ?? this.width / 2,
      options.y ?? 62,
      width,
      height,
      {
        chamfer: { radius: Math.min(21, height * .32) },
        density: profile.density,
        friction: profile.friction,
        frictionAir: profile.frictionAir,
        restitution: profile.restitution,
      },
    ) as LanguageBody;
    const object: LanguageObject = {
      id: `moji-${++this.nextId}`,
      text,
      kind: options.kind ?? (asWord && splitGraphemes(text).length > 1 ? "word" : "character"),
      dictionaryEntry: entry,
      kanjiInfo: kanji,
      composition: options.composition ?? { text },
      physicsProfile: profile,
      knownWord: Boolean(entry),
      bornAt: performance.now(),
      safeUntil: performance.now() + 900,
    };
    body.plugin = { ...body.plugin, language: object };
    Body.setVelocity(body, { x: options.velocityX ?? (profile.energy * 1.8), y: options.velocityY ?? 0 });
    Body.setAngularVelocity(body, ((body.id % 9) - 4) * .008);
    Composite.add(this.engine.world, body);
    return body;
  }

  private bindEvents(): void {
    this.canvas.addEventListener("pointerdown", (event) => {
      const point = this.toWorld(event);
      const hit = Query.point(this.languageBodies(), point).at(-1);
      if (!hit) { this.callbacks.onInspect(null); return; }
      this.canvas.setPointerCapture(event.pointerId);
      this.pointerStart = point;
      this.grabbed = hit;
      this.dragConstraint = Constraint.create({ pointA: point, bodyB: hit, pointB: Vector.sub(point, hit.position), stiffness: .16, damping: .08, length: 0 });
      Composite.add(this.engine.world, this.dragConstraint);
    });
    this.canvas.addEventListener("pointermove", (event) => {
      if (!this.dragConstraint || !this.grabbed) return;
      this.dragConstraint.pointA = this.toWorld(event);
      const grabbed = this.grabbed as LanguageBody;
      const width = grabbed.bounds.max.x - grabbed.bounds.min.x;
      const nearby = this.languageBodies()
        .filter((body) => body !== grabbed)
        .map((body) => ({ body, distance: Vector.magnitude(Vector.sub(body.position, grabbed.position)) }))
        .filter(({ body, distance }) => distance < width * .5 + (body.bounds.max.x - body.bounds.min.x) * .5 + 22)
        .sort((a, b) => a.distance - b.distance)[0];
      this.mergeTarget = nearby?.body;
    });
    const release = (event: PointerEvent) => {
      if (!this.dragConstraint || !this.grabbed) return;
      const point = this.toWorld(event);
      const moved = Vector.magnitude(Vector.sub(point, this.pointerStart));
      const grabbed = this.grabbed as LanguageBody;
      const mergeTarget = this.mergeTarget;
      const now = performance.now();
      if (moved < 8) {
        if (this.lastTapId === grabbed.id && now - this.lastTapAt < 380) {
          this.callbacks.onInspect(null);
          void this.tryBreak(grabbed, Number.POSITIVE_INFINITY, true);
          this.lastTapId = -1;
        } else {
          this.callbacks.onInspect(getLanguageObject(grabbed) ?? null, point.x, point.y);
          this.lastTapId = grabbed.id;
          this.lastTapAt = now;
        }
      }
      Composite.remove(this.engine.world, this.dragConstraint);
      this.dragConstraint = undefined;
      this.grabbed = undefined;
      this.mergeTarget = undefined;
      if (mergeTarget && moved >= 8) void this.tryMerge(grabbed, mergeTarget, true);
    };
    this.canvas.addEventListener("pointerup", release);
    this.canvas.addEventListener("pointercancel", release);
  }

  private async handleCollisions(event: IEventCollision<Engine>): Promise<void> {
    for (const pair of event.pairs) {
      const a = pair.bodyA as LanguageBody;
      const b = pair.bodyB as LanguageBody;
      const objectA = getLanguageObject(a);
      const objectB = getLanguageObject(b);
      if (!objectA || !objectB || a === this.grabbed || b === this.grabbed) continue;
      const speed = Vector.magnitude(Vector.sub(a.velocity, b.velocity));
      if (speed >= BREAK_SPEED) {
        const brokeA = await this.tryBreak(a, speed);
        const brokeB = await this.tryBreak(b, speed);
        if (brokeA || brokeB) continue;
      }
      if (speed >= MERGE_SPEED) void this.tryMerge(a, b);
    }
  }

  private async tryMerge(a: LanguageBody, b: LanguageBody, manual = false): Promise<boolean> {
    const first = getLanguageObject(a);
    const second = getLanguageObject(b);
    if (!first || !second || this.mergeLocks.has(a.id) || this.mergeLocks.has(b.id)) return false;
    const candidates = orderedMergeCandidates(first.text, a.position.x, second.text, b.position.x);
    if (splitGraphemes(candidates[0]).length > MAX_TEXT_LENGTH) return false;
    this.mergeLocks.add(a.id); this.mergeLocks.add(b.id);
    try {
      let entry: DictionaryEntry | undefined;
      let text = candidates[0];
      for (const candidate of candidates) {
        entry = await this.dictionary.lookupWord(candidate).catch(() => undefined);
        if (entry) { text = candidate; break; }
      }
      if (!entry) {
        if (manual) this.callbacks.onNotice("notWord");
        return false;
      }
      if (!Composite.get(this.engine.world, a.id, "body") || !Composite.get(this.engine.world, b.id, "body")) return false;
      const [leftBody, rightBody] = a.position.x <= b.position.x ? [a, b] : [b, a];
      const left = getLanguageObject(leftBody)!;
      const right = getLanguageObject(rightBody)!;
      const position = Vector.div(Vector.add(a.position, b.position), 2);
      const velocity = Vector.div(Vector.add(a.velocity, b.velocity), 2);
      Composite.remove(this.engine.world, [a, b]);
      const body = await this.spawn(text, true, {
        x: position.x, y: position.y, velocityX: velocity.x, velocityY: velocity.y - 1,
        composition: combineComposition(left.composition, right.composition, text),
      });
      if (body) {
        getLanguageObject(body)!.dictionaryEntry = entry;
        getLanguageObject(body)!.knownWord = true;
      }
      this.burst(position.x, position.y, "#e97965");
      this.callbacks.onNotice("merged");
      return true;
    } finally {
      this.mergeLocks.delete(a.id); this.mergeLocks.delete(b.id);
    }
  }

  private async tryBreak(body: LanguageBody, speed: number, manual = false): Promise<boolean> {
    const object = getLanguageObject(body);
    if (!object || (!manual && performance.now() < object.safeUntil) || this.mergeLocks.has(body.id)) return false;
    let pieces = compositionParts(object.composition);
    if (!pieces && object.kind === "word" && splitGraphemes(object.text).length > 1) {
      pieces = splitGraphemes(object.text).map((text) => ({ text }));
    }
    if (!pieces && object.kanjiInfo && (manual || speed >= KANJI_BREAK_SPEED)) {
      const components = this.dictionary.getComponents(object.text).filter((part) => part.trim()).slice(0, 5);
      if (components.length > 1) pieces = components.map((text) => ({ text }));
    }
    if (!pieces?.length) {
      if (manual) this.callbacks.onNotice("cantBreak");
      return false;
    }
    this.mergeLocks.add(body.id);
    const { x, y } = body.position;
    const velocity = { ...body.velocity };
    Composite.remove(this.engine.world, body);
    await Promise.all(pieces.map((node, index) => {
      const direction = index - (pieces!.length - 1) / 2;
      return this.spawn(node.text, true, {
        x: x + direction * 22, y: y - 8,
        velocityX: velocity.x + direction * 2.7,
        velocityY: velocity.y - 1.8 - Math.abs(direction),
        composition: node,
        kind: object.kanjiInfo && !object.composition.children ? "component" : undefined,
      });
    }));
    this.burst(x, y, "#5d9fa2");
    this.callbacks.onNotice("broken");
    return true;
  }

  private applyAmbientForces(): void {
    const bodies = this.languageBodies();
    for (const body of bodies) {
      const object = getLanguageObject(body)!;
      if (object.physicsProfile.floatiness) {
        Body.applyForce(body, body.position, { x: 0, y: -this.engine.gravity.scale * body.mass * object.physicsProfile.floatiness * .78 });
      }
      if (object.physicsProfile.energy > .25 && this.engine.timing.timestamp % 1200 < 17) {
        Body.applyForce(body, body.position, { x: Math.sin(body.id * 12.4) * .0007 * body.mass * object.physicsProfile.energy, y: -.00035 * body.mass * object.physicsProfile.energy });
      }
      if (Math.abs(object.physicsProfile.attraction) > .1) {
        for (const other of bodies) {
          if (other === body) continue;
          const delta = Vector.sub(other.position, body.position);
          const distance = Vector.magnitude(delta);
          if (distance < 20 || distance > 180) continue;
          const strength = object.physicsProfile.attraction * .0000045 * body.mass * (1 - distance / 180);
          Body.applyForce(body, body.position, Vector.mult(Vector.normalise(delta), strength));
        }
      }
    }
  }

  private resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect() ?? this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width);
    this.height = Math.max(420, rect.height);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    if (this.boundaries.length) Composite.remove(this.engine.world, this.boundaries);
    const thick = 100;
    this.boundaries = [
      Bodies.rectangle(this.width / 2, this.height + thick / 2 - 12, this.width + thick * 2, thick, { isStatic: true, friction: .55 }),
      Bodies.rectangle(-thick / 2 + 8, this.height / 2, thick, this.height * 2, { isStatic: true }),
      Bodies.rectangle(this.width + thick / 2 - 8, this.height / 2, thick, this.height * 2, { isStatic: true }),
      Bodies.rectangle(this.width / 2, -thick / 2 - 90, this.width + thick * 2, thick, { isStatic: true }),
    ];
    Composite.add(this.engine.world, this.boundaries);
  }

  private draw = (): void => {
    const ctx = this.context;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.lineJoin = "round";
    for (const body of this.languageBodies()) this.drawBody(body);
    this.drawMergeHint();
    this.drawParticles();
    this.frame = requestAnimationFrame(this.draw);
  };

  private drawBody(body: LanguageBody): void {
    const object = getLanguageObject(body)!;
    const ctx = this.context;
    const vertices = body.vertices;
    const heat = object.physicsProfile.heat;
    const fill = heat > .25 ? "#ffe0ce" : heat < -.25 ? "#dceff0" : object.kind === "component" ? "#efe7ce" : object.knownWord ? "#fffaf1" : "#f9f3e8";
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(vertices[0].x, vertices[0].y);
    for (let i = 1; i < vertices.length; i++) ctx.lineTo(vertices[i].x, vertices[i].y);
    ctx.closePath();
    ctx.fillStyle = fill;
    const isMergeTarget = body === this.mergeTarget;
    ctx.strokeStyle = isMergeTarget ? "#dd6b56" : heat > .25 ? "#df8a70" : heat < -.25 ? "#6b9fa4" : "#6f685d";
    ctx.lineWidth = isMergeTarget ? 3.5 : object.knownWord ? 1.8 : 1.25;
    if (isMergeTarget) ctx.setLineDash([6, 4]);
    ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(body.position.x, body.position.y);
    ctx.rotate(body.angle);
    const fontSize = object.kind === "word" ? Math.min(32, 150 / Math.max(2, splitGraphemes(object.text).length)) : 41;
    ctx.font = `700 ${fontSize}px "Yu Gothic", "Hiragino Maru Gothic ProN", "Noto Sans JP", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#302d29";
    const traits = this.traitLabels(object);
    ctx.fillText(object.text, 0, traits.length ? -6 : 1, Math.max(38, body.bounds.max.x - body.bounds.min.x - 20));
    if (traits.length) {
      const gap = 17;
      ctx.font = `800 8px "Yu Gothic", sans-serif`;
      ctx.textBaseline = "middle";
      traits.forEach((trait, index) => {
        const x = (index - (traits.length - 1) / 2) * gap;
        ctx.beginPath();
        ctx.arc(x, 21, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = trait === "熱" ? "#dd6b56" : trait === "冷" || trait === "浮" ? "#5d9597" : "#7c7469";
        ctx.fill();
        ctx.fillStyle = "#fffaf1";
        ctx.fillText(trait, x, 21.5);
      });
    }
    ctx.restore();
  }

  private traitLabels(object: LanguageObject): string[] {
    const profile = object.physicsProfile;
    const traits: string[] = [];
    if (profile.density >= .0031) traits.push("重");
    if (profile.restitution >= .48) traits.push("跳");
    if (profile.floatiness >= .25) traits.push("浮");
    if (profile.heat >= .25) traits.push("熱");
    if (profile.heat <= -.25) traits.push("冷");
    if (profile.friction <= .1) traits.push("滑");
    if (profile.attraction >= .3) traits.push("結");
    if (profile.energy >= .4) traits.push("速");
    return traits.slice(0, 3);
  }

  private drawMergeHint(): void {
    if (!this.grabbed || !this.mergeTarget) return;
    const grabbed = getLanguageObject(this.grabbed);
    const target = getLanguageObject(this.mergeTarget);
    if (!grabbed || !target) return;
    const ctx = this.context;
    const x = (this.grabbed.position.x + this.mergeTarget.position.x) / 2;
    const y = Math.min(this.grabbed.position.y, this.mergeTarget.position.y) - 52;
    const label = `${grabbed.text} ＋ ${target.text} → ?`;
    ctx.save();
    ctx.font = `800 12px "Yu Gothic", sans-serif`;
    const width = ctx.measureText(label).width + 22;
    ctx.fillStyle = "#fffaf1";
    ctx.strokeStyle = "#dd6b56";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - width / 2, y - 15, width, 30, 14);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#9f4032";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x, y + .5);
    ctx.restore();
  }

  private burst(x: number, y: number, color: string): void {
    for (let i = 0; i < 11; i++) {
      const angle = (Math.PI * 2 * i) / 11;
      this.particles.push({ x, y, vx: Math.cos(angle) * (1.1 + (i % 3)), vy: Math.sin(angle) * (1.1 + (i % 3)), life: 1, color });
    }
  }

  private drawParticles(): void {
    const ctx = this.context;
    for (const particle of this.particles) {
      particle.x += particle.vx; particle.y += particle.vy; particle.vy += .04; particle.life -= .028;
      ctx.globalAlpha = Math.max(0, particle.life);
      ctx.fillStyle = particle.color;
      ctx.beginPath(); ctx.arc(particle.x, particle.y, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.particles = this.particles.filter((particle) => particle.life > 0);
  }

  private languageBodies(): LanguageBody[] {
    return Composite.allBodies(this.engine.world).filter((body) => Boolean(getLanguageObject(body))) as LanguageBody[];
  }

  private toWorld(event: PointerEvent): Vector {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
}
