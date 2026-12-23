import {http} from "../utils/http";

const url = '/api/auto/check2'

export async function autoCheck2Api(cluster, checkType, signal) {
    const response = await http.get(url, {
        headers: {Cluster: cluster},
        params: {checkType},
        signal,
    })
    return response.data
}

export async function saveAutoCheck2Api(cluster, data) {
    const response = await http.post(url, {
        ...data,
        enable: data.enable ? 1 : 0,
    }, {headers: {Cluster: cluster}})
    return response.data
}
