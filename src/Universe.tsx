import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import { CanvasTexture, Color, DoubleSide, Group, MathUtils, SRGBColorSpace, Vector3 } from 'three'
import type { ThreeEvent } from '@react-three/fiber'

type UniverseProps = {
  zone: number
  selected: number | null
  playing: boolean
  reduced: boolean
  quality: 'low' | 'high'
  onSelect: (index: number) => void
  onReady: () => void
}
type Point = [number, number, number]
const PURPLE = '#9f63ff'
const CYAN = '#71efef'
const CENTERS: Point[] = [[0, 0, 0], [-10, 0, -8], [0, 0, -20], [10, 0, -8], [0, 0, -34]]
const PROJECTS: Point[] = [[-5, 0, -20], [0, 0, -22], [5, 0, -20]]
const CAMERAS: Point[] = [[0, 5, 15], [-4, 4.6, 1], [0, 5.5, -8], [16, 4.8, 1], [0, 4.2, -24]]

function Block({ at = [0, 0, 0], size, color = '#171329', glow, metal = 0.6 }: {
  at?: Point; size: Point; color?: string; glow?: string; metal?: number
}) {
  return <mesh position={at}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} metalness={metal} roughness={0.32}
      emissive={glow ?? '#000000'} emissiveIntensity={glow ? 1.8 : 0} />
  </mesh>
}

function Rod({ from, to, color = PURPLE, radius = 0.025, glow = true }: {
  from: Point; to: Point; color?: string; radius?: number; glow?: boolean
}) {
  const [fx, fy, fz] = from
  const [tx, ty, tz] = to
  const { midpoint, quaternion, length } = useMemo(() => {
    const a = new Vector3(fx, fy, fz)
    const b = new Vector3(tx, ty, tz)
    const direction = b.sub(a)
    const length = direction.length()
    const object = new Group()
    object.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize())
    return { midpoint: a.addScaledVector(direction, length / 2), quaternion: object.quaternion, length }
  }, [fx, fy, fz, tx, ty, tz])
  return <mesh position={midpoint} quaternion={quaternion}>
    <cylinderGeometry args={[radius, radius, length, 6]} />
    <meshStandardMaterial color={color} emissive={glow ? color : '#000000'} emissiveIntensity={2} metalness={0.5} roughness={0.3} />
  </mesh>
}

function Label({ text, at, width = 3, color = '#dcd2ff', height = 0.38 }: {
  text: string; at: Point; width?: number; color?: string; height?: number
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.font = '500 46px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = color
      ctx.fillText(text, 512, 64, 1000)
    }
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    return map
  }, [text, color])
  useEffect(() => () => texture.dispose(), [texture])
  return <mesh position={at}>
    <planeGeometry args={[width, height]} />
    <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} side={DoubleSide} />
  </mesh>
}

function Pedestal({ at = [0, 0, 0], width = 3.5, depth = 3, accent = PURPLE }: {
  at?: Point; width?: number; depth?: number; accent?: string
}) {
  return <group position={at}>
    <Block at={[0, 0.12, 0]} size={[width + 0.6, 0.24, depth + 0.6]} color="#0e0c19" />
    <Block at={[0, 0.3, 0]} size={[width + 0.3, 0.14, depth + 0.3]} color="#2a213d" />
    <Block at={[0, 0.49, 0]} size={[width, 0.24, depth]} />
    <Block at={[0, 0.615, 0]} size={[width - 0.08, 0.012, depth - 0.08]} color="#342c47" />
    <Block at={[0, 0.32, depth / 2 + 0.16]} size={[width * 0.72, 0.025, 0.025]} color={accent} glow={accent} />
  </group>
}

function Portal({ at, width = 7, height = 5.7 }: { at: Point; width?: number; height?: number }) {
  return <group position={at}>
    {[-1, 1].map(side => <group key={side}>
      <Block at={[side * width / 2, height / 2, 0]} size={[0.18, height, 0.32]} color="#30243f" />
      <Block at={[side * (width / 2 - 0.12), height / 2, 0.18]} size={[0.025, height - 0.2, 0.025]} glow={PURPLE} />
    </group>)}
    <Block at={[0, height, 0]} size={[width + 0.18, 0.18, 0.32]} color="#30243f" />
    <Block at={[0, height - 0.13, 0.18]} size={[width - 0.2, 0.025, 0.025]} glow={PURPLE} />
  </group>
}

function Dashboard({ at = [0, 0, 0], width = 2.4, height = 1.4 }: { at?: Point; width?: number; height?: number }) {
  return <group position={at}>
    <Block size={[width, height, 0.13]} color="#090b16" />
    <Block at={[-width * 0.38, 0, 0.072]} size={[width * 0.16, height * 0.88, 0.008]} color="#252344" metal={0.1} />
    {[0, 1, 2, 3, 4].map(i => <Block key={i} at={[-width * 0.38, height * (0.26 - i * 0.12), 0.085]}
      size={[width * 0.09, 0.018, 0.01]} color={i === 0 ? CYAN : '#70638f'} glow={i === 0 ? CYAN : undefined} />)}
    {[0, 1, 2].map(i => <group key={i} position={[-width * 0.15 + i * width * 0.23, height * 0.25, 0.08]}>
      <Block size={[width * 0.2, height * 0.22, 0.015]} color="#26213e" />
      <Block at={[-width * 0.045, 0, 0.012]} size={[width * 0.07, 0.035, 0.01]} glow={i === 1 ? CYAN : PURPLE} />
    </group>)}
    {Array.from({ length: 12 }, (_, i) => {
      const h = height * (0.09 + ((i * 7 + 3) % 11) / 40)
      return <Block key={i} at={[-width * 0.23 + i * width * 0.053, -height * 0.34 + h / 2, 0.083]}
        size={[width * 0.032, h, 0.012]} color={i % 3 ? PURPLE : CYAN} glow={i % 3 ? PURPLE : CYAN} />
    })}
  </group>
}

function Laptop() {
  return <group position={[0, 0.68, 0]}>
    <Block at={[0, 0.055, 0.2]} size={[2.7, 0.11, 1.65]} color="#666075" />
    <Block at={[0, 0.12, 0.08]} size={[2.3, 0.018, 0.82]} color="#151320" />
    {Array.from({ length: 4 }, (_, row) => <group key={row}>
      {Array.from({ length: 12 }, (_, col) => <Block key={col} at={[-1.02 + col * 0.185, 0.136, -0.23 + row * 0.18]}
        size={[0.135, 0.015, 0.11]} color="#51475f" />)}
    </group>)}
    <Block at={[0, 0.12, 0.71]} size={[0.72, 0.015, 0.36]} color="#393244" />
    <group position={[0, 0.89, -0.57]} rotation={[-0.13, 0, 0]}>
      <Block size={[2.75, 1.75, 0.15]} color="#494052" />
      <Dashboard at={[0, 0.03, 0.06]} />
    </group>
    <Label text="NAMBASO / OPERATIONS" at={[0, 1.96, -0.5]} width={2.6} height={0.22} color={CYAN} />
  </group>
}

function Cabinet() {
  return <group position={[0, 0.65, 0]}>
    <Block at={[0, 1.18, 0]} size={[1.9, 2.36, 0.78]} color="#655f73" />
    <Block at={[0, 1.2, 0.405]} size={[1.65, 2.1, 0.04]} color="#131725" />
    <Block at={[0, 1.2, 0.445]} size={[0.06, 1.98, 0.035]} color="#7a6b89" />
    {[0, 1, 2].map(row => <group key={row} position={[0, 0.5 + row * 0.65, 0.46]}>
      <Block size={[1.5, 0.045, 0.07]} color="#9992a3" />
      {[-0.52, -0.2, 0.2, 0.52].map((x, i) => <group key={x} position={[x, 0.14, 0]}>
        <Block size={[0.23, 0.29, 0.16]} color="#c2b9cd" />
        <Block at={[0, 0.025, 0.09]} size={[0.1, 0.09, 0.015]} color="#111323" />
        <Rod from={[0, -0.13, 0.03]} to={[0.07, -0.37, 0.04]} color={i % 2 ? '#e1a34f' : CYAN} radius={0.012} glow={false} />
        <Block at={[0, 0.105, 0.09]} size={[0.055, 0.027, 0.02]} glow={row === 2 ? '#e7bd69' : CYAN} />
      </group>)}
    </group>)}
    <Label text="ATS / AUTO TRANSFER" at={[0, 2.65, 0.45]} width={2.65} height={0.24} />
  </group>
}

function Tank() {
  return <group position={[0, 0.65, 0]}>
    <mesh position={[0, 1.08, 0]}>
      <cylinderGeometry args={[0.87, 0.87, 2.05, 24]} />
      <meshStandardMaterial color="#454657" metalness={0.82} roughness={0.25} />
    </mesh>
    {[0.12, 1.9, 2.12].map(y => <mesh key={y} position={[0, y, 0]}>
      <cylinderGeometry args={[0.93, 0.93, 0.085, 24]} />
      <meshStandardMaterial color="#8b819e" metalness={0.85} roughness={0.22} />
    </mesh>)}
    <Block at={[0, 1.15, 0.88]} size={[0.82, 1.15, 0.12]} color="#151a27" />
    <Dashboard at={[0, 1.38, 0.97]} width={0.65} height={0.48} />
    <Block at={[0, 0.85, 0.96]} size={[0.48, 0.04, 0.03]} glow={CYAN} />
    <Rod from={[0.73, 0.3, 0.57]} to={[0.73, 1.78, 0.57]} color={CYAN} radius={0.035} />
    <Rod from={[-0.8, 1.8, 0]} to={[-1.24, 1.8, 0]} color="#92849d" radius={0.09} glow={false} />
    <Rod from={[-1.24, 1.8, 0]} to={[-1.24, 0.2, 0]} color="#92849d" radius={0.09} glow={false} />
    <Block at={[0.23, 2.25, 0]} size={[0.4, 0.22, 0.45]} color="#272037" />
    <Rod from={[0.23, 2.36, 0]} to={[0.23, 2.87, 0]} radius={0.015} color={CYAN} />
    <Label text="MEDICAL / WASTE TELEMETRY" at={[0, 3.1, 0]} width={3} height={0.24} color={CYAN} />
  </group>
}

function PCB() {
  return <group position={[0, 1.65, 0]} rotation={[0.26, -0.3, 0]}>
    <Block size={[2.7, 1.7, 0.12]} color="#124c48" metal={0.3} />
    <Block at={[-0.27, 0, 0.14]} size={[1.15, 1.05, 0.18]} color="#aaa8b1" />
    <Block at={[-0.27, 0, 0.24]} size={[0.9, 0.77, 0.025]} color="#35313f" />
    <Label text="ESP32" at={[-0.27, 0, 0.27]} width={0.78} height={0.19} />
    {[-1, 1].map(side => <group key={side}>
      {Array.from({ length: 14 }, (_, i) => <Block key={i} at={[-1.2 + i * 0.185, side * 0.91, 0]}
        size={[0.06, 0.31, 0.065]} color="#d7b976" />)}
    </group>)}
    {[0, 1, 2, 3, 4].map(i => <group key={i}>
      <Rod from={[0.4, -0.5 + i * 0.23, 0.075]} to={[1.15, -0.5 + i * 0.23, 0.075]} color="#7db1a0" radius={0.009} glow={false} />
      <Block at={[0.8, -0.5 + i * 0.23, 0.13]} size={[0.19, 0.11, 0.12]} color={i === 4 ? CYAN : '#262a34'} glow={i === 4 ? CYAN : undefined} />
    </group>)}
    <Block at={[-1.27, 0, 0.14]} size={[0.25, 0.47, 0.22]} color="#a2a0b1" />
  </group>
}

function Orbit({ playing, reduced }: { playing: boolean; reduced: boolean }) {
  const orbit = useRef<Group>(null)
  useFrame((_, delta) => {
    if (orbit.current && playing && !reduced) orbit.current.rotation.y += Math.min(delta, 0.05) * 0.18
  })
  return <group ref={orbit} position={[0, 2.15, 0]}>
    <mesh rotation={[1.1, 0.2, 0.3]}><torusGeometry args={[2.7, 0.018, 6, 96]} /><meshBasicMaterial color={PURPLE} /></mesh>
    {Array.from({ length: 20 }, (_, index) => {
      const angle = index * 2.39996
      return <mesh key={index} position={[Math.cos(angle) * (2.4 + index % 3 * 0.3), Math.sin(index * 4.1) * 1.7, Math.sin(angle) * 2.7]}><octahedronGeometry args={[0.025 + index % 3 * 0.012]} /><meshBasicMaterial color={index % 4 ? '#b591ee' : CYAN} /></mesh>
    })}
  </group>
}

function Identity({ high }: { high: boolean }) {
  const w: Point[] = [[-1.05, 0.65, 0.11], [-0.58, -0.65, 0.11], [0, 0.2, 0.11], [0.58, -0.65, 0.11], [1.05, 0.65, 0.11]]
  return <group position={[0, 2.15, 0]} rotation={[0, -0.2, 0]}>
    <mesh>
      <boxGeometry args={[3.2, 3.2, 3.2]} />
      {high
        ? <meshPhysicalMaterial color="#8970c8" transparent opacity={0.15} metalness={0.1} roughness={0.1} clearcoat={1} depthWrite={false} />
        : <meshStandardMaterial color="#8970c8" transparent opacity={0.09} depthWrite={false} />}
    </mesh>
    {[-1, 1].flatMap(x => [-1, 1].map(z => <Rod key={`${x}:${z}`} from={[x * 1.6, -1.6, z * 1.6]} to={[x * 1.6, 1.6, z * 1.6]} radius={0.015} color="#8762bc" />))}
    {[-1, 1].flatMap(y => [-1, 1].flatMap(side => [
      <Rod key={`x:${y}:${side}`} from={[-1.6, y * 1.6, side * 1.6]} to={[1.6, y * 1.6, side * 1.6]} radius={0.015} color="#8762bc" />,
      <Rod key={`z:${y}:${side}`} from={[side * 1.6, y * 1.6, -1.6]} to={[side * 1.6, y * 1.6, 1.6]} radius={0.015} color="#8762bc" />,
    ]))}
    {w.slice(0, -1).map((point, i) => <Rod key={i} from={point} to={w[i + 1]} radius={0.095} color="#cfadff" />)}
    <Label text="W A N N" at={[0, -1.03, 0.14]} width={2} height={0.3} />
  </group>
}

function Exhibit({ index, selected, onSelect, playing, reduced, children }: {
  index: number; selected: boolean; onSelect: (index: number) => void
  playing: boolean; reduced: boolean; children: React.ReactNode
}) {
  const ref = useRef<Group>(null)
  const phase = useRef(0)
  const [hovered, setHovered] = useState(false)
  useFrame((_, delta) => {
    if (!ref.current) return
    const dt = Math.min(delta, 0.1)
    if (playing && !reduced) phase.current += dt
    const scale = reduced ? 1 : hovered ? 1.035 : 1
    ref.current.scale.setScalar(MathUtils.damp(ref.current.scale.x, scale, 10, dt))
    ref.current.position.y = reduced ? 0 : Math.sin(phase.current * 0.75 + index) * 0.025
  })
  const enter = (event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); setHovered(true) }
  return <group position={PROJECTS[index]}>
    <Pedestal accent={selected || hovered ? CYAN : PURPLE} />
    <group ref={ref} onClick={event => { event.stopPropagation(); onSelect(index) }}
      onPointerOver={enter} onPointerOut={() => setHovered(false)}>
      {children}
      <mesh position={[0, 1.5, 0]} visible={false}>
        <boxGeometry args={[3, 3, 2]} />
        <meshBasicMaterial />
      </mesh>
    </group>
    <Label text={['01 / NAMBASO', '02 / ATS CONTROL', '03 / SMART TANK'][index]} at={[0, 0.87, 1.68]} width={3} height={0.27} color={hovered || selected ? CYAN : '#c5b4e4'} />
  </group>
}

function Contact({ phase }: { phase: React.RefObject<Group | null> }) {
  return <group position={CENTERS[4]}>
    <Pedestal width={4} depth={3} accent={CYAN} />
    <group ref={phase} position={[0, 2.35, 0]}>
      <mesh>
        <icosahedronGeometry args={[1.45, 1]} />
        <meshBasicMaterial color={CYAN} wireframe transparent opacity={0.2} />
      </mesh>
    </group>
    <group position={[0, 2.3, 0.3]}>
      <Block size={[2.25, 1.35, 0.04]} color="#112632" />
      <Rod from={[-1.1, 0.63, 0.04]} to={[0, -0.14, 0.04]} color={CYAN} />
      <Rod from={[0, -0.14, 0.04]} to={[1.1, 0.63, 0.04]} color={CYAN} />
      {[-1, 1].map(side => <Rod key={side} from={[side * 1.12, 0.67, 0.04]} to={[side * 1.12, -0.67, 0.04]} color={CYAN} />)}
      {[-1, 1].map(side => <Rod key={side} from={[-1.12, side * 0.67, 0.04]} to={[1.12, side * 0.67, 0.04]} color={CYAN} />)}
    </group>
    <Label text="04 / LET'S BUILD SOMETHING" at={[0, 4.25, 0]} width={5} />
    <Label text="OPEN A CHANNEL" at={[0, 1.02, 1.7]} width={3.6} color={CYAN} />
  </group>
}

function CameraRig({ zone, selected, reduced, playing }: Pick<UniverseProps, 'zone' | 'selected' | 'reduced' | 'playing'>) {
  const { camera } = useThree()
  const look = useRef(new Vector3(0, 1.5, 0))
  const destinationRef = useRef(new Vector3())
  const targetRef = useRef(new Vector3())
  useEffect(() => { camera.position.set(0, 5, 15); camera.lookAt(0, 1.5, 0) }, [camera])
  useFrame((state, delta) => {
    const destination = destinationRef.current
    const target = targetRef.current
    const currentZone = Number.isInteger(zone) && zone >= 0 && zone < CENTERS.length ? zone : 0
    const project = currentZone === 2 && selected !== null && Number.isInteger(selected) && PROJECTS[selected] ? PROJECTS[selected] : null
    if (project) {
      destination.set(project[0] + 1.5, 3.2, project[2] + 5.3)
      target.set(project[0], 1.65, project[2])
    } else {
      destination.fromArray(CAMERAS[currentZone])
      target.fromArray(CENTERS[currentZone])
      target.y += 1.65
    }
    if (!reduced && playing) {
      destination.x += state.pointer.x * 0.32
      destination.y += state.pointer.y * 0.18
    }
    const alpha = reduced ? 1 : 1 - Math.exp(-3.2 * Math.min(delta, 0.1))
    camera.position.lerp(destination, alpha)
    look.current.lerp(target, alpha)
    camera.lookAt(look.current)
  })
  return null
}

export default function Universe({ zone, selected, playing, reduced, quality, onSelect, onReady }: UniverseProps) {
  const high = quality === 'high'
  const selectProject = (index: number) => { if (zone === 2) onSelect(index) }
  const contact = useRef<Group>(null)
  const ready = useRef(onReady)
  useEffect(() => { ready.current() }, [])
  useFrame((_, delta) => {
    if (contact.current && playing && !reduced) contact.current.rotation.y += Math.min(delta, 0.1) * 0.13
  })
  const background = useMemo(() => new Color('#080611'), [])
  return <>
    <color attach="background" args={[background]} />
    <fog attach="fog" args={['#080611', 22, 65]} />
    <CameraRig zone={zone} selected={selected} reduced={reduced} playing={playing} />
    <ambientLight intensity={0.65} color="#a99acb" />
    <hemisphereLight args={['#bbb1ef', '#110b20', 1.25]} />
    <directionalLight position={[4, 12, 6]} intensity={2.5} color="#d5c5ff" />
    <pointLight position={[-6, 4, -5]} intensity={45} distance={23} color={PURPLE} />
    <pointLight position={[8, 4, -12]} intensity={50} distance={24} color="#658dff" />
    <pointLight position={[0, 5, -25]} intensity={65} distance={23} color={PURPLE} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, -15]}>
      <planeGeometry args={[65, 85]} />
      {high ? <MeshReflectorMaterial resolution={512} mirror={0.65} mixBlur={2} mixStrength={22}
        blur={[256, 64]} depthScale={0.3} minDepthThreshold={0.4} maxDepthThreshold={1.4}
        color="#171020" metalness={0.65} roughness={0.3} />
        : <meshStandardMaterial color="#171020" metalness={0.55} roughness={0.42} />}
    </mesh>
    <Block at={[0, 4, -41]} size={[38, 8, 0.4]} color="#100c1b" />
    {[-1, 1].map(side => <group key={side}>
      <Block at={[side * 19, 4, -16]} size={[0.4, 8, 50]} color="#100c1b" />
      {[-2, -10, -18, -26, -34].map(z => <group key={z}>
        <Block at={[side * 17.5, 3.5, z]} size={[0.5, 7, 0.6]} color="#21182e" />
        <Block at={[side * 17.2, 3.5, z + 0.32]} size={[0.035, 5.5, 0.035]} glow={PURPLE} />
      </group>)}
      <Block at={[side * 7.6, 0.006, -17]} size={[0.025, 0.012, 46]} glow="#63438e" />
      <Block at={[side * 4, 6.6, -17]} size={[0.07, 0.06, 46]} glow="#b89bdc" />
    </group>)}
    {[-4, -12, -20, -28, -36].map(z => <group key={z}>
      <Block at={[0, 6.8, z]} size={[35, 0.24, 0.25]} color="#20192c" />
      <Block at={[0, 6.65, z]} size={[14, 0.035, 0.07]} glow="#baa2db" />
    </group>)}
    <Portal at={[0, 0, -2.5]} width={8} />
    <Portal at={[-10, 0, -10]} width={6} height={5} />
    <Portal at={[10, 0, -10]} width={6} height={5} />
    <Portal at={[0, 0, -25]} width={15} />
    <Portal at={[0, 0, -36]} width={7} />
    <Pedestal width={4.3} depth={4.3} />
    <Identity high={high} />
    <Orbit playing={playing} reduced={reduced} />
    <Label text="CREATIVE DEVELOPER / SYSTEMS BUILDER" at={[0, 4.6, -0.5]} width={6.3} height={0.32} />
    <Label text="DIGITAL EXPERIENCES. REAL-WORLD IMPACT." at={[0, 0.95, 2.4]} width={4.8} height={0.25} />
    <group position={CENTERS[1]}>
      <Pedestal width={4.6} depth={3} />
      <group position={[-0.6, 1.95, 0]} rotation={[0, 0.12, 0]}>
        <Dashboard width={3.1} height={1.9} />
        <Block at={[0, -1.06, -0.04]} size={[0.15, 0.4, 0.15]} color="#73637e" />
        <Block at={[0, -1.25, 0.15]} size={[1.2, 0.06, 0.6]} />
      </group>
      <group position={[1.5, 1.65, 0.35]} rotation={[0, -0.25, 0]}>
        <Block size={[0.76, 1.5, 0.12]} color="#746781" />
        <Dashboard at={[0, 0, 0.075]} width={0.66} height={1.3} />
      </group>
      <Label text="01 / ABOUT THE BUILDER" at={[0, 4.1, 0]} width={4.8} />
      <Label text="WEB / INTERFACES / EXPERIENCES" at={[0, 0.95, 1.68]} width={4} height={0.25} />
    </group>
    <group position={CENTERS[3]}>
      <Pedestal width={4.6} depth={3} accent={CYAN} />
      <PCB />
      <Label text="03 / CONNECTED INTELLIGENCE" at={[0, 4.1, 0]} width={5} color={CYAN} />
      <Label text="ESP32 / SENSORS / AUTOMATION" at={[0, 0.95, 1.68]} width={4} height={0.25} />
      <Rod from={[-1.2, 0.8, 0.5]} to={[-1.2, 1.3, 0.5]} color={CYAN} radius={0.03} />
      <Rod from={[1.2, 0.8, 0.5]} to={[1.2, 1.3, 0.5]} color={CYAN} radius={0.03} />
    </group>
    <Label text="02 / SELECTED SYSTEMS" at={[0, 4.7, -23]} width={6} />
    <Exhibit index={0} selected={selected === 0} onSelect={selectProject} playing={playing} reduced={reduced}><Laptop /></Exhibit>
    <Exhibit index={1} selected={selected === 1} onSelect={selectProject} playing={playing} reduced={reduced}><Cabinet /></Exhibit>
    <Exhibit index={2} selected={selected === 2} onSelect={selectProject} playing={playing} reduced={reduced}><Tank /></Exhibit>
    <Contact phase={contact} />
  </>
}
