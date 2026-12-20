import {useEffect, useState} from "react";
import {Badge, Button, Drawer, message, Modal, Popconfirm, Space, Spin, Typography} from "antd";
import {useTranslation} from "react-i18next";
import {useParams} from "react-router-dom";

import {timestampToString} from "../../../utils/dateUitls";
import {getModInfoFileApi, updateModApi} from "../../../api/modApi.jsx";
import ModThumbnail from "../ModThumbnail.jsx";

import OptionSelect from "./OptionsSelect/index.jsx";
import i18n from "i18next";
import {useModPreferences} from "../../../hooks/useModPreferences";

const { Paragraph } = Typography;

const ModInfo = ({mod}) => {
    const {t} = useTranslation()
    const author = mod.mod_config?.author
    return (
        <>
            <Space size={16} wrap>
                <ModThumbnail src={mod.img}/>
                <div>
                    <span style={{
                        fontSize: '16px',
                        fontWeight: 500
                    }}>
                        {mod?.name.slice(0, 20)}
                    </span>
                    <br/>
                    <span>{t('mod.modid')}:{mod?.modid}</span>
                    <br/>
                    {typeof author === 'string' && author.trim() && <span>{t('mod.author')}: {author}</span>}
                </div>
                <div>
                    <span>{t('mod.version')}: {mod?.mod_config?.version}</span>
                    <div>{t('mod.lasttime')}: {timestampToString(mod.last_time * 1000)}</div>
                    <span>{mod?.mod_config?.dont_starve_compatible === true && <span>{t('mod.dst.compatible')}</span>}</span>
                    <span>{mod?.mod_config?.dont_starve_compatible === false && <span>-</span>}</span>
                </div>
            </Space>
            <br/><br/>
            <div>
                <span>
                    {mod?.mod_config?.description}
                </span>
            </div>
        </>
    )
}


export default ({mod, setModList, defaultConfigOptionsRef, modConfigOptionsRef}) => {

    const {cluster} = useParams()
    const {t} = useTranslation()
    const lang = i18n.language

    const [open, setOpen] = useState(false);
    const [spinning, setSpinning] = useState(false)
    const [savePreferenceLoading, setSavePreferenceLoading] = useState(false)

    const {saveModPreference} = useModPreferences()

    // 旧版接口已返回完整配置。精简列表仅在打开抽屉时读取本地 modinfo。
    const needsConfig = mod.installed && mod.option_defaults !== undefined && !mod.configLoaded
    useEffect(() => {
        if (!open || !needsConfig) return
        let active = true
        getModInfoFileApi(cluster, mod.modid).then(resp => {
            if (!active) return
            if (resp?.code !== 200 || resp.data?.modid !== mod.modid) throw new Error()
            const raw = resp.data.mod_config
            const config = (typeof raw === 'string' ? JSON.parse(raw || '{}') : raw) ?? {}
            if (config.configuration_options != null && !Array.isArray(config.configuration_options)) {
                throw new Error('Invalid configuration_options')
            }
            // 更新或重新订阅会替换摘要，旧请求不能覆盖新版本。
            setModList(current => current.map(item =>
                item.modid === mod.modid && item.option_defaults === mod.option_defaults
                    ? {...item, mod_config: {...config, configuration_options: config.configuration_options ?? undefined}, configLoaded: true}
                    : item
            ))
        }).catch(() => {
            if (active) {
                setOpen(false)
                message.warning(t('mod.fetch.error'))
            }
        })
        return () => { active = false }
    }, [open, needsConfig, cluster, mod.modid, mod.option_defaults, setModList, t])

    function updateMod() {
        setSpinning(true)
        updateModApi(cluster, mod.modid, lang)
            .then(resp => {
                if (resp?.code === 200 && resp.data?.modid === mod.modid) {
                    setModList(current => current.map(item =>
                        item.modid === resp.data.modid
                            ? {...resp.data, installed: true, enable: item.enable}
                            : item
                    ))
                    message.success(t('mod.update.ok'))
                } else {
                    message.warning(resp?.msg || t('mod.update.error'))
                }
            })
            .catch(() => message.error(t('mod.update.error')))
            .finally(() => setSpinning(false))
    }

    async function handleSavePreference() {
        setSavePreferenceLoading(true)
        try {
            const currentConfig = defaultConfigOptionsRef.current.get(mod.modid)
            if (!currentConfig) {
                message.warning(t('mod.preference.no.config'))
                return
            }
            const success = await saveModPreference(mod.modid, currentConfig)
            if (success) {
                message.success(t('mod.preference.save.ok'))
            } else {
                message.error(t('mod.preference.save.error'))
            }
        } catch (error) {
            console.error('Save preference error:', error)
            message.error(t('mod.preference.save.error'))
        } finally {
            setSavePreferenceLoading(false)
        }
    }

    return (
        <>
            <Spin spinning={spinning}>
                {!mod.installed && <>
                    <span>{t('mod.none')}</span>
                </>
                }

                {(mod.installed && mod.modid === null || mod.modid === undefined) ? (
                    <span>{t('mod.choose.please')}</span>
                ) : (
                    <>
                        <div
                            style={{
                                height: '56vh',
                                overflowY: 'auto',
                                overflowX: 'auto',
                            }}
                        >
                            <ModInfo mod={mod}/>
                        </div>

                        <Space size={16}>
                            <Button type="primary" onClick={() => setOpen(true)}>
                                {t('mod.options')}
                            </Button>
                            <Popconfirm
                                title={t('mod.update.title')}
                                okText="Yes"
                                cancelText="No"
                                onConfirm={() => updateMod()}
                            >
                                {mod.update && <Badge dot>
                                    <Button style={{
                                        backgroundColor: "#149b6e"
                                    }} type="primary">
                                        {t('mod.update')}
                                    </Button>
                                </Badge>}
                                {!mod.update && <Button type="primary">
                                    {t('mod.update')}
                                </Button>}
                            </Popconfirm>
                            <Button>
                                <a
                                    target={'_blank'}
                                    href={`https://steamcommunity.com/sharedfiles/filedetails/?id=${mod.modid}`}
                                    rel="noreferrer"
                                >
                                    {t('mod.workshop')}
                                </a>
                            </Button>
                        </Space>
                    </>
                )}

                <Drawer
                    closable={{ placement: 'end' }}
                    getContainer={document.body}
                    title={`${mod?.name}`}
                    // centered
                    open={open}
                    onOk={() => {
                        setOpen(false);
                    }}
                    onClose={() => setOpen(false)}
                    width={860}
                    destroyOnClose
                    footer={null}
                    // extra={
                    //     <Button
                    //         type="primary"
                    //         loading={savePreferenceLoading}
                    //         onClick={handleSavePreference}
                    //     >
                    //         {t('mod.preference.save')}
                    //     </Button>
                    // }
                >
                    {needsConfig ? <Spin/> : <div>
                        {mod?.mod_config?.configuration_options !== undefined && (
                            <OptionSelect
                                mod={mod}
                                defaultConfigOptionsRef={defaultConfigOptionsRef}
                                modConfigOptionsRef={modConfigOptionsRef}
                            />
                        )}
                        {mod?.mod_config?.configuration_options === undefined && mod?.mod_config?.author === undefined &&<>
                            <Paragraph>
                               {t('mod.download.error.title')}
                            </Paragraph>
                            <Paragraph>
                               {t('mod.download.error.retry')}
                            </Paragraph>
                            <Paragraph>
                               {t('mod.download.error.tips')}
                            </Paragraph>
                        </>}
                        {mod?.mod_config?.configuration_options === undefined && mod?.mod_config?.author !== undefined &&<>
                            <br/>
                            <br/>
                            <span>{t('mod.tips4')}</span>
                        </>}
                    </div>}
                </Drawer>

            </Spin>
        </>

    )
}
