import React, {useEffect, useState} from "react";
import {useParams} from "react-router-dom";
import {useTranslation} from "react-i18next";

import {Alert, Button, Image, message, Popconfirm, Select, Skeleton, Space, Spin, Table, Tag} from "antd";

import {deleteUgcModAcfFileApi, getUgcModAcfApi} from "../../../api/modApi.jsx";
import {getLevelStatusApi} from "../../../api/level.jsx";
import {formatTimestamp} from "../../../utils/dateUitls";



export default () => {
    const {cluster} = useParams()
    const { t } = useTranslation()


    const [acfworkshops, setAcfworkshops] = useState([])
    const [levels, setLevels] = useState([])
    const [levelName, setLevelName] = useState('')
    const [spin, setSpin] = useState(false)
    const [loading, setLoading] = useState(true)

    async function queryAcf(uuid) {
        setSpin(true)
        setAcfworkshops([])
        try {
            const resp = await getUgcModAcfApi(cluster, uuid)
            if (resp.code === 200) {
                setAcfworkshops(resp.data ?? [])
            } else {
                message.error(resp.msg || t('mod.fetch.error'))
            }
        } catch {
            message.error(t('mod.fetch.error'))
        } finally {
            setSpin(false)
        }
    }

    useEffect(() => {
        let active = true
        async function init() {
            try {
                const resp = await getLevelStatusApi(cluster)
                if (!active) return
                if (resp.code !== 200) {
                    message.error(resp.msg || t('level.fetch.error'))
                    return
                }
                const worlds = (resp.data ?? []).filter(level => level.uuid)
                setLevels(worlds)
                const initial = worlds.find(level => level.isMaster) ?? worlds[0]
                if (initial) {
                    setLevelName(initial.uuid)
                    await queryAcf(initial.uuid)
                }
            } catch {
                if (active) message.error(t('level.fetch.error'))
            } finally {
                if (active) setLoading(false)
            }
        }
        init()
        return () => { active = false }
    }, [cluster])

    function handleChange(uuid) {
        setLevelName(uuid)
        queryAcf(uuid)
    }

    async function removeMod(workshopId) {
        setSpin(true)
        try {
            const resp = await deleteUgcModAcfFileApi(cluster, levelName, workshopId)
            if (resp.code === 200) {
                setAcfworkshops(rows => rows.filter(row => row.workshopId !== workshopId))
                message.success(t('mod.ugc.delete.success'))
            } else {
                message.warning(resp.msg || t('mod.delete.error'))
            }
        } catch (error) {
            message.error(error.response?.data?.msg || t('mod.delete.error'))
        } finally {
            setSpin(false)
        }
    }

    const columns = [
        {
            title: t('mod.ugc.image'),
            dataIndex: 'img',
            key: 'img',
            render:  (_, record) => (<Image preview={false} width={48} src={record.img} />),
        },
        {
            title: t('mod.ugc.name'),
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: t('mod.ugc.workshopId'),
            dataIndex: 'workshopId',
            key: 'workshopId',
            render: (_, record) => (
                <a
                    target={'_blank'}
                    href={`https://steamcommunity.com/sharedfiles/filedetails/?id=${record.workshopId}`}
                    rel="noreferrer"
                >
                    {record.workshopId}
                </a>
            )
        },
        {
            title: t('mod.ugc.timeUpdated'),
            dataIndex: 'timeupdated',
            key: 'timeupdated',
            render: (_, record)=>(
                <>{formatTimestamp(record.timeupdated)}</>
            )
        },
        {
            title: t('mod.ugc.timeLast'),
            dataIndex: 'timelast',
            key: 'timelast',
            render: (_, record)=>(
                <>{formatTimestamp(record.timelast)}</>
            )
        },
        {
            title: t('mod.ugc.needUpdate'),
            key: 'tags',
            dataIndex: 'tags',
            render: (_,  record) => (
                <>
                    {record.timelast > record.timeupdated && (
                        <Tag color={'red'}>
                            <span>{t('panel.y')}</span>
                        </Tag>
                    )}
                    {record.timelast <= record.timeupdated && (
                        <Tag >
                            <span>{t('panel.n')}</span>
                        </Tag>
                    )}
                </>
            ),
        },
        {
            title: t('panel.action'),
            key: 'action',
            render: (_, record) => (
                <Space size="middle">
                    <Popconfirm
                        title={t('mod.ugc.delete.title')}
                        description={t('mod.ugc.delete.desc')}
                        onConfirm={() => removeMod(record.workshopId)}
                        okText={t('panel.y')}
                        cancelText={t('panel.n')}
                    >
                        <Button type="link">{t('mod.ugc.delete.title')}</Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <>
            <Skeleton loading={loading}>

                {levels.length === 0 && (
                    <span>{t('mod.ugc.no.levels')}</span>
                ) }

                {levels.length > 0 && (
                    <Spin spinning={spin}>
                        <Skeleton loading={loading} active>
                            <Alert style={{
                                marginBottom: '4px'
                            }} message={t('mod.ugc.restart.tips')} type="info" showIcon closable />
                            <br/>
                            <Space size={8}>
                                <span>{t('mod.ugc.level')}</span>
                                <Select
                                    style={{
                                        width: 120,
                                    }}
                                    onChange={handleChange}
                                    value={levelName}
                                    disabled={spin}
                                    options={levels.map(level=>({
                                            value: level.uuid,
                                            label: level.levelName || level.uuid,
                                        }))}
                                />
                                <Button type={'primary'} disabled={spin} onClick={() => queryAcf(levelName)}>{t('panel.query')}</Button>
                            </Space>
                            <br/><br/>
                            <Table key={levelName} rowKey="workshopId" scroll={{x: 500}} columns={columns} dataSource={acfworkshops} />
                        </Skeleton>
                    </Spin>
                )}
            </Skeleton>
        </>
    )
}
