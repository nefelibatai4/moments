import { useCallback, useEffect, useRef, useState } from 'react'
import './authlab.css'

/**
 * 登录页风格实验（2026-11-27）
 *
 * 为什么要做成四宫格：使用者要的是「磨砂 vs 纯色」「鼠标克制 vs 明显」两个维度，
 * 光用文字描述选不出来，所以直接把 2×2 摆在一页，点哪格都能全屏看。
 *
 * 两条硬约束（和全站一致）：
 *   ① 零依赖：光斑位移用 CSS 变量 + rAF，不引第三方动效库；
 *   ② 尊重系统设置：`prefers-reduced-motion` 或触屏（没有鼠标）时一律静止，
 *      否则等于替使用者决定"我要动画"。
 *
 * 这里只画**假的**登录卡片：不接 Supabase、不读钥匙、不写任何数据。
 * 挑中之后要落到正式登录页，那是 src/pages/ 的事，需要另行确认。
 */

const VARIANTS = [
  { id: 'a', name: '磨砂 · 克制', frosted: true, tier: 'subtle', desc: '毛玻璃卡片，光斑几乎不动，倾斜不到 1 度。' },
  { id: 'b', name: '磨砂 · 明显', frosted: true, tier: 'strong', desc: '同样毛玻璃，但光斑跟着鼠标走得很清楚，卡片有立体感。' },
  { id: 'c', name: '纯色 · 克制', frosted: false, tier: 'subtle', desc: '现在的纯色卡片，只加了一点点随鼠标的位移。' },
  { id: 'd', name: '纯色 · 明显', frosted: false, tier: 'strong', desc: '纯色卡片 + 明显视差，最接近"会跟着你动"的那种。' },
]

const TILT_DEG = 1.2      // 克制档的最大倾斜
const TILT_DEG_STRONG = 5.5
const SHIFT_PX = 10       // 克制档光斑最大位移
const SHIFT_PX_STRONG = 34

function useMotionAllowed() {
  const [allowed, setAllowed] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarse = window.matchMedia('(pointer: coarse)')
    const update = () => setAllowed(!mq.matches && !coarse.matches)
    update()
    mq.addEventListener('change', update)
    coarse.addEventListener('change', update)
    return () => {
      mq.removeEventListener('change', update)
      coarse.removeEventListener('change', update)
    }
  }, [])
  return allowed
}

function Stage({ variant, live }) {
  const ref = useRef(null)
  const raf = useRef(0)
  const next = useRef({ x: 0, y: 0 })

  const apply = useCallback(() => {
    raf.current = 0
    const el = ref.current
    if (!el) return
    const strong = variant.tier === 'strong'
    const shift = strong ? SHIFT_PX_STRONG : SHIFT_PX
    const tilt = strong ? TILT_DEG_STRONG : TILT_DEG
    el.style.setProperty('--mx', `${(next.current.x * shift).toFixed(1)}px`)
    el.style.setProperty('--my', `${(next.current.y * shift).toFixed(1)}px`)
    el.style.setProperty('--ry', `${(next.current.x * tilt).toFixed(2)}deg`)
    el.style.setProperty('--rx', `${(-next.current.y * tilt).toFixed(2)}deg`)
    el.style.setProperty('--hx', `${(50 + next.current.x * 40).toFixed(1)}%`)
    el.style.setProperty('--hy', `${(50 + next.current.y * 40).toFixed(1)}%`)
  }, [variant.tier])

  const onMove = useCallback((e) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    next.current = {
      x: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)),
      y: Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)),
    }
    if (!raf.current) raf.current = requestAnimationFrame(apply)
  }, [apply])

  const onLeave = useCallback(() => {
    next.current = { x: 0, y: 0 }
    if (!raf.current) raf.current = requestAnimationFrame(apply)
  }, [apply])

  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current) }, [])

  const handlers = live
    ? { onPointerMove: onMove, onPointerLeave: onLeave }
    : {}

  return (
    <div
      ref={ref}
      className="authlab-stage"
      data-frosted={variant.frosted ? 'yes' : 'no'}
      data-live={live ? 'yes' : 'no'}
      {...handlers}
    >
      <span className="authlab-blob b1" aria-hidden="true" />
      <span className="authlab-blob b2" aria-hidden="true" />
      <div className="authlab-card">
        <span className="authlab-sheen" aria-hidden="true" />
        <h4>登录</h4>
        <div className="authlab-field">邮箱</div>
        <div className="authlab-field">密码</div>
        <div className="authlab-submit">登录</div>
        <p className="authlab-hint">没有账号？去注册</p>
      </div>
    </div>
  )
}

export default function AuthLab({ onExit }) {
  const live = useMotionAllowed()
  const [full, setFull] = useState(null)
  const active = VARIANTS.find((v) => v.id === full)

  useEffect(() => {
    if (!full) return
    const onKey = (e) => { if (e.key === 'Escape') setFull(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [full])

  return (
    <div className="authlab" data-lab-page>
      <header className="authlab-head">
        <div>
          <p className="authlab-eyebrow">MOMENTS · LAB · 登录页</p>
          <h2>登录页风格四选一</h2>
          <p className="authlab-lead">
            两个维度各两档：卡片是<b>磨砂玻璃</b>还是<b>纯色</b>，鼠标跟随是<b>克制</b>还是<b>明显</b>。
            鼠标移进格子就能看出差别，点「全屏」看整页效果。
          </p>
        </div>
        <button type="button" className="authlab-exit" onClick={onExit}>返回实验室</button>
      </header>

      {!live && (
        <p className="authlab-note">
          当前设备没有鼠标，或系统开了「减少动态效果」——所以这四格都是静止的。
          想看鼠标跟随，请用桌面浏览器、并关掉系统的减少动态效果。
        </p>
      )}

      <div className="authlab-grid">
        {VARIANTS.map((v) => (
          <section key={v.id} className="authlab-cell" data-variant={v.id}>
            <Stage variant={v} live={live} />
            <footer className="authlab-cell-foot">
              <span className="authlab-cell-name">{v.name}</span>
              <span className="authlab-cell-desc">{v.desc}</span>
              <button type="button" className="authlab-full" onClick={() => setFull(v.id)}>
                全屏
              </button>
            </footer>
          </section>
        ))}
      </div>

      {active && (
        <div className="authlab-overlay" role="dialog" aria-modal="true" aria-label={`${active.name} 全屏预览`}>
          <div className="authlab-overlay-bar">
            <span>{active.name}</span>
            <button type="button" onClick={() => setFull(null)}>关闭（Esc）</button>
          </div>
          <Stage variant={active} live={live} />
        </div>
      )}
    </div>
  )
}
