import { useEffect, useMemo, useState } from 'react'
import { Header } from './components/Header'
import { demoSource } from './lib/demo'
import { EMBEDDED, embeddedSource } from './lib/embed'
import { httpSource } from './lib/source'
import { type Connection, loadConnection, loadMode, loadTheme, type Mode, saveConnection, saveMode, saveTheme, type Theme } from './lib/storage'
import { useBot } from './lib/useBot'
import { Monitoring } from './views/Monitoring'
import { Setup } from './views/Setup'

export function App() {
  const [theme, setTheme] = useState<Theme>(loadTheme)
  const [connection, setConnection] = useState<Connection | null>(loadConnection)
  const [demo, setDemo] = useState(false)
  const [mode, setMode] = useState<Mode>(() => (loadConnection() ? loadMode() : 'setup'))

  const source = useMemo(
    () => (EMBEDDED ? embeddedSource() : demo ? demoSource() : connection ? httpSource(connection.url, connection.token) : null),
    [demo, connection],
  )
  const bot = useBot(source)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    saveTheme(theme)
  }, [theme])

  const go = (m: Mode) => {
    if (EMBEDDED) return location.reload() // tidak ada setup; memuat ulang mencoba lagi
    setMode(m)
    if (!demo) saveMode(m)
    window.scrollTo(0, 0)
  }
  const connect = (c: Connection) => {
    saveConnection(c)
    setDemo(false)
    setConnection(c)
  }
  const disconnect = () => {
    if (!demo) {
      saveConnection(null)
      setConnection(null)
    }
    setDemo(false)
    go('setup')
  }

  const view = source && (EMBEDDED || mode === 'monitoring') ? 'monitoring' : 'setup'
  return (
    <>
      <Header mode={view} onMode={go} canMonitor={source !== null && bot.status !== null} theme={theme} onTheme={setTheme} bot={bot} source={source} demo={demo} />
      {view === 'monitoring' && source ? (
        <Monitoring source={source} bot={bot} theme={theme} onSetup={() => go('setup')} />
      ) : (
        <Setup connection={connection} demo={demo} bot={bot} onConnect={connect} onDisconnect={disconnect} onDemo={() => setDemo(true)} onStart={() => go('monitoring')} />
      )}
    </>
  )
}
