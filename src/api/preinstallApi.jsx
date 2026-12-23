import {http} from "../utils/http";

export async function installedTemplatesApi() {
    const {data} = await http.get('/api/game/preinstall')
    return data
}

export async function applyTemplateApi(cluster, name) {
    const {data} = await http.post('/api/game/preinstall', {name}, {
        headers: {Cluster: cluster},
        timeout: 30 * 60 * 1000,
    })
    return data
}
