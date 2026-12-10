
export class Particle {
  constructor(x, y, vx, vy) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;

    this.radius = 3;
    this.life = 10 + Math.random() * 100;
    this.color = 'black';
  }

  // mass scales with area, so bigger particles are harder to push around
  get mass() {
    return this.radius * this.radius;
  }

  // the collision physics live in index.js; interact is only for side
  // effects like spawning. Return an array of new particles, or nothing.
  interact(other) { }

  // true once life has run out; index.js removes expired particles
  get expired() {
    return this.life <= 0;
  }

  // called once, right before the particle is removed. Like interact, it can
  // return an array of new particles (e.g. a burst on death), or nothing.
  expire() { }

  update() {
    this.x += this.vx;
    this.y += this.vy;

    this.life -= 0.01;
  }

  draw(ctx) {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
  }
}

export class WaveParticle extends Particle {
  constructor(x, y, vx, vy) {
    super(x, y, vx, vy);
    this.radius = 2;
    this.color = 'yellow';

    // squiggle shape
    this.length = 30;      // how long the trailing wave is, in px
    this.amplitude = 4;    // how far it swings side to side
    this.wavelength = 12;  // px per full wave cycle
    this.phase = Math.random() * Math.PI * 2;
    this.phaseSpeed = 0.25; // how fast the wave ripples
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.phase += this.phaseSpeed;

    this.life -= 0.01;
  }

  // pair production: photon -> e- + e+. The pair shares the photon's momentum
  // (drift), plus equal and opposite kicks that cancel out, so total momentum
  // before and after is identical.
  expire() {
    const e = new Electron(this.x, this.y, 0, 0)
    const p = new Positron(this.x, this.y, 0, 0)

    // velocity that carries all of the photon's momentum, shared by the pair
    const totalMass = e.mass + p.mass
    const driftX = (this.mass * this.vx) / totalMass
    const driftY = (this.mass * this.vy) / totalMass

    // random back-to-back split. Opposite velocities only cancel in momentum
    // terms because e- and e+ have equal mass (they're antiparticles).
    const angle = Math.random() * Math.PI * 2
    const speed = Math.random()
    const kx = Math.cos(angle) * speed
    const ky = Math.sin(angle) * speed

    e.vx = driftX + kx
    e.vy = driftY + ky
    p.vx = driftX - kx
    p.vy = driftY - ky

    // nudge them apart along the split so they don't start fully overlapped
    const gap = e.radius
    e.x += Math.cos(angle) * gap
    e.y += Math.sin(angle) * gap
    p.x -= Math.cos(angle) * gap
    p.y -= Math.sin(angle) * gap

    return [e, p]
  }

  draw(ctx) {
    // point the squiggle along the direction of travel
    const angle = Math.atan2(this.vy, this.vx);
    const k = (Math.PI * 2) / this.wavelength;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(angle);

    // draw from the head (0) back along the tail (-length);
    // the wave fades out near the tail so it looks like a trail
    ctx.beginPath();
    for (let s = 0; s <= this.length; s += 1) {
      const taper = 1 - s / this.length;
      const offset = Math.sin(s * k - this.phase) * this.amplitude * taper;
      if (s === 0) ctx.moveTo(-s, offset);
      else ctx.lineTo(-s, offset);
    }
    ctx.strokeStyle = this.color;
    ctx.lineWidth = this.radius;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.restore();
  }
}

// electron (blue) and positron (red) are antiparticles: when they meet they
// annihilate into two photons
export class Electron extends Particle {
  constructor(x, y, vx, vy) {
    super(x, y, vx, vy);
    this.radius = 5;
    this.color = 'blue';
  }

  interact(other) {
    // only the electron side handles annihilation, so it happens once per pair
    if (other instanceof Positron) return annihilate(this, other)
  }

  expire() {
    return [
      new PhotonWave(this.x, this.y, -this.vx, -this.vy)
      , new Positron(this.x, this.y, this.vx, this.vy)
    ]
  }
}

export class Positron extends Particle {
  constructor(x, y, vx, vy) {
    super(x, y, vx, vy);
    this.radius = 5;
    this.color = 'red';
  }

  interact(other) {
    // only the electron side handles annihilation, so it happens once per pair
    if (other instanceof Electron) return annihilate(other, this)
  }

  expire() {
    return [
      new PhotonWave(this.x, this.y, -this.vx, -this.vy)
      , new Electron(this.x, this.y, this.vx, this.vy)
    ]
  }
}

const PHOTON_SPEED = 3 // "speed of light": faster than any normal particle
const PHOTON_PAIR_PRODUCTION_THRESHOLD = 10 // photons must be moving fast enough to produce a pair

// e- + e+ -> 2 photons. Both particles are destroyed (life = 0, so the main
// loop removes them) and two photons fly out back to back from the meeting
// point. Total momentum is conserved: each photon carries half the pair's
// momentum, plus equal and opposite kicks that cancel out.
function annihilate(a, b) {
  a.life = 0
  b.life = 0

  const x = (a.x + b.x) / 2
  const y = (a.y + b.y) / 2

  // total momentum of the pair
  const px = a.mass * a.vx + b.mass * b.vx
  const py = a.mass * a.vy + b.mass * b.vy

  const p1 = new PhotonWave(x, y, 0, 0)
  const p2 = new PhotonWave(x, y, 0, 0)

  // velocity that carries the whole pair's momentum, shared by both photons
  const driftX = px / (p1.mass + p2.mass)
  const driftY = py / (p1.mass + p2.mass)

  // random emission direction, opposite for each photon
  const angle = Math.random() * Math.PI * 2
  const kx = Math.cos(angle) * PHOTON_SPEED
  const ky = Math.sin(angle) * PHOTON_SPEED

  p1.vx = driftX + kx
  p1.vy = driftY + ky
  p2.vx = driftX - kx
  p2.vy = driftY - ky

  return [p1, p2]
}

// export class PurpleParticle extends Particle {
//   constructor(x, y, vx, vy) {
//     super(x, y, vx, vy);
//     this.radius = 5;
//     this.color = 'purple';
//   }

//   interact(other) {
//     if (other instanceof Electron) {
//       if (Math.random() < 0.1) {
//         const purpleX = this.x + (Math.random() * 10)
//         const purpleY = this.y + (Math.random() * 10)
//         const purpleVx = Math.random() * 2 - 1
//         const purpleVy = Math.random() * 2 - 1

//         return [
//           new PhotonWave(purpleX, purpleY, purpleVx, purpleVy)
//         ]
//       }
//     }
//   }
// }

export class PhotonWave extends WaveParticle {
  constructor(x, y, vx, vy) {
    super(x, y, vx, vy);
    this.radius = 2;
    this.color = 'yellow';
    this.life = 5
  }

  expire() {
    return [
      new Electron(this.x, this.y, this.vx, this.vy),
      new Positron(this.x, this.y, -this.vx, -this.vy)
    ]
  }

  // interact(other) {
  //   if (other instanceof PhotonWave) {
  //     let otherV = Math.sqrt(other.vx * other.vx + other.vy * other.vy)
  //     let V = Math.sqrt(this.vx * this.vx + this.vy * this.vy)
  //     let norm = Math.sqrt(V ** 2 + otherV ** 2)
  //     if (norm > PHOTON_PAIR_PRODUCTION_THRESHOLD) {
  //       return [
  //         new Electron(this.x, this.y, ),
  //         new Positron(other.x, other.y, other.vx, other.vy)
  //       ]
  //     }
  //   }
  // }
}