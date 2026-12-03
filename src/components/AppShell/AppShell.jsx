import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useTheme } from '../../context/ThemeContext.jsx'
import { useMessages } from '../../context/LanguageContext.jsx'
import { LanguageToggle } from '../LanguageToggle/LanguageToggle.jsx'
import styles from './AppShell.module.css'

const links = [
  { to: '/tracks', label: 'tracks' },
  { to: '/discover', label: 'discover' },
  { to: '/dashboard', label: 'dashboard' },
  { to: '/about', label: 'about' },
]

function AppearanceToggle() {
  const { resolvedTheme, setPreference } = useTheme()
  const { t } = useMessages('shell')
  const next = resolvedTheme === 'dark' ? 'light' : 'dark'

  return (
    <button
      type="button"
      className={`${styles.themeToggle} ${resolvedTheme === 'dark' ? styles.toggleDark : ''}`}
      dir="ltr"
      aria-label={t(`modeTo.${next}`)}
      onClick={() => setPreference(next)}
    >
      <span className={styles.toggleIndicator} aria-hidden="true" />
      <svg className={styles.toggleSun} aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </svg>
      <svg className={styles.toggleMoon} aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.9 13.1A9 9 0 0 1 10.9 3.1 9 9 0 1 0 20.9 13.1Z" />
      </svg>
    </button>
  )
}

export function AppShell({ children }) {
  const { t } = useMessages('shell')
  const { status, session } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [adminAccess, setAdminAccess] = useState(null)
  const [signOutError, setSignOutError] = useState(false)
  const accountRef = useRef(null)
  const triggerRef = useRef(null)
  const mobileRef = useRef(null)
  const headerRef = useRef(null)
  useEffect(() => { setMobileOpen(false); setAccountOpen(false) }, [location])
  useEffect(() => {
    if (!accountOpen || !session?.access_token) return undefined
    let active = true
    const token = session.access_token
    setAdminAccess(null)
    import('../../lib/supabase/client.js').then(({ getSupabaseClient }) => getSupabaseClient().rpc('careerx_my_access'))
      .then(({ data, error }) => {
        if (active && !error && ['admin', 'super_admin'].includes(data?.[0]?.role)) setAdminAccess(token)
      }).catch(() => {})
    return () => { active = false }
  }, [accountOpen, session?.access_token])
  useEffect(() => {
    if (!accountOpen) return
    function dismiss(event) { if (!accountRef.current?.contains(event.target)) setAccountOpen(false) }
    function escape(event) { if (event.key === 'Escape') { event.stopPropagation(); setAccountOpen(false); triggerRef.current?.focus() } }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', escape) }
  }, [accountOpen])
  useEffect(() => {
    if (!mobileOpen) return
    function dismiss(event) { if (!headerRef.current?.contains(event.target)) setMobileOpen(false) }
    function escape(event) {
      if (event.key === 'Escape' && !accountOpen) { setMobileOpen(false); mobileRef.current?.focus() }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', escape) }
  }, [mobileOpen, accountOpen])
  async function signOut() {
    if (!window.dispatchEvent(new Event('careerx:before-signout', { cancelable: true }))) return
    setSignOutError(false)
    try {
      const { getSupabaseClient } = await import('../../lib/supabase/client.js')
      const { error } = await getSupabaseClient().auth.signOut()
      if (error) throw error
      setAccountOpen(false); setMobileOpen(false)
    } catch { setSignOutError(true) }
  }
  const user = session?.user
  const name = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || t('account')
  return <div className={styles.shell}>
    <a className={styles.skip} href="#main">{t('skip')}</a>
    <header ref={headerRef} className={[styles.header, (location.pathname === "/" || location.pathname === "/about" || location.pathname === "/tracks" || location.pathname.startsWith("/discover")) && styles.sticky].filter(Boolean).join(" ")}><div className={styles.headerInner}>
      <NavLink to="/" className={styles.brand} lang="en" dir="ltr" end>Career<span className={styles.x}>X</span></NavLink>
      <button ref={mobileRef} type="button" className={styles.mobileTrigger} aria-label={t(mobileOpen ? 'closeMenu' : 'openMenu')} aria-expanded={mobileOpen} aria-controls="site-navigation" onClick={() => setMobileOpen(value => !value)}>{mobileOpen ? '×' : '☰'}</button>
      <div id="site-navigation" className={styles.navigation} data-open={mobileOpen}>
        <nav className={styles.nav} aria-label={t('primary')} onClick={() => setMobileOpen(false)}>
          {links.map(link => <NavLink key={link.to} to={link.to} className={({ isActive }) => [styles.link, isActive && styles.active].filter(Boolean).join(' ')}>{t(link.label)}</NavLink>)}
        </nav>
        <div className={styles.utilities}>
          <AppearanceToggle /><LanguageToggle />
          {status === 'loading' ? <span className={styles.loading} role="status" aria-label={t('loadingAccount')} /> : user ? <div className={styles.account} ref={accountRef}>
            <button ref={triggerRef} type="button" className={styles.accountTrigger} aria-label={t('accountMenu')} aria-expanded={accountOpen} aria-controls="account-menu" onClick={() => setAccountOpen(value => !value)}>
              {user.user_metadata?.avatar_url ? <img src={user.user_metadata.avatar_url} alt="" /> : <span className={styles.avatar}>{name.trim().charAt(0).toLocaleUpperCase()}</span>}<span aria-hidden="true">⌄</span>
            </button>
            {accountOpen ? <div id="account-menu" className={styles.accountMenu}>
              <div className={styles.identity}><strong>{name}</strong>{user.email && name !== user.email ? <span>{user.email}</span> : null}</div>
              <Link to="/auth#profile-settings">{t('myProfile')}</Link>
              <Link to="/dashboard#profile-settings">{t('profile')}</Link>
              <Link to="/auth#account-security">{t('security')}</Link>
              {adminAccess && adminAccess === session?.access_token ? <Link to="/admin">{t('adminDashboard')}</Link> : null}
              <button type="button" onClick={signOut}>{t('signOut')}</button>
              {signOutError ? <span role="alert">{t('signOutError')}</span> : null}
            </div> : null}
          </div> : <div className={styles.guest}><Link to="/auth">{t('signIn')}</Link><Link to="/auth?mode=signup" className={styles.getStarted}>{t('getStarted')}</Link></div>}
        </div>
      </div>
    </div></header>
    <main id="main" className={styles.main}>{children}</main>
    <footer className={styles.footer}><p>{t('footer')}</p><NavLink to="/about" end className={({ isActive }) => [styles.link, isActive && styles.active].filter(Boolean).join(' ')}>{t('about')}</NavLink></footer>
  </div>
}
