import {http} from "../utils/http";
import type {
  ClusterIniResponse,
  PlayerListResponse,
  SaveClusterIniRequest,
  ApiResponse,
  LevelData,
  CreateLevelData
} from '../type';

// A generation belongs to the loaded editor snapshot, never to a global client.
type LevelListResponse = ApiResponse<LevelData[]> & {archiveGeneration: number};
function editOptions(archiveGeneration: number) {
  return {params: {archiveGeneration: archiveGeneration || 0}, timeout: 1000 * 60 * 30};
}

export async function getLevelListApi(cluster?: string): Promise<LevelListResponse> {
  const url = `/api/cluster/level`;
  const response = await http.get(url, {headers: {Cluster: cluster}});
  return response.data;
}

export async function createLevelApi(level: CreateLevelData, archiveGeneration: number): Promise<ApiResponse<LevelData>> {
  const url = `/api/cluster/level`;
  const response = await http.post(url, level, editOptions(archiveGeneration));
  return response.data;
}

export async function deleteLevelApi(levelName: string, archiveGeneration: number): Promise<ApiResponse<void>> {
  const url = `/api/cluster/level?levelName=${encodeURIComponent(levelName)}`;
  const response = await http.delete(url, editOptions(archiveGeneration));
  return response.data;
}

export async function updateLevelsApi(levels: { levels: LevelData[] }, archiveGeneration: number): Promise<ApiResponse<void>> {
  const url = `/api/cluster/level`;
  const response = await http.put(url, levels, editOptions(archiveGeneration));
  return response.data;
}

// Whitelist APIs
export async function getWhitelistApi(cluster: string): Promise<ApiResponse<PlayerListResponse>> {
  const url = '/api/game/8level/whitelist';
  const response = await http.get(url, {
    headers: {
      'Cluster': cluster,
    }
  });
  return response.data;
}

export async function saveWhitelistApi(cluster: string, list: PlayerListResponse, original: PlayerListResponse): Promise<ApiResponse<void>> {
  const url = '/api/game/8level/whitelist';
  const response = await http.put(url, {
    whitelist: list, original
  }, {
    headers: {
      'Cluster': cluster,
    }
  });
  return response.data;
}

// Adminlist APIs
export async function getAdminlistApi(cluster: string): Promise<ApiResponse<PlayerListResponse>> {
  const url = '/api/game/8level/adminilist';
  const response = await http.get(url, {
    headers: {
      'Cluster': cluster,
    }
  });
  return response.data;
}

export async function saveAdminlistApi(cluster: string, list: PlayerListResponse, original: PlayerListResponse): Promise<ApiResponse<void>> {
  const url = '/api/game/8level/adminilist';
  const response = await http.put(url, {
    adminlist: list, original
  }, {
    headers: {
      'Cluster': cluster,
    }
  });
  return response.data;
}

// Blacklist APIs
export async function getBlacklistApi(cluster: string): Promise<ApiResponse<PlayerListResponse>> {
  const url = '/api/game/8level/blacklist';
  const response = await http.get(url, {
    headers: {
      'Cluster': cluster,
    }
  });
  return response.data;
}

export async function saveBlacklistApi(cluster: string, list: PlayerListResponse, original: PlayerListResponse): Promise<ApiResponse<void>> {
  const url = '/api/game/8level/blacklist';
  const response = await http.put(url, {
    blacklist: list, original
  }, {
    headers: {
      'Cluster': cluster,
    }
  });
  return response.data;
}

// ClusterIni APIs
export async function getClusterIniApi(cluster: string): Promise<ClusterIniResponse> {
  const url = '/api/game/8level/clusterIni';
  const response = await http.get(url, {
    headers: {
      'Cluster': cluster,
    }
  });
  return response.data;
}

export async function saveClusterIniApi(
  cluster: string, 
  data: SaveClusterIniRequest
): Promise<ApiResponse<void>> {
  const url = '/api/game/8level/clusterIni';
  const response = await http.post(url, data, {
    headers: {
      'Cluster': cluster,
    }
  });
  return response.data;
}

export async function readLevelServerLogApi(
  cluster: string,
  levelName: string,
  lines: number
): Promise<ApiResponse<string[]>> {
  const url = `/api/game/level/server/log?levelName=${encodeURIComponent(levelName)}&lines=${lines}`;
  const response = await http.get(url, {
    headers: {
      'Cluster': cluster,
    }
  });
  return response.data;
}
