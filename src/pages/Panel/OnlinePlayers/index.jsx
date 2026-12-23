/* eslint-disable no-unused-vars */
/* eslint-disable react/prop-types */
import {useParams} from "react-router-dom";
import React, {useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";

import {Alert, Image, Skeleton, Col, Button, Space, Spin, Select, List, Tag, Row} from 'antd';

import {dstRoles} from '../../../utils/dst';
import style from "../../DstServerList/index.module.css";
import HiddenText from "../../Home/HiddenText/HiddenText";
import {useLevelsStore} from "../../../store/useLevelsStore.tsx";
import {getAllOnlinePlayersApi, getOnlinePlayersApi} from "../../../api/onlinPlayerApi";
import PlayerBtn from "./PlayerBtn.jsx";
import PlayerDetailDrawer from "./PlayerDetailDrawer.jsx";
import {ProCard} from "@ant-design/pro-components";


const Online = () => {
    const {t} = useTranslation()

    const {cluster} = useParams()
    const [loading, setLoading] = useState(true)
    const [spin, setSpin] = useState(false)

    const levels = useLevelsStore((state) => state.levels)
    const [playerList, setPlayerList] = useState([])
    const [queryError, setQueryError] = useState("")

    const notHasLevels = levels === undefined || levels === null || levels.length === 0
    const [levelName, setLevelName] = useState(undefined)
    const [detailPlayer, setDetailPlayer] = useState(null)

    const requestId = useRef(0)
    const queryPlayers = async (world) => {
        const id = ++requestId.current
        setLevelName(world)
        setSpin(true)
        setDetailPlayer(null)
        setPlayerList([])
        setQueryError("")
        try {
            const resp = world ? await getOnlinePlayersApi(cluster, world) : await getAllOnlinePlayersApi(cluster)
            if (id !== requestId.current) return
            if (resp.code === 206) setQueryError(resp.msg)
            else if (resp.code !== 200) throw new Error(resp.msg)
            setPlayerList(resp.data || [])
        } catch (error) {
            if (id !== requestId.current) return
            setPlayerList([])
            setQueryError(error.response?.data?.msg || error.message || t('customCommands.load.error'))
        } finally {
            if (id === requestId.current) {
                setSpin(false)
                setLoading(false)
            }
        }
    }

    useEffect(() => {
        queryPlayers()
        return () => { requestId.current++ }
    }, [cluster])

    const handleChange = (value) => {
        queryPlayers(value)
    }

    return (
        <ProCard
            title={t('panel.playerList')}
            extra={<Space size={8}>
                <Select
                    style={{
                        width: 120,
                    }}
                    onChange={handleChange}
                    placeholder={t("panel.query_all")}
                    value={levelName}
                    options={levels.map(level => ({
                        value: level.key,
                        label: level.levelName,
                    }))}
                />
                <Button type={'primary'} size={'small'} onClick={() => {
                    queryPlayers(levelName)
                }}>{t('panel.query')}</Button>
                <Button type={'primary'} size={'small'} onClick={() => {
                    queryPlayers()
                }}>{t('panel.query_all')}</Button>
                <Tag color={queryError ? 'orange' : 'green'}>{queryError && !playerList.length ? '—' : playerList.length}</Tag>
            </Space>}>
            {queryError && <Alert type="warning" showIcon message={queryError}/> }
            {notHasLevels && (
                <span>{t('panel.noLevelsAvailable')}</span>
            )}

            {!notHasLevels && (!queryError || playerList.length > 0) && (
                <Spin spinning={spin}>
                    <Skeleton loading={loading} active>
                        <List
                            pagination={{
                                position: "bottom",
                                align: "end",
                                showSizeChanger: true,
                                total: playerList.length,
                                pageSizeOptions: [5, 10, 20, 50, 100]
                            }}
                            rowKey="kuId"
                            dataSource={playerList}
                            renderItem={(item) => (
                                <List.Item key={item.kuId}>
                                    <Space align="center" size={'middle'}>
                                        <div>
                                            <Image preview={false} width={48}
                                                   src={dstRoles[item.role] || dstRoles.mod}/>
                                        </div>
                                        <div className={style.icon}>
                                            {item.name}
                                        </div>
                                        <div>
                                                <span style={{color: '#1677ff'}}>
                                                    <HiddenText text={item.kuId}/>
                                                </span>
                                        </div>
                                    </Space>
                                    <div>{item.day}{t('panel.day')}</div>
                                    <Space>
                                        <Tag>{levels.find(level => level.key === item.levelName)?.levelName || item.levelName}</Tag>
                                        <PlayerBtn key={item.kuId} player={item} levelName={item.levelName}
                                                   playerList={playerList.filter(p => p.levelName === item.levelName)}/>
                                        <Button type="default" size="small" onClick={() => setDetailPlayer(item)}>
                                            {t('panel.playerDetails')}
                                        </Button>
                                    </Space>

                                </List.Item>
                            )}
                        />
                    </Skeleton>
                </Spin>
            )}

            {detailPlayer && <PlayerDetailDrawer
                player={detailPlayer}
                visible={!!detailPlayer}
                onClose={() => setDetailPlayer(null)}
                levelName={detailPlayer.levelName}
            />}

        </ProCard>

    )
}

export default Online