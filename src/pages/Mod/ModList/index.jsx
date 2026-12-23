import React, {useEffect, useRef, useState} from 'react';
import _ from "lodash";
import {Row, Col, Button, Space, Tooltip, message, Alert, Popconfirm, Spin, Select} from 'antd';
import {useNavigate} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {format, parse} from "lua-json";

import {updateModinfosApi} from '../../../api/modApi.jsx';
import ModItem from "./ModItem/index.jsx";
import ModConfigOptions from "../ModConfigOptions/index.jsx";
import {updateLevelsApi} from "../../../api/levelApi";
import i18n from "i18next";
import {useUserPreferences} from "../../../hooks/useUserPreferences.ts";

// eslint-disable-next-line react/prop-types
export default ({modList, setModList,defaultConfigOptionsRef, modConfigOptionsRef, changeLevel, selectedLevelUuid, levels, archiveGeneration, onLevelsSaved}) => {

    const { t } = useTranslation()
    const navigate = useNavigate();
    const lang = i18n.language
    const {isDismissed, dismissAlert} = useUserPreferences()

    const [confirmLoading, setConfirmLoading] = useState(false);
    const [mod, setMod] = useState({})
    const saving = useRef(false)
    const removedMods = useRef(new Set())
    useEffect(() => {
        removedMods.current.clear()
    }, [selectedLevelUuid])
    const [showModTips1Alert, setShowModTips1Alert] = useState(true)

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
            for (const {modid, enable, option_defaults} of targetModList) {
                if (enable === undefined) continue
                const workshop = isWorkshopId(modid) ? `workshop-${modid}` : modid
                const defaults = enable ? (option_defaults ?? modConfigOptionsRef.current[modid]) : {}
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

    // Serialize full-list writes. A late response may only touch the same
    // editor instance, including when the user switches away and back.
    async function saveLevels(syncAll, removeId) {
        if (saving.current) return false
        if (!archiveGeneration || !levels.some(item => item.uuid === selectedLevelUuid)) {
            message.warning(t('level.fetch.error'))
            return false
        }
        const options = defaultConfigOptionsRef.current
        const nextMods = removeId === undefined ? modList : modList.filter(item => item.modid !== removeId)
        const newLevels = []
        for (const item of levels) {
            if (!syncAll && item.uuid !== selectedLevelUuid) {
                newLevels.push(item)
                continue
            }
            const modoverrides = formatModOverride(nextMods,
                item.uuid === selectedLevelUuid ? '' : item.modoverrides)
            if (modoverrides === null) return false
            newLevels.push({...item, modoverrides})
        }
        saving.current = true
        setConfirmLoading(true)
        try {
            const resp = await updateLevelsApi({levels: newLevels}, archiveGeneration)
            if (options !== defaultConfigOptionsRef.current) return false
            if (resp.code !== 200) {
                message.warning(resp.msg || t('level.save.error'))
                return false
            }
            if (removeId !== undefined) {
                removedMods.current.add(removeId)
                options.delete(removeId)
                delete modConfigOptionsRef.current[removeId]
                setModList(current => current.filter(item => item.modid !== removeId))
            }
            // Keep the saved files and their original generation together.
            onLevelsSaved(newLevels)
            message.success(t(removeId !== undefined ? 'mod.delete.ok' : syncAll ? 'mod.save.ok' : 'level.save.success'))
            return true
        } catch (error) {
            message.error(error.response?.data?.msg || t(removeId !== undefined ? 'mod.delete.error' : 'level.save.error'))
            return false
        } finally {
            saving.current = false
            setConfirmLoading(false)
        }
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
            })
            .catch(() => message.error(t('mod.update.error')))
            .finally(() => setConfirmLoading(false))
    }

    const removeMod = modId => saveLevels(false, modId)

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
            setModList(uniqueModList);
            return
        }

        setMod(current => uniqueModList.find(item => item.modid === current?.modid) || uniqueModList[0] || {})
    }, [modList, setModList])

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
        if (!saving.current) changeLevel(value)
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
                        <Button type="primary" disabled={!selectedLevelUuid || confirmLoading} onClick={() => saveLevels(true)}>{t('mod.save')}</Button>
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
                            disabled={confirmLoading}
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
                            disabled={!selectedLevelUuid || confirmLoading}
                            onClick={()=>saveLevels(false)}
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
                                            changeMod={setMod}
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
                                key={JSON.stringify([selectedLevelUuid, mod.modid])}
                                mod={mod}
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
