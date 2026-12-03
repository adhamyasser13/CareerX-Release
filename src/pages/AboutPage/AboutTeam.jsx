import { useRef, useState } from 'react'
import { Button } from '../../components/Button/Button.jsx'
import { useLanguage, useMessages } from '../../context/LanguageContext.jsx'
import { formatNumber } from '../../i18n/format.js'
import team from '../../data/team.json'
import styles from './AboutPage.module.css'

function TeamContact({ member, t }) {
  const links = [
    ['linkedin', member.linkedin],
    ['github', member.github],
    ['email', member.email ? `mailto:${member.email}` : null],
  ].filter(([, href]) => href)
  if (!links.length) return null
  return (
    <ul className={styles.contacts}>
      {links.map(([type, href]) => <li key={type}><a href={href}>{t(`contact.${type}`)}</a></li>)}
    </ul>
  )
}

export function AboutTeam() {
  const { t } = useMessages('about')
  const { language } = useLanguage()
  const [selected, setSelected] = useState(null)
  const dialog = useRef(null)
  const opener = useRef(null)

  const members = team.map((member, index) => ({
    ...member,
    displayName: member.name?.[language] ?? member.name?.en ?? (member.role === 'leader'
      ? t('teamRoles.leader')
      : t('member', { number: formatNumber(language, index + 1) })),
    bio: member.biography?.[language],
    work: member.contributions?.[language],
  }))
  const current = members.find(({ id }) => id === selected)

  function showDetails(event, member) {
    opener.current = event.currentTarget
    setSelected(member.id)
    dialog.current.showModal()
  }

  return (
    <section id="about-team" aria-labelledby="team-title" className={styles.team}>
      <div className={styles.prose}>
        <h2 id="team-title">{t('team')}</h2>
        <p>{t('teamIntro')}</p>
        <p>{t('teamClose')}</p>
      </div>
      <div className={styles.teamGrid}>
        {members.map((member) => (
          <article key={member.id} className={member.role === 'leader' ? styles.leader : styles.member}>
            {member.image
              ? <img className={styles.avatar} src={member.image} alt="" loading="lazy" />
              : <span className={styles.avatar} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="32" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2" />
                </svg>
              </span>}
            <div>
              {member.name && <p className={styles.role}>{t(`teamRoles.${member.role}`)}</p>}
              <h3><bdi>{member.displayName}</bdi></h3>
              <TeamContact member={member} t={t} />
              {(member.bio || member.work?.length) && (
                <Button variant="secondary" onClick={(event) => showDetails(event, member)}>
                  {t('details', { name: member.displayName })}
                </Button>
              )}
            </div>
          </article>
        ))}
      </div>
      <dialog ref={dialog} aria-labelledby="member-dialog-title" className={styles.dialog}
        onClose={() => { setSelected(null); opener.current?.focus() }}>
        <form method="dialog"><Button type="submit" variant="secondary" autoFocus>{t('close')}</Button></form>
        <h3 id="member-dialog-title"><bdi>{current?.displayName}</bdi></h3>
        {current?.bio && <p>{current.bio}</p>}
        {Boolean(current?.work?.length) && (
          <>
            <h4>{t('contributions')}</h4>
            <ul>{current.work.map((item, index) => <li key={index}>{item}</li>)}</ul>
          </>
        )}
      </dialog>
    </section>
  )
}
