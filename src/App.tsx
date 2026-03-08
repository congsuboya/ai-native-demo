import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { CopilotDemoProvider } from './components/copilot/CopilotPrimitives.tsx';
import type { ThreadId } from './components/copilot/copilotConfig.ts';
import { AppShell } from './components/layout/AppShell.tsx';
import { DataChatPage } from './pages/DataChatPage.tsx';
import { FormFillingPage } from './pages/FormFillingPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { PlaygroundPage } from './pages/PlaygroundPage.tsx';
import { ResearchCanvasPage } from './pages/ResearchCanvasPage.tsx';
import { SharedStatePage } from './pages/SharedStatePage.tsx';
import { StateMachinePage } from './pages/StateMachinePage.tsx';
import { TravelPlannerPage } from './pages/TravelPlannerPage.tsx';
import './App.css';

function App() {
  const [threadId, setThreadId] = useState<ThreadId>('thread---a');

  return (
    <BrowserRouter>
      <CopilotDemoProvider threadId={threadId}>
        <AppShell threadId={threadId} onThreadChange={setThreadId}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route
              path="/playground"
              element={<PlaygroundPage threadId={threadId} />}
            />
            <Route
              path="/chat-with-data"
              element={<DataChatPage threadId={threadId} />}
            />
            <Route
              path="/form-filling"
              element={<FormFillingPage threadId={threadId} />}
            />
            <Route
              path="/research-canvas"
              element={<ResearchCanvasPage threadId={threadId} />}
            />
            <Route
              path="/shared-state"
              element={<SharedStatePage threadId={threadId} />}
            />
            <Route
              path="/state-machine"
              element={<StateMachinePage threadId={threadId} />}
            />
            <Route
              path="/travel-planner"
              element={<TravelPlannerPage threadId={threadId} />}
            />
          </Routes>
        </AppShell>
      </CopilotDemoProvider>
    </BrowserRouter>
  );
}

export default App;
