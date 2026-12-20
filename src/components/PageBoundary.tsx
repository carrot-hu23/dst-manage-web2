import {Component, Suspense, type ReactNode} from 'react';
import {Button, Result, Skeleton} from 'antd';
import {useTranslation} from 'react-i18next';

function LoadFailure() {
    const {t} = useTranslation();
    return <Result status="warning" title={t('page.loadFailed')}
        extra={<Button type="primary" onClick={() => window.location.reload()}>
            {t('backup.refresh')}
        </Button>}/>;
}

// A rejected lazy import stays rejected until the page loads the new entry bundle.
// Only reload on request so that other tabs and forms keep their current state.
export default class PageBoundary extends Component<{children: ReactNode}> {
    state = {failed: false};

    static getDerivedStateFromError() {
        return {failed: true};
    }

    render() {
        if (this.state.failed) return <LoadFailure/>;
        return <Suspense fallback={<Skeleton active/>}>{this.props.children}</Suspense>;
    }
}
