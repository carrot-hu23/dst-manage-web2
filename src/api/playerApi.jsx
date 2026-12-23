import { http } from "../utils/http";

async function addBlackListPlayerListApi(cluster,playerList) {
    const url = '/api/game/player/blacklist'
    const response = await http.post(url, {
        blacklist: playerList
    },{
        headers: {
            'Cluster': cluster,
        }
    })
    return response.data
}

export {addBlackListPlayerListApi}
