export class Particle {
  constructor(x, y, vx, vy) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;

    this.radius = 3;
    this.life = 1
    this.color = 'black';
  }

  // mass scales with area, so bigger particles are harder to push around
  get mass() {
    return this.radius * this.radius;
  }

  // the collision physics live in index.js; interact is only for side
  // effects like spawning. Return an array of new particles, or nothing.
  interact(other) {}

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

export class BlueParticle extends Particle {
  constructor(x, y, vx, vy) {
    super(x, y, vx, vy);
    this.radius = 5;
    this.color = 'blue';
  }

  interact(other) {
    if (other instanceof RedParticle) {

      if (Math.random() < 0.1) {

        const redX = this.x + (Math.random() * 10)
        const redY = this.y + (Math.random() * 10)
        const redVx = Math.random() * 2 - 1
        const redVy = Math.random() * 2 - 1

        const blueX = this.x + (Math.random() * 10)
        const blueY = this.y + (Math.random() * 10)
        const blueVx = Math.random() * 2 - 1
        const blueVy = Math.random() * 2 - 1


        return [
          new RedParticle(redX, redY, redVx, redVy),
          new BlueParticle(blueX, blueY, blueVx, blueVy)
        ]
      }
    }
  }
}

export class RedParticle extends Particle {
  constructor(x, y, vx, vy) {
    super(x, y, vx, vy);
    this.radius = 5;
    this.color = 'red';
  }
}

export class PurpleParticle extends Particle {
  constructor(x, y, vx, vy) {
    super(x, y, vx, vy);
    this.radius = 5;
    this.color = 'purple';
  }

  interact(other) {
    if (other instanceof BlueParticle) {
      if (Math.random() < 0.1) {
        const purpleX = this.x + (Math.random() * 10)
        const purpleY = this.y + (Math.random() * 10)
        const purpleVx = Math.random() * 2 - 1
        const purpleVy = Math.random() * 2 - 1

        return [
          new PhotonWave(purpleX, purpleY, purpleVx, purpleVy)
        ]
      }
    }
  }
}

export class PhotonWave extends WaveParticle {
  constructor(x, y, vx, vy) {
    super(x, y, vx, vy);
    this.radius = 2;
    this.color = 'black';
  }
}