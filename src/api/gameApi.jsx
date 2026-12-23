import { http } from "../utils/http";

async function repairModDownloadApi(cluster) {
    const response = await http.post('/api/game/mod-download/repair', null, {
        headers: {'Cluster': cluster},
    })
    return response.data
}

async function updateGameApi(cluster, isDelete) {
    const url = '/api/game/update?isDelete=' + isDelete
    const response = await http.get(url, {
        timeout: 1000*60*10,
        headers: {
            'Cluster': cluster,
        }
    })
    return response.data
}

async function archiveApi(cluster) {
    const url = "/api/game/archive"
    const response = await http.get(url,{
        headers: {
            'Cluster': cluster,
        }
    })
    return response.data
}

export {repairModDownloadApi, updateGameApi, archiveApi}
