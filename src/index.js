import { BlueParticle, RedParticle, PurpleParticle, PhotonWave } from './particle.js'

const N = 30
const MAX_PARTICLES = 1000

let ctx = document.querySelector("canvas").getContext("2d")

const { width, height } = ctx.canvas

const particleTypes = [BlueParticle, RedParticle, PurpleParticle, PhotonWave]

let particles = Array.from({ length: N }, () => {
  const x = Math.random() * width
  const y = Math.random() * height
  const vx = Math.random() * 2 - 1
  const vy = Math.random() * 2 - 1
  const Type = particleTypes[Math.floor(Math.random() * particleTypes.length)]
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
        resolveElasticCollision(a, b)

        // interact only handles spawning now; the bounce is done above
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

// 2D elastic collision between two circles.
// Only the velocity component along the line between the centres (the
// "normal") changes; the tangential component is untouched. Swapping the
// normal components weighted by mass conserves both momentum and kinetic
// energy exactly.
function resolveElasticCollision(a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const dist = Math.sqrt(dx * dx + dy * dy)
  if (dist === 0) return // perfectly stacked: no defined normal

  // unit normal pointing from a to b
  const nx = dx / dist
  const ny = dy / dist

  // relative velocity along the normal (negative = approaching)
  const vRel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
  if (vRel >= 0) return

  const ma = a.mass
  const mb = b.mass

  // impulse magnitude for a perfectly elastic collision (restitution = 1)
  const j = (-2 * vRel) / (1 / ma + 1 / mb)

  // equal and opposite impulses: total momentum is unchanged
  a.vx -= (j / ma) * nx
  a.vy -= (j / ma) * ny
  b.vx += (j / mb) * nx
  b.vy += (j / mb) * ny

  // push them apart so they don't stay overlapped, split by inverse mass
  // so the centre of mass doesn't move
  const overlap = a.radius + b.radius - dist
  if (overlap > 0) {
    const total = ma + mb
    a.x -= nx * overlap * (mb / total)
    a.y -= ny * overlap * (mb / total)
    b.x += nx * overlap * (ma / total)
    b.y += ny * overlap * (ma / total)
  }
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