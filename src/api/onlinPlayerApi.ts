import { http } from "../utils/http";

async function getOnlinePlayersApi(cluster: string,levelName: string) {
    const url = `/api/game/8level/players?levelName=${encodeURIComponent(levelName)}`
    const response = await http.get(url,{
        headers: {
            'Cluster': cluster,
        }
    })
    return response.data
}

async function getAllOnlinePlayersApi(cluster: string) {
    const url = `/api/game/8level/players/all`
    const response = await http.get(url,{
        headers: {
            'Cluster': cluster,
        }
    })
    return response.data
}

type PlayerAction = {
    levelName: string
    kuId: string
    action: string
    destination?: string
}

export async function playerActionApi(cluster: string, action: PlayerAction, signal?: AbortSignal) {
    const {data} = await http.post('/api/game/8level/players/action', action, {
        headers: {Cluster: cluster},
        timeout: 15000,
        signal
    })
    return data
}

export {
    getOnlinePlayersApi,
    getAllOnlinePlayersApi,
}