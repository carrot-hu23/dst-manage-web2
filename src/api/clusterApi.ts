import {http} from "../utils/http";

export interface ApiResponse<T = unknown> {
    code: number;
    msg?: string;
    data?: T;
}

export interface KvParams {
    key: string;
    value?: unknown;
}

async function getKv(key: string): Promise<ApiResponse<unknown>> {
    const url = `/api/kv?key=${encodeURIComponent(key)}`
    const data = await http.get(url)
    return data.data
}

async function saveKv(params: KvParams): Promise<ApiResponse<unknown>> {
    const url = '/api/kv'
    const data = await http.post(url, params)
    return data.data
}

export {getKv, saveKv}
