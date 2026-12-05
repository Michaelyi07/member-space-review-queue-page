import React from 'react';
import ReactDOM from 'react-dom/client';
import { ReviewQueuePage } from '../src/components/ReviewQueuePage';
import 'tdesign-react/es/style/index.css';
import '../src/styles.css';

const mode = new URLSearchParams(window.location.search).get('mode') as
  | 'ai-evidence'
  | 'reject-blank'
  | 'batch-result'
  | null;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ReviewQueuePage demoMode={mode ?? undefined} />
  </React.StrictMode>,
);
