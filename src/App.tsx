import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Backup } from './views/Backup'
import { Calendar } from './views/Calendar'
import { Capture } from './views/Capture'
import { Clusters } from './views/Clusters'
import { Home } from './views/Home'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="capture" element={<Capture />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="clusters" element={<Clusters />} />
          <Route path="backup" element={<Backup />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
