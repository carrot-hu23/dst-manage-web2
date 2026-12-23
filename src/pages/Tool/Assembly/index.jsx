/* eslint-disable */
import {
    Button,
    Form,
    Input,
    InputNumber,
    Space,
    Switch,
    Tabs,
    Alert,
    Divider,
    Skeleton, message, Select,
} from 'antd';
import React, {useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {format, parse} from "lua-json";
import {MinusCircleOutlined, PlusOutlined} from "@ant-design/icons";

import {getLevelListApi, updateLevelsApi} from "../../../api/levelApi";


// lua-json represents an empty Lua table as an array. Convert maps before
// assigning named fields, or its formatter will silently drop those fields.
function table(value) {
    if (!value || typeof value !== 'object' || (Array.isArray(value) && value.length)) {
        throw new Error('Expected a Lua table with named fields')
    }
    return {...value}
}

function overrides(level) {
    return table(parse(level.modoverrides.trim() || 'return {}'))
}

function parseWorldConfig(level, workshopId) {
    const mod = overrides(level)[workshopId]
    const config = mod?.configuration_options?.world_config
    if (config === undefined) return []
    return Object.entries(table(config)).map(([id, entry]) => ({...table(entry), id}))
}

export default () => {
    const {t} = useTranslation()
    const [levels, setLevels] = useState([])
    const [archiveGeneration, setArchiveGeneration] = useState(0)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [ready, setReady] = useState(false)
    const [form] = Form.useForm()
    const [workshopId, setWorkshopId] = useState(() => localStorage.getItem('workshop')?.trim() || 'workshop-1754389029')

    const updateWorkshopId = (value, source = levels) => {
        if (!source.length || saving) return
        const id = value.trim()
        setReady(false)
        try {
            if (!id) {
                message.warning(t('tool.assembly.cannotBeEmpty'))
                return
            }
            const master = source.find(level => level.uuid === 'Master') || source[0]
            form.setFieldsValue({world_config: parseWorldConfig(master, id)})
            setWorkshopId(id)
            setReady(true)
        } catch {
            form.setFieldsValue({world_config: []})
            message.error(t('mod.parse.error'))
        }
    }

    const saveWorkshop = async () => {
        if (saving || !ready || !archiveGeneration || !levels.length) return
        setSaving(true)
        try {
            await form.validateFields()
            const rows = form.getFieldValue('world_config')
            if (!Array.isArray(rows)) {
                message.warning(t('tool.assembly.cannotBeEmpty'))
                return
            }
            const worldConfig = {}
            for (const row of rows) {
                const id = row?.id?.trim()
                if (!id || Object.hasOwn(worldConfig, id)) {
                    message.warning(t('tool.assembly.saveError') + ' (ID ' + (id || '?') + ')')
                    return
                }
                worldConfig[id] = Object.fromEntries(
                    Object.entries(row).filter(([key, value]) => key !== 'id' && value !== undefined)
                )
            }
            const next = levels.map(level => {
                const mods = overrides(level)
                const mod = mods[workshopId] === undefined ? {enabled: true} : table(mods[workshopId])
                const options = mod.configuration_options === undefined ? {
                    default_galleryful: 0,
                    auto_balancing: true,
                    no_bat: true,
                    world_prompt: false,
                    say_dest: true,
                    migration_postern: false,
                    ignore_sinkholes: false,
                    open_button: true,
                    migrator_required: false,
                    force_population: false,
                    name_button: true,
                    always_show_ui: false,
                    gift_toasts_offset: 100,
                } : table(mod.configuration_options)
                mods[workshopId] = {...mod, configuration_options: {...options, world_config: worldConfig}}
                const modoverrides = format(mods, {singleQuote: false})
                parse(modoverrides)
                return {...level, modoverrides}
            })
            const resp = await updateLevelsApi({levels: next}, archiveGeneration)
            if (resp.code !== 200) {
                message.error(resp.msg || t('tool.assembly.saveError'))
                return
            }
            setLevels(next)
            message.success(t('tool.assembly.saveSuccess'))
        } catch (error) {
            if (!error?.errorFields) {
                message.error(error?.response?.data?.msg || t('tool.assembly.saveError'))
            }
        } finally {
            setSaving(false)
        }
    }

    useEffect(() => {
        let active = true
        getLevelListApi()
            .then(resp => {
                if (!active) return
                if (resp.code !== 200 || !resp.archiveGeneration || !Array.isArray(resp.data) || !resp.data.length) {
                    message.error(resp.msg || t('level.fetch.error'))
                    return
                }
                setArchiveGeneration(resp.archiveGeneration)
                setLevels(resp.data)
                updateWorkshopId(workshopId, resp.data)
            }).catch(() => {
                if (active) message.error(t('level.fetch.error'))
            }).finally(() => {
                if (active) setLoading(false)
            })
        return () => { active = false }
    }, [])

    const items = [
        {
            label: t('tool.tab.assembly'),
            children: <div>
                <SelectorMod form={form} updateWorkshopId={updateWorkshopId} workshopId={workshopId}
                             saveWorkshop={saveWorkshop} ready={ready} saving={saving} />
            </div>,
            key: '1',
        },
        {
            label: t('tool.assembly.tab.syncConfig'),
            children: <>
                <SyncConfig levels={levels} />
            </>,
            key: '2',
            forceRender: true,
        },
    ]

    return (
        <>
            <Skeleton loading={loading}>
                {archiveGeneration ? <Tabs items={items}/> : <Alert type="error" message={t('level.fetch.error')}/>}
            </Skeleton>
        </>
    )
}

const SelectorMod = ({form, updateWorkshopId, workshopId, saveWorkshop, ready, saving}) => {
    const {t} = useTranslation()

    const inputRef = useRef(null);

    const renderFields = () => {
        return (
            <Form
                form={form}
                disabled={saving || !ready}
            >
                <Form.List name="world_config">
                    {(fields, {add, remove}) => (
                        <>
                            {fields.map(({key, name, ...restField}) => (
                                <div key={key}>
                                    <Space
                                        key={key}
                                        style={{
                                            display: 'flex',
                                        }}
                                        align="baseline"
                                        size={[8, 16]}
                                        wrap
                                    >
                                        <Form.Item
                                            label={t('tool.assembly.field.worldId')}
                                            key={`${key}世界id`}
                                            {...restField}
                                            name={[name, 'id']}
                                            rules={[
                                                {
                                                    required: true,
                                                    message: t('tool.assembly.validation.worldIdRequired'),
                                                },
                                            ]}
                                        >
                                            <Input placeholder={t('tool.assembly.field.worldId')}/>
                                        </Form.Item>
                                        <Form.Item
                                            label={t('tool.assembly.field.worldName')}
                                            key={`${key}世界名称`}
                                            {...restField}
                                            name={[name, 'name']}
                                            rules={[
                                                {
                                                    required: true,
                                                    message: t('tool.assembly.validation.worldNameRequired'),
                                                },
                                            ]}
                                        >
                                            <Input placeholder={t('tool.assembly.field.worldNamePlaceholder')}/>
                                        </Form.Item>
                                        <Form.Item
                                            label={t('tool.assembly.field.category')}
                                            key={`${key}分类`}
                                            {...restField}
                                            name={[name, 'category']}
                                        >
                                            <Input placeholder={t('tool.assembly.field.categoryPlaceholder')}/>
                                        </Form.Item>
                                        <Form.Item
                                            label={t('tool.assembly.field.note')}
                                            key={`${key}提示信息`}
                                            {...restField}
                                            name={[name, 'note']}
                                        >
                                            <Input placeholder={t('tool.assembly.field.notePlaceholder')}/>
                                        </Form.Item>
                                        <Form.Item
                                            label={t('tool.assembly.field.galleryful')}
                                            key={`${key}人数`}
                                            {...restField}
                                            name={[name, 'galleryful']}
                                        >
                                            <InputNumber placeholder={t('tool.assembly.field.gallerfulPlaceholder')}/>
                                        </Form.Item>
                                        <Form.Item
                                            label={t('tool.assembly.field.extra')}
                                            key={`${key}不分流`}
                                            {...restField}
                                            name={[name, 'extra']}
                                            valuePropName="checked"
                                        >
                                            <Switch checkedChildren={t('panel.y')} unCheckedChildren={t('panel.n')}/>
                                        </Form.Item>
                                        <Form.Item
                                            label={t('tool.assembly.field.isCave')}
                                            key={`${key}洞穴`}
                                            {...restField}
                                            name={[name, 'is_cave']}
                                            valuePropName="checked"
                                        >
                                            <Switch checkedChildren={t('panel.y')} unCheckedChildren={t('panel.n')}/>
                                        </Form.Item>
                                        <Form.Item
                                            label={t('tool.assembly.field.invisible')}
                                            key={`${key}不可见`}
                                            {...restField}
                                            name={[name, 'invisible']}
                                            valuePropName="checked"
                                        >
                                            <Switch checkedChildren={t('panel.y')} unCheckedChildren={t('panel.n')}/>
                                        </Form.Item>
                                        <MinusCircleOutlined onClick={() => remove(name)}/>
                                    </Space>
                                    <Divider/>
                                </div>
                            ))}
                            <Form.Item>
                                <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined/>}>
                                    {t('tool.assembly.addField')}
                                </Button>
                            </Form.Item>
                        </>
                    )}
                </Form.List>
            </Form>
        )
    }

    return (
        <>
            <Alert message={t('tool.assembly.compatNotice')}
                   type="info"
                   showIcon
                   action={
                       <a target={'_blank'}
                          href="https://steamcommunity.com/sharedfiles/filedetails/?id=1754389029">{t('tool.assembly.details')}</a>
                   }
            />
            <br/>
            <Space size={16} wrap>
                <Space.Compact
                    style={{
                        width: '100%',
                    }}
                >
                    <Input defaultValue={workshopId} ref={inputRef} placeholder={t('tool.assembly.modIdPlaceholder')}/>
                    <Button type="primary" disabled={saving} onClick={() => {
                        updateWorkshopId(inputRef.current.input.value)
                    }}>{t('backup.refresh')}</Button>
                </Space.Compact>
                <Button size={"middle"} type="primary"
                        onClick={() => localStorage.setItem("workshop", inputRef.current.input.value)}
                >{t('tool.assembly.setDefault')}</Button>
            </Space>
            <br/><br/>
            {renderFields()}
            <br/><br/>
            <Button type="primary" disabled={!ready} loading={saving}
                    onClick={saveWorkshop}
            >{t('tool.assembly.saveConfig')}</Button>
        </>
    )
}


const SyncConfig = ({levels, saveSyncConfig})=>{
    const {t} = useTranslation()

    return(
        <>
            <Space size={16} wrap>
                <Select
                    defaultValue={levels[0]?.uuid}
                    style={{
                        width: 120,
                    }}
                    // onChange={handleChange}
                    options={levels.map((level, index)=>{
                        return{
                            value: level.uuid,
                            label: level.levelName,
                        }
                    })}
                />
                <span>{t('tool.assembly.sync')}</span>
                <Select
                    mode="multiple"
                    defaultValue={levels[0]?.uuid}
                    style={{
                        width: 120,
                    }}
                    // onChange={handleChange}
                    options={levels.map((level, index)=>{
                        return{
                            value: level.uuid,
                            label: level.levelName,
                        }
                    })}
                />
            </Space>
        </>
    )
}

