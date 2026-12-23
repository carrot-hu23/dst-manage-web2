import {http} from "../utils/http";

async function getLevelStatusApi(cluster) {
    const url = '/api/game/8level/status'
    const response = await http.get(url, {
        params: {_t: Date.now()},
        headers: {
            'Cluster': cluster,
        }
    })
    return response.data
}

async function startLevelApi(cluster,levelName,checked) {

    let url = ""
    // 启动
    if(checked) {
        url = `/api/game/8level/start?levelName=${encodeURIComponent(levelName)}`
    } else {
        url = `/api/game/8level/stop?levelName=${encodeURIComponent(levelName)}`
    }

    const response = await http.get(url,{
        timeout: 120000,
        headers: {
            'Cluster': cluster,
        }
    })
    return response.data
}

async function cleanLevelApi(cluster, level, archiveGeneration) {
    const {data} = await http.post('/api/game/clean/level', {level, archiveGeneration}, {
        headers: {Cluster: cluster},
        timeout: 120000,
    })
    return data
}

async function startAllLevelApi(cluster,checked) {

    let url = ""
    // 启动
    if(checked) {
        url = `/api/game/8level/start/all`
    } else {
        url = `/api/game/8level/stop/all`
    }

    const response = await http.get(url,{
        timeout: 120000,
        headers: {
            'Cluster': cluster,
        }
    })
    return response.data
}

export {getLevelStatusApi, startLevelApi, cleanLevelApi, startAllLevelApi}
