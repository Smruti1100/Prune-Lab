import { useState } from 'react';
import Header from './components/Header.jsx';
import TopicInput from './components/TopicInput.jsx';
import PolicyAlert from './components/PolicyAlert.jsx';
import AttackBriefing from './components/AttackBriefing.jsx';
import VulnerableLab from './components/VulnerableLab.jsx';
import MasteryCheck from './components/MasteryCheck.jsx';
import Telemetry from './components/Telemetry.jsx';
import { generateLab } from './services/api.js';
import './App.css';

// TODO(backend): take this from the backend once it reports the real ceiling.
const STEP_CEILING = 3;

const BLOCK_KINDS = ['shield', 'spend_cap', 'policy'];
const ERROR_TITLES = {
  shield: 'Blocked by Prune Shield',
  spend_cap: 'Spend cap reached',
  policy: 'Security policy violation',
  network: 'Network error',
  not_connected: 'Backend not connected',
  api: 'Request failed',
};

export default function App() {
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [lab, setLab] = useState(null);
  const [labKey, setLabKey] = useState(0); // remounts quiz/flag state per lab
  const [alert, setAlert] = useState(null);
  const [shieldStatus, setShieldStatus] = useState('guarded');

  const showError = (err) => {
    const kind = err.kind ?? 'api';
    const blocked = BLOCK_KINDS.includes(kind);

    setAlert({
      type: blocked ? 'blocked' : kind === 'not_connected' ? 'warning' : 'error',
      title: ERROR_TITLES[kind] ?? ERROR_TITLES.api,
      message: err.message,
    });
    setShieldStatus(blocked ? 'blocked' : kind === 'not_connected' ? 'guarded' : 'warning');
  };

  const handleGenerate = async () => {
    const trimmed = topic.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setAlert(null);

    try {
      const result = await generateLab(trimmed);
      setLab(result);
      setLabKey((k) => k + 1);
      setShieldStatus('guarded');

      setAlert(
        result.meta.source === 'mock'
          ? {
              type: 'warning',
              title: 'Showing mock data',
              message:
                'No backend is connected. Content and telemetry below are placeholders, not real results.',
            }
          : {
              type: 'success',
              title: 'Lab generated',
              message: `Your ${trimmed} lab is ready.`,
            }
      );
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <Header status={shieldStatus} stepCeiling={STEP_CEILING} />

      <main className="main">
        <TopicInput
          topic={topic}
          onTopicChange={setTopic}
          onSubmit={handleGenerate}
          loading={loading}
        />

        <PolicyAlert alert={alert} onDismiss={() => setAlert(null)} />

        <div className="grid">
          <AttackBriefing briefing={lab?.briefing} loading={loading} />
          <VulnerableLab
            lab={lab?.lab}
            labId={lab?.id}
            loading={loading}
            onError={showError}
          />
          <MasteryCheck key={labKey} quiz={lab?.quiz} loading={loading} />
        </div>

        <Telemetry telemetry={lab?.telemetry} source={lab?.meta.source} />
      </main>
    </div>
  );
}