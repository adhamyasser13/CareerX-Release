import { Button } from '../../components/Button/Button.jsx'
import { StateMessage } from '../../components/StateMessage/StateMessage.jsx'
import { useMessages } from '../../context/LanguageContext.jsx'

export function NotFoundPage() {
  const { t } = useMessages('common')
  return (
    <StateMessage
      title={t('notFound')}
      body={t('notFoundBody')}
      action={
        <>
          <Button to="/">{t('home')}</Button>
          <Button to="/tracks" variant="secondary">
            {t('browseTracks')}
          </Button>
        </>
      }
    />
  )
}
