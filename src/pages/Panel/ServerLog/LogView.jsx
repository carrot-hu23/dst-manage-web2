import {Button, message} from 'antd';
import {useEffect, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {useLogStream} from '../../../hooks/useLogStream';
import {useTheme} from '../../../hooks/useTheme';

const MAX_LINES = 5000;
const MAX_CHARS = 2 * 1024 * 1024;

// Bound the queue when events arrive, even if a background tab suspends painting.
function appendLog(buffer, text) {
    const lines = text.slice(1 - MAX_CHARS).split(/\r\n?|\n/).slice(-MAX_LINES);
    for (const line of lines) {
        buffer.lines.push(line + '\n');
        buffer.chars += line.length + 1;
    }
    if (buffer.lines.length <= MAX_LINES && buffer.chars <= MAX_CHARS) return;

    // Drop a batch so that a full editor need not be rebuilt on every log event.
    let drop = 0;
    while (drop < buffer.lines.length - 1 &&
           (buffer.lines.length - drop > MAX_LINES * 0.9 || buffer.chars > MAX_CHARS * 0.9)) {
        buffer.chars -= buffer.lines[drop++].length;
    }
    buffer.lines.splice(0, drop);
    buffer.rendered = 0;
}

export default function LogView({clusterName, levelName}) {
    const {t} = useTranslation();
    const {theme} = useTheme();
    const [loading, setLoading] = useState(false);
    const [monaco, setMonaco] = useState(null);
    const container = useRef(null);
    const editor = useRef(null);
    const logs = useRef({lines: [], chars: 0, rendered: 0});
    const frame = useRef(null);

    // Keep the stream connected while the optional editor downloads.
    useLogStream({
        clusterName, levelName,
        onLog(line) {
            appendLog(logs.current, line);
            if (frame.current !== null) return;
            frame.current = requestAnimationFrame(() => {
                frame.current = null;
                const output = container.current;
                const buffer = logs.current;
                if (!output || buffer.rendered === buffer.lines.length) return;
                const added = buffer.lines.slice(buffer.rendered).join('');
                if (editor.current) {
                    const model = editor.current.getModel();
                    if (buffer.rendered === 0) {
                        model.setValue(added);
                    } else {
                        const end = model.getFullModelRange().collapseToEnd();
                        model.applyEdits([{range: end, text: added}]);
                    }
                    editor.current.revealLine(model.getLineCount());
                } else {
                    if (buffer.rendered === 0) output.textContent = added;
                    else output.firstChild.appendData(added);
                    output.scrollTop = output.scrollHeight;
                }
                buffer.rendered = buffer.lines.length;
            });
        },
    });

    useEffect(() => () => {
        cancelAnimationFrame(frame.current);
        frame.current = null;
    }, []);
    useEffect(() => {
        if (!monaco) return;
        const output = container.current;
        const value = logs.current.lines.join('');
        logs.current.rendered = logs.current.lines.length;
        output.textContent = '';
        const view = monaco.editor.create(output, {
            value,
            language: 'java',
            theme: theme === 'dark' ? 'vs-dark' : 'vs',
            readOnly: true,
            automaticLayout: true,
        });
        editor.current = view;
        view.revealLine(view.getModel().getLineCount());
        return () => {
            editor.current = null;
            view.dispose();
            output.textContent = '';
        };
    }, [monaco, theme]);

    async function loadEditor() {
        setLoading(true);
        try {
            setMonaco(await import('monaco-editor'));
        } catch {
            message.error(t('customCommands.load.error'));
        } finally {
            setLoading(false);
        }
    }

    return <>
        {!monaco && <Button size="small" loading={loading} onClick={loadEditor}>
            {t('panel.serverLog.openEditor')}
        </Button>}
        <div ref={container} style={monaco ? {height: 304} : {
            height: 304, overflow: 'auto', marginTop: 8, whiteSpace: 'pre', fontFamily: 'monospace',
        }}/>
    </>;
}
