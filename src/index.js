import { Electron, Positron, PhotonWave } from './particle.js'
import { particleSpeed } from './helpers.js'
const N = 10
const MAX_PARTICLES = 1000

let ctx = document.querySelector("canvas").getContext("2d")

let width, height

// match the canvas's drawing size to the window so it always fits on screen.
// particles left outside after a shrink get pushed back in by the edge bounce
function resize() {
  width = ctx.canvas.width = window.innerWidth
  height = ctx.canvas.height = window.innerHeight
}
resize()
window.addEventListener("resize", resize)

const particleTypes = [Electron, Positron, PhotonWave]

let particles = Array.from({ length: N }, () => {
  const x = Math.random() * width
  const y = Math.random() * height
  const vx = Math.random() * 8 - 1
  const vy = Math.random() * 8 - 1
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
    // expired particles get removed below, so don't draw them
    if (!particle.expired) particle.draw(ctx)
  }

  // collect spawns separately so the array doesn't grow mid-loop
  const spawned = []

  // remove particles whose life has run out, before they can collide
  particles = particles.filter(particle => {
    if (!particle.expired) return true
    const fromExpire = particle.expire()
    if (fromExpire) spawned.push(...fromExpire)
    return false
  })

  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const a = particles[i]
      const b = particles[j]

      // a particle destroyed earlier this frame (e.g. annihilated) can't
      // collide with anything else
      if (a.expired || b.expired) continue

      // only react when they're overlapping AND moving toward each other;
      // otherwise overlapping pairs flip direction every frame and get stuck
      if (collides(a, b) && approaching(a, b)) {
        // interact handles reactions (spawning, annihilation)
        const fromA = a.interact(b)
        const fromB = b.interact(a)
        if (fromA) spawned.push(...fromA)
        if (fromB) spawned.push(...fromB)

        // bounce only if both survived the reaction
        if (!a.expired && !b.expired) resolveElasticCollision(a, b)
      }
    }
  }

  // cap the total so a chain reaction can't freeze the tab
  const room = MAX_PARTICLES - particles.length
  if (room > 0) particles.push(...spawned.slice(0, room))

  let numElectrons = particles.filter(p => p instanceof Electron).length
  let numPositrons = particles.filter(p => p instanceof Positron).length
  let numPhotons = particles.filter(p => p instanceof PhotonWave).length
  let averageElectronSpeed = particles.filter(p => p instanceof Electron).reduce((sum, p) => sum + particleSpeed(p), 0) / numElectrons || 0
  let averagePositronSpeed = particles.filter(p => p instanceof Positron).reduce((sum, p) => sum + particleSpeed(p), 0) / numPositrons || 0
  let averagePhotonSpeed = particles.filter(p => p instanceof PhotonWave).reduce((sum, p) => sum + particleSpeed(p), 0) / numPhotons || 0

  document.querySelector("p").textContent = `Number of Particles: ${particles.length} (Electrons: ${numElectrons}, Positrons: ${numPositrons}, Photons: ${numPhotons})`
  // document.querySelector("#electron-speed").textContent = `Average Electron Speed: ${averageElectronSpeed.toFixed(2)}`
  // document.querySelector("#positron-speed").textContent = `Average Positron Speed: ${averagePositronSpeed.toFixed(2)}`
  // document.querySelector("#photon-speed").textContent = `Average Photon Speed: ${averagePhotonSpeed.toFixed(2)}`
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