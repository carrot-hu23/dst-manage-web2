import { Alert } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function VersionNotice() {
    const { t } = useTranslation();
    const [backend, setBackend] = useState<string | null>(null);

    useEffect(() => {
        let pending: AbortController | undefined;
        let active = true;

        async function check() {
            if (pending) return;
            const controller = new AbortController();
            pending = controller;
            const timeout = window.setTimeout(() => controller.abort(), 5000);
            try {
                const response = await fetch('/api/version', { cache: 'no-store', signal: controller.signal });
                if (response.status === 404) {
                    if (active) setBackend('');
                    return;
                }
                if (!response.ok) return;
                const { version } = await response.json();
                if (active && typeof version === 'string' && version.length > 0) setBackend(version);
            } catch {
                // Keep the last confirmed version during temporary network failures.
            } finally {
                window.clearTimeout(timeout);
                pending = undefined;
            }
        }

        void check();
        const timer = window.setInterval(check, 1000);
        return () => {
            active = false;
            window.clearInterval(timer);
            pending?.abort();
        };
    }, []);

    if (backend === null || backend === __APP_VERSION__) return null;
    return <Alert type="warning" showIcon role="alert"
        style={{ position: 'fixed', bottom: 16, right: 16, maxWidth: 'min(480px, calc(100% - 32px))', zIndex: 2100 }}
        message={t(backend ? 'version.mismatch' : 'version.missing', { frontend: __APP_VERSION__, backend })}
    />;
}
