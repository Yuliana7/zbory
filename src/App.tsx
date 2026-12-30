import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppContext } from './context/AppContext'
import { UploadPage } from './pages/UploadPage'
import { InsightsPage } from './pages/InsightsPage'
import { OwnJarInsightsPage } from './pages/OwnJarInsightsPage'
import { GalleryPage } from './pages/GalleryPage'
import { ArchivePage } from './pages/ArchivePage'
import { ExportPage } from './pages/ExportPage'
import { SafeAreaTopBar } from './components/SafeAreaTopBar'
import { UpdateNotificationBanner } from './components/UpdateNotificationBanner'
import { InstallPromptBanner } from './components/InstallPromptBanner'
import { ThemeToggle } from './components/ThemeToggle'
import { AppLogo } from './icons/AppLogo'
import { GuidePage } from './pages/GuidePage'
import { Footer } from './components/help/Footer'
import { MovedBanner } from './components/help/MovedBanner'
import { HelpContext, type Help } from './components/help/HelpContext'
import { QuickStartSheet } from './components/help/QuickStartSheet'
import { BackupSheet } from './components/help/BackupSheet'
import { markQuickStartSeen, quickStartSeen } from './utils/quickStart'

function App() {
  const { t } = useTranslation('common')
  const { state, dispatch, handleReset } = useAppContext()
  const { app, error } = state
  const section = app.section === 'archive' ? 'archive' : 'active'
  // an archived project's (or a year's) cards use the steps' pages, but stay in the archive
  const showArchive = section === 'archive' && !app.archivedCards && !app.yearRecap

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [app.step, app.insightsView, app.section, app.archiveView])

  // The help around every page. The guide covers the page without unmounting it, so «Назад» comes back to
  // the same place, an editor's state included.
  const [guide, setGuide] = useState<string | null>(null)
  const [quickStart, setQuickStart] = useState(false)
  const [backupOpen, setBackupOpen] = useState(false)
  const [seen, setSeen] = useState(quickStartSeen)
  // bumped after a restore from the footer: the page reads its lists again
  const [libraryKey, setLibraryKey] = useState(0)
  const scrollBeforeGuide = useRef(0)
  const openGuide = useCallback((chapter = '') => {
    setGuide((was) => {
      if (was === null) scrollBeforeGuide.current = window.scrollY
      return chapter
    })
  }, [])
  const closeGuide = useCallback(() => {
    setGuide(null)
    requestAnimationFrame(() => window.scrollTo(0, scrollBeforeGuide.current))
  }, [])
  const seeQuickStart = useCallback(() => {
    markQuickStartSeen()
    setSeen(true)
  }, [])
  const help = useMemo<Help>(
    () => ({
      openQuickStart: () => setQuickStart(true),
      openGuide,
      openBackup: () => setBackupOpen(true),
      quickStartSeen: seen,
      dismissQuickStart: seeQuickStart,
    }),
    [openGuide, seen, seeQuickStart],
  )

  return (
    <HelpContext.Provider value={help}>
    {/* a column as tall as the screen: a short page still has its footer at the bottom */}
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <SafeAreaTopBar />
      <UpdateNotificationBanner />
      <InstallPromptBanner />
      {/* Leaves room for the OS status bar / notch that SafeAreaTopBar paints */}
      <header className="bg-gray-100/70 border-b border-gray-200" style={{ paddingTop: 'var(--safe-top)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          {/* the logo and «Активні | Архів»; each page has its own way back, so there are no steps up here */}
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-3">
            <button
              onClick={() => {
                setGuide(null)
                handleReset()
              }}
              className="flex items-center space-x-2.5 sm:space-x-3 group cursor-pointer"
              title={t('logoTitle')}
            >
              <AppLogo className="w-10 h-10 shrink-0 group-hover:opacity-80 transition-opacity" />
              <div className="text-left">
                <h1 className="text-2xl font-bold text-gray-900 group-hover:text-indigo-700 transition-colors">{t('appName')}</h1>
                <p className="hidden sm:block text-sm text-gray-500">{t('appSubtitle')}</p>
              </div>
            </button>

            <div className="flex items-center gap-1.5">
              <ThemeToggle />
              <div role="tablist" aria-label={t('section.label')} className="flex p-1 gap-0.5 rounded-full bg-indigo-50">
                {(['active', 'archive'] as const).map((key) => (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={section === key}
                    onClick={() => {
                      setGuide(null)
                      if (section !== key || app.archiveView || app.archivedCards || app.yearRecap) dispatch({ type: 'SECTION_CHANGED', payload: key })
                    }}
                    className={`px-3 sm:px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                      section === key ? 'bg-indigo-600 text-white shadow-sm' : 'text-indigo-700 hover:bg-indigo-100'
                    }`}
                  >
                    {t(`section.${key}`)}
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-8 sm:pt-8">
        <MovedBanner />
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {guide !== null && <GuidePage chapter={guide} onOpen={openGuide} onClose={closeGuide} />}
        <div key={libraryKey} className="animate-fade-in" hidden={guide !== null}>
          {showArchive ? (
            <ArchivePage />
          ) : (
            <>
              {app.step === 'upload' && <UploadPage />}
              {app.step === 'insights' && (app.ownJar ? <OwnJarInsightsPage jar={app.ownJar} /> : <InsightsPage />)}
              {app.step === 'gallery' && <GalleryPage />}
              {app.step === 'export' && <ExportPage />}
            </>
          )}
        </div>
      </main>

      <Footer />
      {quickStart && (
        <QuickStartSheet
          onClose={() => {
            setQuickStart(false)
            seeQuickStart()
          }}
        />
      )}
      {backupOpen && <BackupSheet onClose={() => setBackupOpen(false)} onRestored={() => setLibraryKey((k) => k + 1)} />}
    </div>
    </HelpContext.Provider>
  )
}

export default App
