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

export class BlueParticle extends Particle {
  constructor(x, y, vx, vy) {
    super(x, y, vx, vy);
    this.radius = 5;
    this.color = 'blue';
  }

  interact(other) {
    other.vx = -other.vx;
    other.vy = -other.vy;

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

  interact(other) {
    other.vx = -other.vx;
    other.vy = -other.vy;
  }
}