import {http} from "../utils/http";

const base = '/api/game/backup'

async function request(cluster, method, path = '', options = {}) {
    const {data} = await http.request({
        url: base + path,
        method,
        headers: {Cluster: cluster},
        ...options,
    })
    if (data?.code !== 200) throw new Error(data?.msg || '')
    return data
}

export function createBackupApi(cluster) {
    return request(cluster, 'post', '', {timeout: 0})
}

export function getBackupApi(cluster) {
    return request(cluster, 'get', '', {params: {_t: Date.now()}})
}

export function deleteBackupApi(cluster, fileNames) {
    return request(cluster, 'delete', '', {data: {fileNames}})
}

export function renameBackupApi(cluster, data) {
    return request(cluster, 'put', '', {data})
}

export function restoreBackupApi(cluster, backupName) {
    return request(cluster, 'get', '/restore', {params: {backupName}, timeout: 0})
}

export function uploadBackupApi(cluster, files) {
    const data = new FormData()
    files.forEach(file => data.append('file', file))
    return request(cluster, 'post', '/upload', {data, timeout: 0})
}

export function backupDownloadUrl(fileName) {
    return base + '/download?fileName=' + encodeURIComponent(fileName)
}

export function getBackupSnapshotsSettingApi(cluster) {
    return request(cluster, 'get', '/snapshot/setting')
}

export function saveBackupSnapshotsSettingApi(cluster, values) {
    const data = {...values, enable: values.enable ? 1 : 0, isCSave: values.isCSave ? 1 : 0}
    return request(cluster, 'post', '/snapshot/setting', {data})
}

export function getBackupSnapshotsList(cluster) {
    return request(cluster, 'get', '/snapshot/list', {params: {_t: Date.now()}})
}

export function backupError(error, fallback) {
    return error.response?.data?.msg || error.message || fallback
}
