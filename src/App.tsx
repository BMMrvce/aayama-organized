import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthGate } from '@/components/auth/AuthGate'
import { AppLayout } from '@/components/layout/AppLayout'
import { DashboardPage } from '@/pages/DashboardPage'
import { CalendarPage } from '@/pages/CalendarPage'
import { WeeklyPlannerPage } from '@/pages/WeeklyPlannerPage'
import { ProjectsPage } from '@/pages/ProjectsPage'
import { ProjectDetailPage } from '@/pages/ProjectDetailPage'
import { MailsPage } from '@/pages/MailsPage'
import { NotesPage } from '@/pages/NotesPage'
import { NoteEditorPage } from '@/pages/NoteEditorPage'
import { LearningPage } from '@/pages/LearningPage'
import { MoneyPage } from '@/pages/MoneyPage'
import { HabitsPage } from '@/pages/HabitsPage'
import { SettingsPage } from '@/pages/SettingsPage'

export default function App() {
  return (
    <AuthGate>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/planner" element={<WeeklyPlannerPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
          <Route path="/mails" element={<MailsPage />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/notes/:id" element={<NoteEditorPage />} />
          <Route path="/learning" element={<LearningPage />} />
          <Route path="/money" element={<MoneyPage />} />
          <Route path="/habits" element={<HabitsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AuthGate>
  )
}
