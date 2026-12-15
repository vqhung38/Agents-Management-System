import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Line, OrbitControls, RoundedBox } from '@react-three/drei'
import { CanvasTexture, SRGBColorSpace, Vector3, type Group, type Mesh, type MeshStandardMaterial } from 'three'
import type { Agent, AgentStatus, SeatRole } from '@/types'
import { AGENT_STATUS, SEAT_ROLES, TEAM_SEAT_ORDER } from '@/lib/constants'

/* ============================================================
 * Bố cục không gian
 *  - PM ngồi trên bục ở đầu phòng (z âm), quay mặt về phía đội.
 *  - 6 vị trí của đội agents xếp 2 hàng x 3 cột, quay mặt về phía PM.
 * ============================================================ */
type Vec3 = [number, number, number]

const PM_POS: Vec3 = [0, 0, -7]
const TEAM_POS: Record<Exclude<SeatRole, 'pm'>, Vec3> = {
  analysis: [-5.5, 0, 0.5],
  design: [0, 0, 0.5],
  development: [5.5, 0, 0.5],
  architecture: [-5.5, 0, 5.5],
  testing: [0, 0, 5.5],
  documentation: [5.5, 0, 5.5],
}
const PLATFORM_H = 0.35

export interface SeatView {
  role: SeatRole
  agent: Agent | null
  openTasks: number
}

interface Props {
  projectName: string
  seats: SeatView[]
  selected: SeatRole | null
  onSelect: (role: SeatRole | null) => void
}

export default function OfficeScene({ projectName, seats, selected, onSelect }: Props) {
  const byRole = useMemo(() => new Map(seats.map((s) => [s.role, s])), [seats])
  const pm = byRole.get('pm')!
  const [hovered, setHovered] = useState<SeatRole | null>(null)
  const labelRefs = useRef(new Map<SeatRole, HTMLDivElement>())

  return (
    <div className="relative h-full w-full overflow-hidden">
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ position: [0, 10.5, 16.5], fov: 45 }}
      onPointerMissed={() => onSelect(null)}
    >
      <color attach="background" args={['#eef2ff']} />
      <fog attach="fog" args={['#eef2ff', 28, 48]} />

      <ambientLight intensity={0.65} />
      <hemisphereLight args={['#ffffff', '#c7d2fe', 0.5]} />
      <directionalLight
        position={[8, 16, 10]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
      />

      <Room projectName={projectName} />

      {/* Bục Product Manager */}
      <group position={PM_POS}>
        <mesh position={[0, PLATFORM_H / 2, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[2.8, 3, PLATFORM_H, 48]} />
          <meshStandardMaterial color="#e0e7ff" />
        </mesh>
        <mesh position={[0, PLATFORM_H + 0.005, 0]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[2.55, 2.7, 64]} />
          <meshStandardMaterial color={SEAT_ROLES.pm.hex} />
        </mesh>
      </group>
      <Workstation
        seat={pm}
        position={[PM_POS[0], PLATFORM_H, PM_POS[2]]}
        rotationY={0}
        lead
        selected={selected === 'pm'}
        hovered={hovered === 'pm'}
        onHover={setHovered}
        onSelect={onSelect}
      />

      {/* Đội AI Agents */}
      {TEAM_SEAT_ORDER.map((role) => {
        const pos = TEAM_POS[role as keyof typeof TEAM_POS]
        return (
          <group key={role}>
            <Connection from={[PM_POS[0], 0.02, PM_POS[2] + 2.9]} to={[pos[0], 0.02, pos[2] - 1.9]} color={SEAT_ROLES[role].hex} active={!!byRole.get(role)?.agent} />
            <Workstation
              seat={byRole.get(role)!}
              position={pos}
              rotationY={Math.PI}
              selected={selected === role}
              hovered={hovered === role}
              onHover={setHovered}
              onSelect={onSelect}
            />
          </group>
        )
      })}

      <ContactShadows position={[0, 0.01, 0]} opacity={0.25} scale={40} blur={2.5} far={6} />
      <OrbitControls
        target={[0, 0.6, -0.3]}
        enablePan={false}
        minDistance={9}
        maxDistance={32}
        minPolarAngle={0.3}
        maxPolarAngle={1.3}
        minAzimuthAngle={-0.9}
        maxAzimuthAngle={0.9}
        enableDamping
      />
      <LabelProjector refs={labelRefs} />
    </Canvas>

    {/* Nhãn nổi: DOM thường, vị trí được cập nhật mỗi frame bởi LabelProjector */}
    <div className="pointer-events-none absolute inset-0">
      {seats.map((seat) => {
        const role = SEAT_ROLES[seat.role]
        const active = selected === seat.role || hovered === seat.role
        const status: AgentStatus = seat.agent?.status ?? 'offline'
        return (
          <div
            key={seat.role}
            ref={(el) => { if (el) labelRefs.current.set(seat.role, el); else labelRefs.current.delete(seat.role) }}
            className="absolute left-0 top-0 will-change-transform"
            style={{ visibility: 'hidden' }}
          >
            <button
              onClick={() => onSelect(seat.role)}
              onPointerEnter={() => setHovered(seat.role)}
              onPointerLeave={() => setHovered(null)}
              className={`pointer-events-auto -translate-x-1/2 -translate-y-full cursor-pointer select-none whitespace-nowrap rounded-lg bg-white/95 px-2 py-1 text-center leading-tight transition-transform ${active ? 'scale-110' : ''}`}
              style={{ boxShadow: `0 0 0 ${active ? 2 : 1}px ${active ? role.hex : '#e2e8f0'}, 0 4px 10px rgb(15 23 42 / 0.12)` }}
            >
              <div className="text-[9px] font-bold uppercase tracking-wider" style={{ color: role.hex }}>
                {seat.role === 'pm' && '★ '}
                {role.label}
              </div>
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-slate-800">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: AGENT_STATUS[status].hex }} />
                {seat.agent?.name ?? 'Trống'}
              </div>
            </button>
          </div>
        )
      })}
    </div>
    </div>
  )
}

/** Điểm neo nhãn (toạ độ thế giới) cho từng vị trí */
const LABEL_ANCHORS: Record<SeatRole, Vector3> = {
  pm: new Vector3(PM_POS[0], 3.75, PM_POS[2]),
  ...(Object.fromEntries(
    Object.entries(TEAM_POS).map(([r, p]) => [r, new Vector3(p[0], 2.6, p[2])]),
  ) as Record<Exclude<SeatRole, 'pm'>, Vector3>),
}

/** Chiếu điểm neo 3D sang toạ độ màn hình và ghi thẳng vào style (không re-render React) */
function LabelProjector({ refs }: { refs: React.RefObject<Map<SeatRole, HTMLDivElement>> }) {
  const { camera, size } = useThree()
  const v = useMemo(() => new Vector3(), [])
  useFrame(() => {
    refs.current.forEach((el, role) => {
      v.copy(LABEL_ANCHORS[role]).project(camera)
      const visible = v.z < 1
      el.style.visibility = visible ? 'visible' : 'hidden'
      if (!visible) return
      const x = ((v.x + 1) / 2) * size.width
      const y = ((1 - v.y) / 2) * size.height
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`
      el.style.zIndex = String(Math.round((1 - v.z) * 10000))
    })
  })
  return null
}

/* ---------------- Phòng: sàn, tường, cây trang trí ---------------- */
function Room({ projectName }: { projectName: string }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      <gridHelper args={[30, 30, '#cbd5e1', '#e2e8f0']} position={[0, 0.005, 0]} />

      {/* Tường sau + bảng dự án */}
      <mesh position={[0, 2, -10.2]} receiveShadow>
        <boxGeometry args={[24, 4, 0.3]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <ProjectBoard name={projectName} />

      {([[-10, -8.5], [10, -8.5], [-11, 7], [11, 7]] as const).map(([x, z]) => (
        <Plant key={`${x}${z}`} position={[x, 0, z]} />
      ))}
    </group>
  )
}

/* Bảng tên dự án trên tường: vẽ chữ bằng canvas 2D (hỗ trợ tiếng Việt, không cần tải font) */
function ProjectBoard({ name }: { name: string }) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 292
    const tex = new CanvasTexture(c)
    tex.colorSpace = SRGBColorSpace
    return tex
  }, [])
  useEffect(() => {
    const c = texture.image as HTMLCanvasElement
    const g = c.getContext('2d')!
    const grad = g.createLinearGradient(0, 0, c.width, c.height)
    grad.addColorStop(0, '#312e81')
    grad.addColorStop(1, '#1e1b4b')
    g.fillStyle = grad
    g.fillRect(0, 0, c.width, c.height)
    g.textAlign = 'center'
    g.fillStyle = '#a5b4fc'
    g.font = '600 34px Inter, system-ui, sans-serif'
    g.fillText('D Ự   Á N', c.width / 2, 100)
    g.fillStyle = '#ffffff'
    g.font = '700 76px Inter, system-ui, sans-serif'
    g.fillText(name, c.width / 2, 200, c.width - 80)
    texture.needsUpdate = true
  }, [name, texture])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <mesh position={[-6.2, 2.4, -10]}>
      <planeGeometry args={[6, 1.7]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}

function Plant({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.28, 0.6, 16]} />
        <meshStandardMaterial color="#e2e8f0" />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <icosahedronGeometry args={[0.65, 1]} />
        <meshStandardMaterial color="#4ade80" flatShading />
      </mesh>
    </group>
  )
}

/* ---------------- Dây nối PM -> vị trí (nét đứt chuyển động) ---------------- */
function Connection({ from, to, color, active }: { from: Vec3; to: Vec3; color: string; active: boolean }) {
  const ref = useRef<{ material: { dashOffset: number } }>(null)
  useFrame((_, dt) => {
    if (ref.current && active) ref.current.material.dashOffset -= dt * 0.8
  })
  const mid: Vec3 = [(from[0] + to[0]) / 2, 0.02, (from[2] + to[2]) / 2 - 0.6]
  return (
    <Line
      ref={ref as never}
      points={[from, mid, to]}
      color={color}
      lineWidth={2}
      dashed
      dashSize={0.35}
      gapSize={0.25}
      transparent
      opacity={active ? 0.85 : 0.25}
    />
  )
}

/* ---------------- Một vị trí làm việc (thảm + bàn + ghế + agent + nhãn) ---------------- */
function Workstation({ seat, position, rotationY, lead, selected, hovered, onHover, onSelect }: {
  seat: SeatView
  position: Vec3
  rotationY: number
  lead?: boolean
  selected: boolean
  hovered: boolean
  onHover: (r: SeatRole | null) => void
  onSelect: (r: SeatRole) => void
}) {
  const role = SEAT_ROLES[seat.role]
  const agent = seat.agent
  const status: AgentStatus = agent?.status ?? 'offline'
  const working = !!agent && (status === 'busy' || status === 'active')
  const scale = lead ? 1.15 : 1

  return (
    <group
      position={position}
      onClick={(e) => { e.stopPropagation(); onSelect(seat.role) }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(seat.role); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { onHover(null); document.body.style.cursor = 'auto' }}
    >
      {/* Thảm màu vai trò */}
      {!lead && (
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <cylinderGeometry args={[1.9, 1.9, 0.03, 48]} />
          <meshStandardMaterial color={role.hex} transparent opacity={hovered || selected ? 0.32 : 0.16} />
        </mesh>
      )}
      <SelectionRing visible={selected} color={role.hex} radius={lead ? 2.35 : 2.05} />

      <group rotation-y={rotationY} scale={scale}>
        <Desk color={role.hex} lit={!!agent && status !== 'offline'} wide={lead} />
        <Chair />
        {agent ? <Figure color={role.hex} working={working} status={status} /> : <EmptySeatMarker color={role.hex} />}
      </group>

    </group>
  )
}

function SelectionRing({ visible, color, radius }: { visible: boolean; color: string; radius: number }) {
  const ref = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const s = 1 + Math.sin(clock.elapsedTime * 4) * 0.04
    ref.current.scale.set(s, s, 1)
  })
  if (!visible) return null
  return (
    <mesh ref={ref} position={[0, 0.04, 0]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[radius - 0.12, radius, 64]} />
      <meshBasicMaterial color={color} />
    </mesh>
  )
}

/* Toạ độ cục bộ: agent ở gốc, quay mặt về +z, bàn ở phía trước (+z). */
function Desk({ color, lit, wide }: { color: string; lit: boolean; wide?: boolean }) {
  const w = wide ? 2.4 : 1.7
  const screen = useRef<MeshStandardMaterial>(null)
  useFrame(({ clock }) => {
    if (screen.current) screen.current.emissiveIntensity = lit ? 0.75 + Math.sin(clock.elapsedTime * 2) * 0.15 : 0
  })
  return (
    <group position={[0, 0, 0.95]}>
      <RoundedBox args={[w, 0.07, 0.85]} radius={0.03} position={[0, 0.8, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#ffffff" />
      </RoundedBox>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
        <mesh key={`${sx}${sz}`} position={[sx! * (w / 2 - 0.08), 0.4, sz! * 0.34]} castShadow>
          <boxGeometry args={[0.06, 0.8, 0.06]} />
          <meshStandardMaterial color="#94a3b8" />
        </mesh>
      ))}
      {/* Màn hình (mặt sáng quay về phía agent) */}
      <group position={[0, 1.22, 0.18]}>
        <RoundedBox args={[wide ? 1.3 : 0.85, 0.52, 0.05]} radius={0.02} castShadow>
          <meshStandardMaterial color="#1e293b" />
        </RoundedBox>
        <mesh position={[0, 0, -0.03]} rotation-y={Math.PI}>
          <planeGeometry args={[wide ? 1.2 : 0.76, 0.43]} />
          <meshStandardMaterial ref={screen} color="#0f172a" emissive={color} emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[0, -0.33, 0.02]}>
          <boxGeometry args={[0.06, 0.18, 0.06]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      </group>
      {/* Bàn phím */}
      <mesh position={[0, 0.845, -0.15]}>
        <boxGeometry args={[0.5, 0.02, 0.16]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>
      {/* Cốc */}
      <mesh position={[w / 2 - 0.25, 0.9, -0.1]} castShadow>
        <cylinderGeometry args={[0.06, 0.05, 0.12, 12]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  )
}

function Chair() {
  return (
    <group>
      <RoundedBox args={[0.62, 0.09, 0.6]} radius={0.04} position={[0, 0.5, 0]} castShadow>
        <meshStandardMaterial color="#475569" />
      </RoundedBox>
      <RoundedBox args={[0.62, 0.75, 0.08]} radius={0.04} position={[0, 0.92, -0.3]} castShadow>
        <meshStandardMaterial color="#475569" />
      </RoundedBox>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.45, 8]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.05, 16]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>
    </group>
  )
}

/* Agent dạng low-poly: thân màu vai trò, đèn trạng thái trên đầu, gõ phím khi đang làm việc */
function Figure({ color, working, status }: { color: string; working: boolean; status: AgentStatus }) {
  const body = useRef<Group>(null)
  const armL = useRef<Group>(null)
  const armR = useRef<Group>(null)
  const light = useRef<MeshStandardMaterial>(null)
  const phase = useMemo(() => Math.random() * 10, [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase
    if (armL.current && armR.current) {
      const typing = working ? 0.12 : 0
      armL.current.rotation.x = -1.15 + Math.sin(t * 14) * typing
      armR.current.rotation.x = -1.15 + Math.cos(t * 14) * typing
    }
    if (body.current) body.current.position.y = working ? Math.sin(t * 2) * 0.015 : 0
    if (light.current) {
      light.current.emissiveIntensity =
        status === 'error' ? (Math.sin(t * 8) > 0 ? 2 : 0.2) : status === 'busy' ? 1 + Math.sin(t * 3) * 0.5 : 1
    }
  })

  return (
    <group ref={body}>
      {/* Chân (tư thế ngồi) */}
      {[-0.13, 0.13].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.6, 0.22]} castShadow>
            <boxGeometry args={[0.17, 0.15, 0.5]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[x, 0.3, 0.44]} castShadow>
            <boxGeometry args={[0.15, 0.55, 0.15]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>
      ))}
      {/* Thân */}
      <mesh position={[0, 1.05, 0]} castShadow>
        <capsuleGeometry args={[0.27, 0.42, 8, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Tay */}
      {[[-0.34, armL] as const, [0.34, armR] as const].map(([x, ref]) => (
        <group key={x} ref={ref} position={[x, 1.28, 0]} rotation-x={-1.15}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <capsuleGeometry args={[0.07, 0.36, 4, 8]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      ))}
      {/* Đầu robot */}
      <RoundedBox args={[0.46, 0.4, 0.4]} radius={0.12} position={[0, 1.72, 0]} castShadow>
        <meshStandardMaterial color="#f1f5f9" />
      </RoundedBox>
      <mesh position={[0, 1.73, 0.195]}>
        <boxGeometry args={[0.34, 0.14, 0.02]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {[-0.08, 0.08].map((x) => (
        <mesh key={x} position={[x, 1.73, 0.21]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} />
        </mesh>
      ))}
      {/* Ăng-ten + đèn trạng thái */}
      <mesh position={[0, 2.0, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.18, 6]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
      <mesh position={[0, 2.12, 0]}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshStandardMaterial ref={light} color={AGENT_STATUS[status].hex} emissive={AGENT_STATUS[status].hex} emissiveIntensity={1} />
      </mesh>
    </group>
  )
}

function EmptySeatMarker({ color }: { color: string }) {
  const ref = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.rotation.y = clock.elapsedTime
    ref.current.position.y = 1.3 + Math.sin(clock.elapsedTime * 2) * 0.08
  })
  return (
    <mesh ref={ref} position={[0, 1.3, 0]}>
      <octahedronGeometry args={[0.25]} />
      <meshStandardMaterial color={color} transparent opacity={0.55} wireframe />
    </mesh>
  )
}
