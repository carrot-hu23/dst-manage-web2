import {useEffect, useMemo, useRef, useState} from "react";
import {useParams} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {Alert, message, Skeleton, Tabs} from "antd";
import {parse} from "lua-json";

import {getMyModInfoList} from "../../api/modApi.jsx";
import ModList from "./ModList/index.jsx";

import Workshop from "./Workshop/index.jsx";
import UgcAcf from "./UgcAcf/index.jsx";
import {getLevelListApi} from "../../api/levelApi";
import {useModPreferences} from "../../hooks/useModPreferences";


export default () => {

    const {cluster} = useParams()
    const { t } = useTranslation()

    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('1')
    const [selectedLevelUuid, setSelectedLevelUuid] = useState('')

    // 模组列表展示数据
    const [modList, setmodList] = useState([])
    // 仅订阅和明确禁用都显示为关闭，分组时保留各自的配置状态和组内顺序。
    const sortedModList = useMemo(() => [
        ...modList.filter(mod => mod.enable),
        ...modList.filter(mod => !mod.enable)
    ], [modList])
    const subscriptions = useRef(new Map())
    const authors = useMemo(() => new Map(modList
        .filter(mod => mod.installed)
        .map(mod => [mod.modid, mod.mod_config?.author])), [modList])
    // 模组默认的配置项 Module default configuration items
    const defaultConfigOptionsRef = useRef(new Map())
    // 模组配置项
    const modConfigOptionsRef = useRef({})

    const {getAllPreferences, applyPreference} = useModPreferences()
    const preferencesRef = useRef({})

    // Keep complete files local. A delayed panel status response must never become a save payload.
    const [levels, setLevels] = useState([])
    const [archiveGeneration, setArchiveGeneration] = useState(0)

    useEffect(() => {
        let active = true
        const fetchData = async () => {
            setLoading(true)
            setLevels([])
            setArchiveGeneration(0)
            setSelectedLevelUuid('')
            setmodList([])
            subscriptions.current = new Map()
            modConfigOptionsRef.current = {}
            const [modInfoListResp, snapshot, preferences] = await Promise.all([
                getMyModInfoList(cluster), getLevelListApi(cluster), getAllPreferences()
            ])
            if (!active) return
            if (snapshot.code !== 200 || !snapshot.archiveGeneration || !Array.isArray(snapshot.data)) {
                message.warning(snapshot.msg || t('level.fetch.error'))
                return
            }
            const loadedLevels = snapshot.data
            if (modInfoListResp.code !== 200) {
                message.warning(t('mod.fetch.error'))
                return
            }
            setLevels(loadedLevels)
            setArchiveGeneration(snapshot.archiveGeneration)
            subscriptions.current = new Map((modInfoListResp.data ?? []).map(mod => [mod.modid, mod]))
            const defaultLevel = findDefaultLevel(loadedLevels)
            preferencesRef.current = preferences
            initModConfigList(defaultLevel)
        }
        fetchData().catch(() => {
            if (active) message.warning(t('mod.fetch.error'))
        }).finally(() => {
            if (active) setLoading(false)
        })
        return () => {
            active = false
            defaultConfigOptionsRef.current = new Map()
        }
    }, [cluster])

    function findDefaultLevel(levelList) {
        if (!Array.isArray(levelList) || levelList.length === 0) {
            return null
        }
        return levelList.find(level => level.uuid === 'Master') || levelList[0]
    }

    function changeLevel(newLevel) {
        const selectedLevel = levels.find(level=>level.uuid === newLevel)
        if (!selectedLevel) {
            message.warning(t('level.fetch.error'))
            return
        }
        initModConfigList(selectedLevel)
    }

    // 新订阅或更新的模组跨世界可用。从单个世界移除不等于取消订阅。
    useEffect(() => {
        for (const mod of modList) {
            if (mod.installed) subscriptions.current.set(mod.modid, mod)
        }
    }, [modList])

    function initModConfigList(level) {
        const overrides = parseModoverrides(level?.modoverrides)
        if (!overrides) return
        setSelectedLevelUuid(level?.uuid ?? '')
        const modOptions = {}
        const currentOptions = new Map()
        const visibleModList = []

        // 订阅决定是否显示，当前世界的配置只决定开关和选项。
        for (const mod of subscriptions.current.values()) {
            const {modid} = mod
            const override = overrides.get(modid)
            const options = mod.mod_config?.configuration_options
            const defaults = mod.option_defaults ?? {}
            if (!mod.option_defaults && Array.isArray(options)) {
                for (const item of options) {
                    if (item.default !== '' && item.name !== "null" && item.name !== undefined) {
                        defaults[item.name] = item.default
                    }
                }
            }
            modOptions[modid] = {...defaults}
            const config = override?.configuration_options ?? applyPreference(modid, preferencesRef.current)
            currentOptions.set(modid, {...config})
            // undefined 表示仅订阅，false 表示世界中明确禁用，二者保存时不能混用。
            visibleModList.push({...mod, installed: true, enable: override?.enabled})
            overrides.delete(modid)
        }

        // 仅在当前世界有配置的模组仍可补装或移除。
        overrides.forEach((override, modid) => {
            currentOptions.set(modid, override.configuration_options)
            visibleModList.push({
                mod_config: {},
                name: "",
                update: false,
                modid,
                installed: false,
                enable: override.enabled
            })
        })

        defaultConfigOptionsRef.current = currentOptions
        modConfigOptionsRef.current = modOptions
        setmodList(visibleModList)
    }

    function parseModoverrides(modoverrides) {
        if (!modoverrides) return new Map()
        try {
            const overrides = new Map()
            for (const [key, entry] of Object.entries(parse(modoverrides))) {
                const modid = key.replaceAll('"', '').replace(/^workshop-/, '')
                overrides.set(modid, {
                    enabled: entry?.enabled !== false,
                    configuration_options: {...entry?.configuration_options}
                })
            }
            return overrides
        } catch (error) {
            message.warning(t('mod.parse.error'))
            return null
        }
    }


    const items = [
        {
            key: '1',
            label: t('mod.Setting'),
            children: archiveGeneration ? <ModList modList={sortedModList} setModList={setmodList}
                               defaultConfigOptionsRef={defaultConfigOptionsRef}
                               modConfigOptionsRef={modConfigOptionsRef}
                               levels={levels} archiveGeneration={archiveGeneration} onLevelsSaved={setLevels}
                               changeLevel={changeLevel}
                               selectedLevelUuid={selectedLevelUuid}
            /> : <Alert type="error" message={t('level.fetch.error')}/>,
        },
        {
            key: '2',
            label: t('mod.Subscribe'),
            children: <Workshop addModList={setmodList} authors={authors}/>,
        },
        {
            key: '3',
            label: t('mod.UgcMod'),
            children: <UgcAcf />,
        },
    ];

    return (
        <>
            <Skeleton loading={loading}>
                <Tabs activeKey={activeTab} items={items} onChange={(key) => {
                    setActiveTab(key)
                }}/>
            </Skeleton>
        </>
    )
}
