import {create} from 'zustand'

// Only panel status goes here. Editable world files belong to the editor.
type Level = {
    key: string
    uuid: string
    levelName: string
    status: boolean
    archiveGeneration: number
    location: string
    Ps?: Record<string, string>
    ps?: Record<string, string>
}

interface LevelsStore {
    levels: Level[]
    getLevels: () => Level[]
    setLevels: (newLevels: Level[]) => void
}

export const useLevelsStore = create<LevelsStore>((set, get) => ({
    levels: [],
    getLevels: () => get().levels,
    setLevels: (levels) => set({levels}),
}))
