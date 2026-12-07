import {useCallback, useEffect, useMemo, useState} from 'react';
import {
    Alert, Button, Card, Col, Collapse, Descriptions, Empty, Input, InputNumber, Modal,
    Row, Select, Space, Spin, Switch, Table, Tabs, Tag, Tooltip, Typography, Upload, message,
} from 'antd';
import {DownloadOutlined, QuestionCircleOutlined, ReloadOutlined, SaveOutlined, UndoOutlined, UploadOutlined} from '@ant-design/icons';
import {isAxiosError} from 'axios';
import {
    getFlPatch, installFlPatch, saveFlPatchConfig, setFlPatchEnabled,
    type PatchField, type PatchStatus,
} from '../../api/flPatchApi';

const groupNames: Record<string, string> = {
    unchanged: '不影响行为', behavior: '影响行为', advanced: '高级设置',
};
const groupDescriptions: Record<string, string> = {
    unchanged: '以保持正常玩法结果为目标，优化查询、同步或重复计算。',
    behavior: '会调整加载流程、实体选择、回调顺序、唤醒时机或日志输出，请结合模组需求选择。',
    advanced: '总开关、CPU / 内存、跨世界缓存与网络设置；部分选项会改变运行行为，需按环境配置。',
};
function fieldGroup(field: PatchField): string {
    return field.category ?? 'advanced';
}

const formatDownload = <Button icon={<DownloadOutlined/>} href="/misc/performance-patch-format-v1.md" download="性能补丁接入约定-v1.md">性能补丁约定格式下载</Button>;

function parseValues(text: string, aliases: Record<string, string>): Record<string, string> {
    const result: Record<string, string> = {};
    for (const line of text.split('\n')) {
        const content = line.split('#', 1)[0];
        const index = content.indexOf('=');
        if (index < 0) continue;
        let key = content.slice(0, index).trim();
        key = aliases[key] ?? key;
        result[key] = content.slice(index + 1).trim();
    }
    return result;
}

// Preserve comments and options that were not touched in the visual form.
function updateValue(text: string, key: string, value: string, aliases: Record<string, string>, omitIfEmpty: boolean): string {
    const remove = omitIfEmpty && !value;
    let found = false;
    const lines = text.split('\n').flatMap(line => {
        const content = line.split('#', 1)[0];
        const index = content.indexOf('=');
        let lineKey = index >= 0 ? content.slice(0, index).trim() : '';
        lineKey = aliases[lineKey] ?? lineKey;
        if (lineKey !== key) return [line];
        found = true;
        if (remove) return [];
        const commentIndex = line.indexOf('#');
        return [`${key} = ${value}${commentIndex >= 0 ? ` ${line.slice(commentIndex)}` : ''}`];
    });
    if (!found && !remove) lines.push(`${key} = ${value}`);
    return lines.join('\n');
}

function errorText(error: unknown): string {
    if (isAxiosError<{msg?: string}>(error)) return error.response?.data?.msg || error.message;
    return error instanceof Error ? error.message : '操作失败';
}

export default function FlPatch() {
    const [status, setStatus] = useState<PatchStatus>();
    const [config, setConfig] = useState('');
    const [cpu, setCPU] = useState('');
    const [busy, setBusy] = useState(false);
    const [loading, setLoading] = useState(true);
    const [failure, setFailure] = useState('');
    const [modal, modalContext] = Modal.useModal();
    const [messages, messageContext] = message.useMessage();
    const dirty = !!status && (config !== status.config || cpu !== status.cpu_config);
    const disabled = busy || loading || !status?.supported;
    const values = useMemo(() => parseValues(config, status?.aliases ?? {}), [config, status?.aliases]);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getFlPatch();
            setStatus(data);
            setConfig(data.config);
            setCPU(data.cpu_config);
            setFailure('');
        } catch (error) { setFailure(errorText(error)); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { void load(); }, [load]);

    const confirmDiscard = async () => !dirty || await modal.confirm({
        title: '放弃尚未保存的配置？', content: '刷新或安装后会重新读取服务器配置。',
        okText: '放弃修改', cancelText: '继续编辑',
    });

    const save = async () => {
        setBusy(true);
        try {
            await saveFlPatchConfig(config, cpu);
            messages.success('配置已保存，重启对应世界后生效');
            await load();
        } catch (error) { messages.error(errorText(error)); }
        finally { setBusy(false); }
    };

    const restoreDefaults = async () => {
        if (!status?.default_config) return;
        const confirmed = await modal.confirm({
            title: '恢复主配置默认值？',
            content: '将恢复补丁自带的功能和参数默认值，包括清除代理及迁移地址。CPU / NUMA 配置文本会保留。恢复后需点击“保存配置”才会写入服务器。',
            okText: '恢复默认', cancelText: '取消',
        });
        if (!confirmed) return;
        setConfig(status.default_config);
        messages.success('主配置已恢复默认，请保存配置后重启对应世界');
    };

    const toggle = async (enabled: boolean) => {
        if (dirty) { messages.warning('请先保存配置，再修改加载设置'); return; }
        setBusy(true);
        try {
            await setFlPatchEnabled(enabled);
            messages.success(enabled ? '后续启动的世界将加载补丁' : '后续启动的世界将关闭补丁');
            await load();
        } catch (error) { messages.error(errorText(error)); }
        finally { setBusy(false); }
    };

    const upload = async (file: File) => {
        if (!/\.zip$/i.test(file.name)) { messages.error('只允许上传 ZIP 文件'); return Upload.LIST_IGNORE; }
        if (file.size > 64 * 1024 * 1024) { messages.error('ZIP 包不能超过 64 MiB'); return Upload.LIST_IGNORE; }
        if (!await confirmDiscard()) return Upload.LIST_IGNORE;
        const confirmed = await modal.confirm({
            title: status?.installed ? '更新补丁库？' : '安装补丁？',
            content: '仅安装你信任的补丁包。现有配置会保留，正在运行的世界需要重启才会加载新库。',
            okText: '安装', cancelText: '取消',
        });
        if (!confirmed) return Upload.LIST_IGNORE;
        setBusy(true);
        try {
            await installFlPatch(file);
            messages.success('补丁安装完成，现有配置已保留');
            await load();
        } catch (error) { messages.error(errorText(error)); }
        finally { setBusy(false); }
        return Upload.LIST_IGNORE;
    };

    const isTopField = (field: PatchField) => field.placement === 'top';

    const renderField = (field: PatchField) => {
        const value = values[field.key] ?? field.default;
        const recommendEnabled = field.recommended;
        const description = field.description || '保存并重启对应世界后生效。';
        const fieldDisabled = disabled || field.readonly || field.key === 'cpu_affinity_config';
        const change = (next: string) => setConfig(current => updateValue(current, field.key, next, status?.aliases ?? {}, field.omit_if_empty ?? false));
        let control;
        if (field.type === 'bool') control = <Switch checked={value === 'true' || value === '1'} onChange={checked => change(String(checked))} disabled={fieldDisabled}/>;
        else if (field.type === 'number') control = <InputNumber min={field.min ?? 0} max={field.max} precision={0} value={Number(value)} onChange={next => { if (next !== null) change(String(next)); }} disabled={fieldDisabled}/>;
        else if (field.options?.length) control = <Select value={value} onChange={change} options={field.options} disabled={fieldDisabled} style={{minWidth: 120}}/>;
        else if (field.secret || field.key === 'klei_proxy_url') control = <Input.Password value={value} onChange={event => change(event.target.value)} autoComplete="new-password" disabled={fieldDisabled}/>;
        else control = <Input value={value} disabled={fieldDisabled} onChange={event => change(event.target.value)} allowClear/>;
        return <Col xs={24} lg={12} key={field.key}>
            <div style={{borderBottom: '1px solid var(--ant-color-border-secondary, #eee)', padding: '16px 0', height: '100%'}}>
                <Space direction="vertical" style={{width: '100%'}}>
                    <Space style={{width: '100%', justifyContent: 'space-between'}}>
                        <Space wrap>
                            <Tooltip title={description}>
                                <span tabIndex={0} style={{cursor: 'help'}} aria-label={`${field.label}：${description}`}>
                                    <Typography.Text strong>{field.label}</Typography.Text>
                                    <QuestionCircleOutlined style={{marginLeft: 6, color: 'var(--ant-color-text-secondary, #888)'}}/>
                                </span>
                            </Tooltip>
                            {field.type === 'bool' && recommendEnabled !== undefined && <Tag color={recommendEnabled ? 'green' : 'default'}>
                                {recommendEnabled ? '推荐开启' : '推荐关闭'}
                            </Tag>}
                        </Space>
                        {field.type === 'bool' && control}
                    </Space>
                    <Typography.Text type="secondary" style={{fontSize: 12}}>{field.key}</Typography.Text>
                    {field.type !== 'bool' && control}
                    {isTopField(field) && <Typography.Text type="secondary">{description}</Typography.Text>}
                </Space>
            </div>
        </Col>;
    };

    if (loading && !status) return <Spin tip="读取补丁状态"><div style={{minHeight: 240}}/></Spin>;
    if (!status) return <Alert type="error" showIcon message="无法读取补丁状态" description={failure} action={<Button onClick={() => void load()}>重试</Button>}/>;

    if (status.metadata_source !== 'patch') return <>
        {modalContext}{messageContext}
        <Card title="FL 性能补丁" extra={formatDownload}>
            <Space direction="vertical" size="middle" style={{width: '100%'}}>
                {failure && <Alert type="error" showIcon message={failure}/>}
                {status.config_error && <Alert type="warning" showIcon message={status.config_error}/>}
                {!status.supported && <Alert type="warning" showIcon message={status.reason}/>}
                <Upload accept=".zip,application/zip" maxCount={1} showUploadList={false} beforeUpload={upload} disabled={disabled}>
                    <Button type="primary" icon={<UploadOutlined/>} disabled={disabled} loading={busy}>安装 / 更新补丁</Button>
                </Upload>
            </Space>
        </Card>
    </>;

    return <Space direction="vertical" size="large" style={{width: '100%'}}>
        {modalContext}{messageContext}
        <div style={{display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap'}}>
            <div><Typography.Title level={3} style={{margin: 0}}>FL 性能补丁</Typography.Title>
                <Typography.Text type="secondary">独立管理 FL 补丁；LuaJIT 继续使用系统设置中的原有启动选项</Typography.Text></div>
            <Space wrap>
                {formatDownload}
                <Button icon={<ReloadOutlined/>} disabled={busy || loading} onClick={async () => { if (await confirmDiscard()) void load(); }}>刷新状态</Button>
            </Space>
        </div>
        {failure && <Alert type="error" showIcon message={failure}/>}
        {!status.supported && <Alert type="warning" showIcon message={status.reason}/>}
        {status.supported && <Alert type="info" showIcon message="修改加载设置、配置或更新库后，需重启对应世界。保存操作不会重启游戏。" description="仅支持 Linux x86-64 官方专服；每台机器一个集群，可包含多个分片。"/>}
        {status.supported && <Alert type="info" showIcon message="加载设置与系统设置中的启动模式同步" description="64位+性能补丁、LuaJIT+性能补丁会启用 FL。LuaJIT 的安装、配置和启动仍沿用原有方式；组合加载时，LuaJIT 启动脚本需保留传入的 LD_PRELOAD。"/>}
        {status.supported && status.reason && <Alert type="warning" showIcon message={status.reason}/>}
        {status.config_error && <Alert type="warning" showIcon message="当前配置需要修正" description={status.config_error}/>}
        <Card title="安装与加载" extra={<Tag color={status.installed ? 'green' : 'default'}>{status.installed ? '已安装' : '未安装'}</Tag>}>
            <Space direction="vertical" size="middle" style={{width: '100%'}}>
                <Descriptions size="small" column={{xs: 1, md: 2}} items={[
                    {key: 'version', label: '磁盘补丁版本', children: status.version || '—'},
                    {key: 'mode', label: '当前启动模式', children: ({64: '64位', 100: 'LuaJIT', 164: '64位+性能补丁', 200: 'LuaJIT+性能补丁'} as Record<number, string>)[status.bin] || String(status.bin)},
                    {key: 'directory', label: '安装目录', span: 2, children: <Typography.Text code copyable={!!status.directory}>{status.directory || '—'}</Typography.Text>},
                ]}/>
                <Space wrap size="middle">
                    <Switch checked={status.enabled} loading={busy} disabled={disabled || dirty || (!status.installed && !status.enabled)} onChange={checked => void toggle(checked)} checkedChildren="加载" unCheckedChildren="关闭"/>
                    <Typography.Text>下次启动加载补丁</Typography.Text>
                    <Upload accept=".zip,application/zip" maxCount={1} showUploadList={false} beforeUpload={upload} disabled={disabled}>
                        <Button icon={<UploadOutlined/>} disabled={disabled} loading={busy}>{status.installed ? '上传 ZIP 更新' : '上传 ZIP 安装'}</Button>
                    </Upload>
                </Space>
                {![64, 100, 164, 200].includes(status.bin) && status.supported && <Alert type="warning" showIcon message="启用前，请在系统设置中选择 Linux 64 位或原有 LuaJIT 启动方式。"/>}
                <Typography.Paragraph type="secondary" style={{margin: 0}}>ZIP 根目录或 fl_server_patch/ 内必须有 fl_server_patch.so，可附带 fl_server_patch.conf 和 fl_server_patch_cpu.conf。最大 64 MiB。配置元数据随补丁库更新，现有配置保留。</Typography.Paragraph>
            </Space>
        </Card>
        <Card title="补丁配置" extra={<Space wrap>
            {dirty && <Tag color="orange">有未保存修改</Tag>}
            <Button icon={<UndoOutlined/>} disabled={disabled || !status.default_config} onClick={() => void restoreDefaults()}>恢复默认</Button>
            <Button type="primary" icon={<SaveOutlined/>} disabled={disabled || (!dirty && status.config_exists)} onClick={() => void save()} loading={busy}>保存配置</Button>
        </Space>}>
            {!status.config_exists && status.supported && <Alert type="info" showIcon message={`当前显示补丁库提供的 ${status.default_version} 默认配置，可直接保存到服务器。`} style={{marginBottom: 16}}/>}
            <Tabs items={[
                {key: 'features', label: '功能配置', children: <Space direction="vertical" size="middle" style={{width: '100%'}}>
                    <Typography.Text type="secondary">悬浮在补丁名称或问号上可查看说明。配置说明和推荐状态由当前补丁库提供，具体配置需结合运行环境。</Typography.Text>
                    <Row gutter={[32, 0]} style={{width: '100%'}}>{status.schema.filter(isTopField).map(renderField)}</Row>
                    <Collapse defaultActiveKey={[]} items={Object.entries(groupNames).map(([group, label]) => {
                        const groupFields = status.schema.filter(field => !isTopField(field) && fieldGroup(field) === group);
                        return {
                            key: group,
                            label: <Space><Typography.Text strong>{label}</Typography.Text><Tag>{groupFields.length} 项</Tag></Space>,
                            children: <Space direction="vertical" style={{width: '100%'}}>
                                <Typography.Text type="secondary">{groupDescriptions[group]}</Typography.Text>
                                <Row gutter={[32, 0]} style={{width: '100%'}}>{groupFields.map(renderField)}</Row>
                            </Space>,
                        };
                    })}/>
                </Space>},
                {key: 'cpu', label: 'CPU / NUMA 配置', children: <Space direction="vertical" style={{width: '100%'}}>
                    <Alert type="warning" showIcon message="不懂请勿操作" description="修改前请先了解 CPU / NUMA 绑定规则及本机硬件拓扑，错误配置可能导致世界启动失败或性能下降。"/>
                    <Alert type="info" showIcon message="按本机拓扑和 server.ini 中的真实分片 ID 配置" description="这里保存原始配置文本，不会自动分配 CPU，也不验证硬件拓扑。补丁会在世界启动时校验；请通过启动日志确认绑定结果。"/>
                    <Input.TextArea value={cpu} onChange={event => setCPU(event.target.value)} rows={22} spellCheck={false} disabled={disabled} style={{fontFamily: 'monospace'}} placeholder={'[global]\nenabled = true\nisolation = false\n# 按实际 CPU 拓扑填写 game_cpus、housekeeping_cpus 和 [world:<分片ID>]'} />
                </Space>},
                {key: 'raw', label: '主配置文本', children: <Space direction="vertical" style={{width: '100%'}}>
                    <Alert type="warning" showIcon message="不懂请勿操作" description="修改前请先了解配置项的含义，错误配置可能导致世界启动失败或运行异常。建议通过“功能配置”调整常用选项。"/>
                    <Alert type="info" showIcon message="与功能配置同步，保存时会校验配置项" description="可在此填写 migration_host.<分片ID> 等高级设置。CPU 配置路径固定为 fl_server_patch_cpu.conf。"/>
                    <Input.TextArea value={config} onChange={event => setConfig(event.target.value)} rows={26} spellCheck={false} disabled={disabled} style={{fontFamily: 'monospace'}}/>
                </Space>},
            ]}/>
        </Card>
        <Card title="当前世界的库加载状态">
            {status.process_error && <Alert type="warning" showIcon message={status.process_error} style={{marginBottom: 16}}/>}
            <Typography.Paragraph type="secondary">来自当前集群进程的内存映射。已加载库不代表每项功能已安装成功，也不能证明运行中的库已更新到磁盘版本；具体功能请查看世界启动日志。</Typography.Paragraph>
            <Table rowKey="pid" size="small" pagination={false} dataSource={status.processes} locale={{emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="未发现当前集群的运行进程"/>}} columns={[
                {title: '世界目录', dataIndex: 'shard'}, {title: 'PID', dataIndex: 'pid'},
                {title: '补丁库', dataIndex: 'loaded', render: (loaded: boolean) => <Tag color={loaded ? 'green' : 'default'}>{loaded ? '已映射' : '未映射'}</Tag>},
            ]}/>
        </Card>
    </Space>;
}
