import { BlueParticle, RedParticle } from './particle.js'

const N = 30
const MAX_PARTICLES = 1000

let ctx = document.querySelector("canvas").getContext("2d")

const { width, height } = ctx.canvas

let particles = Array.from({ length: N }, () => {
  const x = Math.random() * width
  const y = Math.random() * height
  const vx = Math.random() * 2 - 1
  const vy = Math.random() * 2 - 1
  const Type = Math.random() < 0.5 ? BlueParticle : RedParticle
  return new Type(x, y, vx, vy)
})

function animate() {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)

  for (const particle of particles) {
    particle.update()

    // bounce off the canvas edges so particles stay visible
    if (particle.x < particle.radius) particle.vx = Math.abs(particle.vx)
    if (particle.x > width - particle.radius) particle.vx = -Math.abs(particle.vx)
    if (particle.y < particle.radius) particle.vy = Math.abs(particle.vy)
    if (particle.y > height - particle.radius) particle.vy = -Math.abs(particle.vy)

    particle.draw(ctx)
  }

  // collect spawns separately so the array doesn't grow mid-loop
  const spawned = []

  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const a = particles[i]
      const b = particles[j]

      // only react when they're overlapping AND moving toward each other;
      // otherwise overlapping pairs flip direction every frame and get stuck
      if (collides(a, b) && approaching(a, b)) {
        // call interact once each: calling it twice flips velocity back
        // and spawns duplicates
        const fromA = a.interact(b)
        const fromB = b.interact(a)
        if (fromA) spawned.push(...fromA)
        if (fromB) spawned.push(...fromB)
      }
    }
  }

  // cap the total so a chain reaction can't freeze the tab
  const room = MAX_PARTICLES - particles.length
  if (room > 0) particles.push(...spawned.slice(0, room))

  document.querySelector("p").textContent = `Number of Particles: ${particles.length}`
  requestAnimationFrame(animate)
}

function collides(a, b) {
  const dx = a.x - b.x
  const dy = a.y - b.y
  const distance = Math.sqrt(dx * dx + dy * dy)
  return distance < a.radius + b.radius
}

function approaching(a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const dvx = b.vx - a.vx
  const dvy = b.vy - a.vy
  // negative dot product = the gap between them is shrinking
  return dx * dvx + dy * dvy < 0
}

animate()