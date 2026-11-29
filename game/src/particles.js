// Particles and floating damage numbers. Three kinds: ambient embers that
// drift up from the stage all match long, hit sparks that burst where a blow
// lands, and dust where feet and bodies meet the stone.
export function createParticles(random) {
  return {
    random,
    list: [],
    numbers: [],
    spawnEmber(width, height) {
      this.list.push({
        kind: 'ember',
        x: random.range(0, width),
        y: height + 8,
        vx: random.range(-14, 14),
        vy: random.range(-46, -18),
        life: random.range(3, 6),
        age: 0,
        size: random.range(1.5, 4),
        hot: random.next() < 0.3,
      });
    },
    burstSparks(x, y, count, color, speed = 320) {
      for (let i = 0; i < count; i += 1) {
        const angle = this.random.range(0, Math.PI * 2);
        const power = this.random.range(0.3, 1) * speed;
        this.list.push({
          kind: 'spark',
          x,
          y,
          vx: Math.cos(angle) * power,
          vy: Math.sin(angle) * power - 60,
          life: this.random.range(0.18, 0.4),
          age: 0,
          size: this.random.range(2, 5),
          color,
        });
      }
    },
    burstDust(x, y, count) {
      for (let i = 0; i < count; i += 1) {
        this.list.push({
          kind: 'dust',
          x: x + this.random.range(-14, 14),
          y: y + this.random.range(-4, 0),
          vx: this.random.range(-70, 70),
          vy: this.random.range(-50, -8),
          life: this.random.range(0.3, 0.6),
          age: 0,
          size: this.random.range(3, 7),
          color: '#8a7a8a',
        });
      }
    },
    addNumber(x, y, text, color) {
      this.numbers.push({ x, y, text, color, life: 0.8, age: 0 });
    },
    step(dt) {
      for (const p of this.list) {
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'spark') p.vy += 900 * dt;
        if (p.kind === 'dust') p.vy += 160 * dt;
      }
      this.list = this.list.filter((p) => p.age < p.life);
      for (const n of this.numbers) {
        n.age += dt;
        n.y -= 46 * dt;
      }
      this.numbers = this.numbers.filter((n) => n.age < n.life);
    },
  };
}
