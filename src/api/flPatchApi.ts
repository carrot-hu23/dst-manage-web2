import {http} from '../utils/http';

export interface PatchField {
    key: string;
    group: string;
    type: 'bool' | 'number' | 'text';
    label: string;
    default: string;
    description?: string;
    category?: 'unchanged' | 'behavior' | 'advanced';
    recommended?: boolean;
    placement?: 'top';
    min?: number;
    max?: number;
    options?: {value: string; label: string}[];
    readonly?: boolean;
    secret?: boolean;
    omit_if_empty?: boolean;
}

export interface PatchStatus {
    supported: boolean;
    reason: string;
    installed: boolean;
    enabled: boolean;
    managed: boolean;
    version: string;
    directory: string;
    bin: number;
    config: string;
    default_config: string;
    default_version: string;
    metadata_source: 'patch' | 'none';
    aliases: Record<string, string> | null;
    cpu_config: string;
    config_error: string;
    config_exists: boolean;
    process_error: string;
    schema: PatchField[];
    processes: {pid: number; shard: string; loaded: boolean}[];
}

export async function getFlPatch(): Promise<PatchStatus> {
    // Bypass responses cached by earlier panel versions.
    const {data} = await http.get('/api/fl-patch', {params: {_t: Date.now()}});
    return data.data;
}

export async function setFlPatchEnabled(enabled: boolean): Promise<void> {
    await http.put('/api/fl-patch/enabled', {enabled});
}

export async function saveFlPatchConfig(config: string, cpu_config: string): Promise<void> {
    await http.put('/api/fl-patch/config', {config, cpu_config});
}

export async function installFlPatch(file: File): Promise<void> {
    const body = new FormData();
    body.append('file', file);
    await http.post('/api/fl-patch/install', body, {timeout: 120000});
}
