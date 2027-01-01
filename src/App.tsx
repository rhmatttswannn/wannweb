import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Cpu, Pause, Play, X } from 'lucide-react'
import './App.css'

const Universe = lazy(() => import('./Universe'))
const zones = [
  { name: 'Home', label: '01 / MAIN IDENTITY', title: 'Building beyond\nthe screen.', description: 'Saya Rohmat Setiawan. Web Developer & IoT Engineer. Menjembatani pengalaman digital dengan dunia fisik, satu ide pada satu waktu.', tags: ['WEB DEVELOPMENT', 'IoT ENGINEERING'] },
  { name: 'About', label: '02 / WEB DEVELOPMENT', title: 'Digital ideas.\nReal possibilities.', description: 'Ruang personal untuk mengeksplorasi antarmuka web, sistem informasi, dan koneksi antara software dengan perangkat. Pilih sebuah zona untuk mengenal dunia ini lebih dekat.', tags: ['INTERFACE', 'APPLICATION', 'CONNECTED SYSTEMS'] },
  { name: 'Projects', label: '03 / PROJECT SHOWCASE', title: 'Technology\nwith purpose.', description: 'Dekati objek untuk menjelajahi representasi NAMBASO, Smart ATS-AMF, dan Medical Waste Monitoring.', tags: ['SELECT AN EXHIBIT'] },
  { name: 'Skills', label: '04 / IoT ENGINEERING', title: 'From code\nto connection.', description: 'Eksplorasi teknologi yang menghubungkan aplikasi web, mikrokontroler, sensor, serta monitoring perangkat dalam satu pengalaman.', tags: ['WEB SYSTEMS', 'ESP32', 'SENSORS', 'MONITORING'] },
  { name: 'Contact', label: '05 / CONTACT TERMINAL', title: 'Let’s connect\nthe next idea.', description: 'Kolaborasi dimulai dari sebuah percakapan. Kanal kontak personal akan ditambahkan setelah alamat dan akun resmi tersedia.', tags: ['OPEN A NEW CONNECTION'] },
]
const projects = [
  { name: 'NAMBASO', category: 'WEB APPLICATION', description: 'Representasi aplikasi web melalui laptop dan panel dashboard. Detail fitur, peran pengembangan, dan tautan demo belum ditambahkan.', parts: ['Laptop & dashboard', 'Antarmuka aplikasi web'] },
  { name: 'Smart ATS-AMF', category: 'CONTROL & AUTOMATION', description: 'Representasi panel kontrol kelistrikan ATS-AMF. Model ini merupakan ilustrasi visual, bukan skema instalasi atau spesifikasi perangkat sebenarnya.', parts: ['Panel kontrol', 'Indikator & modul koneksi'] },
  { name: 'Medical Waste Monitoring', category: 'IoT MONITORING', description: 'Representasi tangki, sensor, dan visualisasi monitoring limbah cair medis. Data pada display bersifat ilustratif, bukan hasil pengukuran nyata.', parts: ['Tangki & sensor', 'Panel monitoring ilustratif'] },
]

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <div className="scene-fallback">Scene 3D tidak dapat ditampilkan. Menu dan informasi proyek tetap tersedia.</div> : this.props.children }
}

function App() {
  const [zone, setZone] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [ready, setReady] = useState(false)
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [quality, setQuality] = useState<'low' | 'high'>(() => window.innerWidth < 768 ? 'low' : 'high')
  const sections = useRef<(HTMLElement | null)[]>([])
  const detail = useRef<HTMLDialogElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => { setReduced(media.matches); setPlaying(!media.matches) }
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) { setZone(Number((entry.target as HTMLElement).dataset.zone)); setSelected(null) }
    }, { threshold: 0.55 })
    sections.current.forEach((section) => { if (section) observer.observe(section) })
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (selected !== null) { returnFocus.current = document.activeElement as HTMLElement; detail.current?.showModal() }
    else { detail.current?.close(); returnFocus.current?.focus() }
  }, [selected])
  const navigate = (index: number) => {
    setSelected(null)
    sections.current[index]?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' })
  }
  return <main className="experience">
    <div className="world" aria-hidden="true">
      <SceneBoundary><Suspense fallback={<div className="scene-loading">W / INITIALIZING UNIVERSE…</div>}>
        <Canvas dpr={quality === 'high' ? [1, 1.5] : 1} camera={{ position: [0, 5, 15], fov: 45 }} gl={{ antialias: true }} fallback={<div className="scene-fallback">WebGL tidak tersedia. Gunakan navigasi untuk menjelajahi portofolio.</div>}>
          <Universe zone={zone} selected={selected} playing={playing} reduced={reduced} quality={quality} onSelect={setSelected} onReady={() => setReady(true)} />
        </Canvas>
      </Suspense></SceneBoundary>
    </div>
    <div className="vignette" />
    <header className="header">
      <button className="wordmark" onClick={() => navigate(0)} aria-label="Wann — Home">w<span>ann /</span></button>
      <nav aria-label="Navigasi universe">{zones.map((item, index) => <button key={item.name} aria-current={zone === index ? 'page' : undefined} className={zone === index ? 'active' : ''} onClick={() => navigate(index)}>{item.name}</button>)}</nav>
      <div className="header-tools"><button onClick={() => setPlaying(!playing)} aria-label={playing ? 'Jeda animasi' : 'Putar animasi'} aria-pressed={!playing}>{playing ? <Pause size={14} /> : <Play size={14} />}</button><label>Kualitas<select value={quality} onChange={(event) => setQuality(event.target.value as 'low' | 'high')}><option value="low">Hemat</option><option value="high">Tinggi</option></select></label></div>
    </header>
    <aside className="zone-rail" aria-label="Posisi di universe">{zones.map((item, index) => <button key={item.name} aria-label={`Ke ${item.name}`} aria-current={zone === index ? 'step' : undefined} className={zone === index ? 'current' : ''} onClick={() => navigate(index)}><span>0{index + 1}</span><i /></button>)}</aside>
    <div className="scene-status"><i /> {ready ? 'UNIVERSE / EXPLORE' : 'PERSONAL UNIVERSE'}<span>WEB DEVELOPER + IoT ENGINEER</span></div>
    <div className="chapters">{zones.map((item, index) => <section key={item.name} id={item.name.toLowerCase()} data-zone={index} ref={(node) => { sections.current[index] = node }} className="chapter" aria-labelledby={`title-${index}`}>
      <div className="chapter-copy"><p className="eyebrow"><span />{item.label}</p><h1 id={`title-${index}`}>{item.title.split('\n').map((line, lineIndex) => <span key={line} className={lineIndex ? 'accent' : ''}>{line}</span>)}</h1><p className="description">{item.description}</p>
        <div className="tags">{item.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
        {index === 0 && <button className="primary" onClick={() => navigate(1)}>Explore my universe <ArrowUpRight size={16} /></button>}
        {index === 1 && <button className="primary" onClick={() => navigate(2)}>Kunjungi galeri proyek <ArrowUpRight size={16} /></button>}
        {index === 2 && <div className="project-list">{projects.map((project, projectIndex) => <button key={project.name} onClick={() => setSelected(projectIndex)}><span>0{projectIndex + 1}</span>{project.name}<ArrowUpRight size={14} /></button>)}<small>Model konseptual · bukan dokumentasi teknis final</small></div>}
        {index === 3 && <div className="skill-note"><Cpu size={18} /><span>Software meets the physical world.</span></div>}
        {index === 4 && <p className="contact-note">Kontak belum dikonfigurasi. Tidak ada tautan demo atau akun fiktif.</p>}
      </div>
    </section>)}</div>
    <footer className="journey-bar"><span className="journey-title">WANN / PERSONAL 3D UNIVERSE</span><span className="scroll-hint"><ArrowDown size={13} /> SCROLL TO EXPLORE</span><div className="journey-arrows"><button disabled={zone === 0} aria-label="Zona sebelumnya" onClick={() => navigate(zone - 1)}><ArrowLeft size={16} /></button><span>0{zone + 1} / 05</span><button disabled={zone === 4} aria-label="Zona berikutnya" onClick={() => navigate(zone + 1)}><ArrowRight size={16} /></button></div></footer>
    <dialog className="project-dialog" ref={detail} aria-labelledby="project-title" onCancel={() => setSelected(null)} onClose={() => setSelected(null)}>
      {selected !== null && <><button className="close-detail" aria-label="Tutup detail dan kembali ke galeri" onClick={() => setSelected(null)} autoFocus><X size={20} /></button><p className="eyebrow">PROJECT ARCHIVE / 0{selected + 1}</p><h2 id="project-title">{projects[selected].name}</h2><p className="project-type">{projects[selected].category}</p><p>{projects[selected].description}</p><ul>{projects[selected].parts.map((part) => <li key={part}>{part}</li>)}</ul><small>Visualisasi konsep. Spesifikasi, hasil, dan tautan asli menunggu data pemilik portofolio.</small><button className="primary" onClick={() => setSelected(null)}>Kembali ke galeri <ArrowRight size={16} /></button></>}
    </dialog>
  </main>
}
export default App
