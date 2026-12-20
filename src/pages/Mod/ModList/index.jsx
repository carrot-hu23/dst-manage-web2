import React, {useEffect, useRef, useState} from 'react';
import _ from "lodash";
import {Row, Col, Button, Space, Tooltip, message, Alert, Popconfirm, Spin, Select} from 'antd';
import {useNavigate, useParams} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {format, parse} from "lua-json";

import {updateModinfosApi} from '../../../api/modApi.jsx';
import ModItem from "./ModItem/index.jsx";
import ModConfigOptions from "../ModConfigOptions/index.jsx";
import {useLevelsStore} from "../../../store/useLevelsStore";
import {updateLevelsApi} from "../../../api/clusterLevelApi.jsx";
import i18n from "i18next";
import {useUserPreferences} from "../../../hooks/useUserPreferences.ts";

// eslint-disable-next-line react/prop-types
export default ({modList, setModList,defaultConfigOptionsRef, modConfigOptionsRef, changeLevel, selectedLevelUuid}) => {

    const levels = useLevelsStore((state) => state.levels)
    const reFlushLevels = useLevelsStore((state) => state.reFlushLevels)
    const { t } = useTranslation()
    const navigate = useNavigate();
    const {cluster} = useParams()
    const lang = i18n.language
    const {isDismissed, dismissAlert} = useUserPreferences()

    const [confirmLoading, setConfirmLoading] = useState(false);
    const [mod, setMod] = useState({})
    const modListRef = useRef(modList)
    const levelsRef = useRef(levels)
    const removedMods = useRef(new Set())
    useEffect(() => {
        removedMods.current.clear()
    }, [selectedLevelUuid])
    const [showModTips1Alert, setShowModTips1Alert] = useState(true)

    const changeMod = (mod) => {
        const _mod = _.cloneDeep(mod);
        setMod(_mod)
    }

    const changeEnable = (modId) => {
        const newModList = modList.map(mod =>
            mod.modid === modId ? { ...mod, enable: !mod.enable } : mod
        );
        setModList(newModList);
    };

    function isWorkshopId(str) {
        return /^[0-9]+$/.test(str);
    }

    function formatModOverride(targetModList = modList, otherWorld = '') {
        try {
            const workShops = {}
            // 同步时保留仅存在于目标世界的禁用配置。
            if (otherWorld) {
                for (const [key, entry] of Object.entries(parse(otherWorld))) {
                    if (entry?.enabled === false && !removedMods.current.has(key.replace(/^workshop-/, ''))) {
                        workShops[key] = entry
                    }
                }
            }
            for (const {modid, enable} of targetModList) {
                if (enable === undefined) continue
                const workshop = isWorkshopId(modid) ? `workshop-${modid}` : modid
                const defaults = enable ? modConfigOptionsRef.current[modid] : {}
                const options = {...defaults, ...defaultConfigOptionsRef.current.get(modid)}
                workShops[workshop] = {
                    configuration_options: _.omitBy(options, (v, key) => key === 'null' || v == null),
                    enabled: enable
                }
            }
            const result = format(workShops, {singleQuote: false})
            parse(result)
            return result
        } catch (error) {
            console.error(error)
            message.warning(t('mod.parse.error'))
            return null
        }
    }

    function saveModConfig() {
        const newLevels = []
        for (const item of levelsRef.current) {
            const modoverrides = formatModOverride(modListRef.current,
                item.uuid === selectedLevelUuid ? '' : item.modoverrides)
            if (modoverrides === null) return Promise.resolve(false)
            newLevels.push({...item, modoverrides})
        }
        console.log("save all levels modoverrides", newLevels)
        return updateLevelsApi({levels: newLevels})
            .then(resp => {
                if (resp.code === 200) {
                    message.info(t('mod.save.ok'))
                    reFlushLevels(cluster)
                    return true
                } else {
                    message.warning(t('level.save.error'))
                    message.warning(resp.msg)
                    return false
                }
            })
            .catch(error => {
                console.log(error);
                message.error(t('mod.save.error'))
                return false
            })
    }

    function saveLevelMod() {
        if (!selectedLevelUuid) {
            message.warning(t('level.fetch.error'))
            return
        }
        const modoverrides = formatModOverride()
        if (modoverrides === null) return
        const newLevels = levels.map(item=>{
            if (item.uuid === selectedLevelUuid) {
                return {...item, modoverrides}
            }
            return item
        })
        updateLevelsApi({levels: newLevels})
            .then(resp => {
                if (resp.code === 200) {
                    message.success(t('level.save.success'))
                    reFlushLevels(cluster)
                        .then(resp=>{

                        })
                } else {
                    message.warning(t('level.save.error'))
                    message.warning(resp.msg)
                }
            })
            .catch(error => {
                console.log(error)
                message.error(t('level.save.error'))
            })
        console.log(newLevels)
    }

    function updateModConfigOptions() {
        setConfirmLoading(true)
        updateModinfosApi(lang)
            .then(data => {
                if (data.code === 200) {
                    message.success(t('mod.update.ok'))
                } else {
                    message.warning(t('mod.update.error'))
                }
                setConfirmLoading(false)
            })
    }

    const removeMod = (modId) => {
        const newModList = modList.filter(mod => mod.modid !== modId)
        const modoverrides = formatModOverride(newModList)
        if (modoverrides === null) return Promise.resolve(false)
        const newLevels = levelsRef.current.map(item => {
            if (item.uuid === selectedLevelUuid) {
                return {...item, modoverrides}
            }
            return item
        })
        return updateLevelsApi({levels: newLevels})
            .then(resp => {
                if (resp.code === 200) {
                    removedMods.current.add(modId)
                    defaultConfigOptionsRef.current.delete(modId)
                    delete modConfigOptionsRef.current[modId]
                    modListRef.current = newModList
                    setModList([...newModList])
                    setMod(current => current?.modid === modId ? (newModList[0] || {}) : current)
                    message.success(t('mod.delete.ok'))
                    reFlushLevels(cluster)
                    return true
                } else {
                    message.warning(t('level.save.error'))
                    message.warning(resp.msg)
                    return false
                }
            })
            .catch(error => {
                console.log(error)
                message.error(t('mod.delete.error'))
                return false
            })
    }

    useEffect(() => {
        // 去重：根据 modid 去重，保留第一个
        const uniqueModList = modList.reduce((acc, current) => {
            const existingMod = acc.find(item => item.modid === current.modid);
            if (!existingMod) {
                acc.push(current);
            }
            return acc;
        }, []);

        // 如果去重后的列表和原列表不同，更新列表
        if (uniqueModList.length !== modList.length) {
            modListRef.current = uniqueModList
            setModList(uniqueModList);
            return
        }

        modListRef.current = uniqueModList
        setMod(current => uniqueModList.find(item => item.modid === current?.modid) || uniqueModList[0] || {})
    }, [modList, setModList])

    useEffect(() => {
        levelsRef.current = levels
    }, [levels])

    useEffect(() => {
        // 检查用户是否已关闭提示
        isDismissed('mod-tips1').then(dismissed => {
            setShowModTips1Alert(!dismissed)
        })
    }, [isDismissed])

    const handleDismissModTips1 = async () => {
        const success = await dismissAlert('mod-tips1')
        if (success) {
            setShowModTips1Alert(false)
            message.success(t('mod.dismiss.success'))
        }
    }

    const updateModSize = modList.filter(mod=>mod.update)
    const selectedLevel = levels.find(item => item.uuid === selectedLevelUuid) || levels[0] || {}

    const handleChange = (value) => {
        changeLevel(value)
    }

    return (
        <div translate="no">
            <Spin spinning={confirmLoading}>
                {showModTips1Alert && (
                    <div style={{
                        paddingBottom: 8
                    }}>
                        <Alert
                            message={t('mod.tips1')}
                            type={'info'}
                            showIcon
                            closable
                            action={
                                <Button size="small" type="link" onClick={handleDismissModTips1}>
                                    {t('mod.dismiss.button')}
                                </Button>
                            }
                        />
                    </div>
                )}

                    {updateModSize.length > 0 && <>
                        <div style={{
                            paddingBottom: 8
                        }}>
                            <Alert message={t('mod.update.pending.count', {count: updateModSize.length})} type="warning" showIcon
                                   closable/>
                        </div>
                    </>}
                    <Space size={16} wrap>
                        <Button type="primary" onClick={() => saveModConfig()}>{t('mod.save')}</Button>
                        <Popconfirm
                            title={t('mod.tips2')}
                            okText={t('panel.y')}
                            cancelText={t('panel.n')}
                            onConfirm={() => updateModConfigOptions()}
                        >
                            <Button type="primary">{t('mod.update.all')}</Button>
                        </Popconfirm>
                        <Tooltip
                            title={t('mod.tips3')}>
                            <Button type="primary"
                                    onClick={() => navigate(`/mod/add/:modId`)}>{t('mod.upload.modinfo')}</Button>
                        </Tooltip>
                        <Select
                            style={{
                                width: 120,
                            }}
                            onChange={handleChange}
                            value={selectedLevelUuid || undefined}
                            options={levels.map(level=>{
                                return {
                                    value: level.uuid,
                                    label: level.levelName || level.uuid,
                                }
                            })}
                        />
                        <Button
                            type="primary"
                            style={{
                                backgroundColor: '#00B96B'
                            }}
                            onClick={()=>saveLevelMod()}
                        >{t('mod.save.to', {name: selectedLevel?.levelName || selectedLevel?.uuid || ''})}</Button>
                    </Space>
                    <br/><br/>
                    <Row gutter={24}>
                        <Col span={10} xs={24} md={10} lg={10}>
                            <div className={'scrollbar'} style={{
                                height: 'calc(100vh - 320px)',
                                minHeight: '400px',
                                overflowY: 'auto',
                                overflowX: 'auto'
                            }}>
                                {modList.length > 0 && <div>
                                    {modList.map((item, index) =>
                                        <ModItem
                                            key={item.modid}
                                            mod={item}
                                            changeMod={changeMod}
                                            changeEnable={changeEnable}
                                            removeMod={removeMod}
                                            setModList={setModList}
                                        />)}
                                </div>}
                            </div>
                            <br/>
                        </Col>
                        <Col span={14} xs={24} md={14} lg={14}>
                            {mod.modid !== undefined && <ModConfigOptions
                                mod={mod}
                                setMod={setMod}
                                setModList={setModList}
                                defaultConfigOptionsRef={defaultConfigOptionsRef}
                                modConfigOptionsRef={modConfigOptionsRef}
                            />}
                        </Col>
                    </Row>
            </Spin>
        </div>
)
}
