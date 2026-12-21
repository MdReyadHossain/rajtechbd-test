import { useEffect, useState } from 'react';
import { fetchHealth, HealthResponse } from './services/api/httpRequest';

function App() {
    const [health, setHealth] = useState<HealthResponse | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;

        fetchHealth()
            .then((data) => {
                if (active) {
                    setHealth(data);
                    setError(null);
                }
            })
            .catch((err: unknown) => {
                if (active) {
                    setError(err instanceof Error ? err.message : 'Unable to reach backend API');
                }
            });

        return () => {
            active = false;
        };
    }, []);

    const pillState = health ? 'ok' : error ? 'error' : 'loading';
    const pillLabel = health
        ? 'Backend & PostgreSQL Connected'
        : error
          ? 'Backend Unreachable'
          : 'Connecting to Backend...';

    return (
        <main className="ops-shell">
            <header className="ops-header">
                <div>
                    <h1 className="ops-title">ColdChain Ops Console</h1>
                    <p className="ops-subtitle">
                        Real-Time B2B Cold-Chain Cargo Capacity &amp; Emergency Re-allocation Platform
                    </p>
                </div>
                <span className={`status-pill ${pillState}`}>
                    <span className="status-dot" />
                    {pillLabel}
                </span>
            </header>

            <section className="ops-card">
                <h2>Milestone 1 Foundation Status</h2>
                <div className="ops-grid">
                    <div className="ops-metric">
                        <div className="ops-metric-label">Authentication</div>
                        <div className="ops-metric-value">Disabled (Direct Ops Console)</div>
                    </div>
                    <div className="ops-metric">
                        <div className="ops-metric-label">External Cloud / Cloudinary</div>
                        <div className="ops-metric-value">Removed (100% Local Stack)</div>
                    </div>
                    <div className="ops-metric">
                        <div className="ops-metric-label">Backend Service</div>
                        <div className="ops-metric-value">{health ? health.service : error ? 'Offline' : 'Checking...'}</div>
                    </div>
                    <div className="ops-metric">
                        <div className="ops-metric-label">PostgreSQL Health</div>
                        <div className="ops-metric-value">{health ? health.database : error ? error : 'Checking...'}</div>
                    </div>
                </div>
            </section>
        </main>
    );
}

export default App;
