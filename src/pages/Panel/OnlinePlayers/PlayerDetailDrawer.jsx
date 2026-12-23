import {Alert, Button, Card, Descriptions, Divider, Drawer, Image, List, Progress, Skeleton, Space, Tag} from 'antd';
import {useTranslation} from "react-i18next";
import {dstRoles} from '../../../utils/dst';
import style from '../../DstServerList/index.module.css';
import {useEffect, useState} from "react";
import {playerActionApi} from "../../../api/onlinPlayerApi.ts";
import {useParams} from "react-router-dom";

function parseDetails(data) {
    const stats = ['health', 'hunger', 'sanity']
    if (!stats.every(key => ['current', 'max', 'percent'].every(field => Number.isFinite(data?.[key]?.[field])))) {
        return null
    }
    // The bundled Lua serializer writes an empty table as {} even for lists.
    const items = value => Array.isArray(value) ? value :
        value && typeof value === 'object' && Object.keys(value).length === 0 ? [] : null
    const inventory = items(data.inventory_items)
    const backpack = items(data.backpack_items)
    if (!inventory || !backpack || [...inventory, ...backpack].some(item => !item || typeof item.name !== 'string')) {
        return null
    }
    return {...data, inventory_items: inventory, backpack_items: backpack}
}

export default ({player, visible, onClose, levelName}) => {
    const {t} = useTranslation()
    const {cluster} = useParams()
    const [data, setData] = useState(null)
    const [error, setError] = useState('')
    const [attempt, setAttempt] = useState(0)
    const kuId = player?.kuId

    useEffect(() => {
        if (!visible || !kuId || !levelName) return
        const controller = new AbortController()
        setData(null)
        setError('')
        playerActionApi(cluster, {levelName, kuId, action: 'detail'}, controller.signal)
            .then(result => {
                if (controller.signal.aborted) return
                const details = result.code === 200 && parseDetails(result.data)
                if (details) setData(details)
                else setError(result.code === 409 ? 'panel.playerGone' : 'panel.playerDetailsFailed')
            })
            .catch(() => {
                if (!controller.signal.aborted) setError('panel.playerDetailsFailed')
            })
        return () => controller.abort()
    }, [cluster, levelName, kuId, visible, attempt])

    if (!player) return null
    const failure = !levelName || !kuId ? 'panel.playerGone' : error

    return (
        <Drawer
            title={(
                <Space size="middle">
                    <Image preview={false} width={48} src={dstRoles[player.role] || dstRoles.mod}/>
                    <span className={style.icon}>{player.name}</span>
                    <Tag>KuId: {player.kuId}</Tag>
                    <Tag color="blue">{t('panel.day')}: {player.day}</Tag>
                </Space>
            )}
            width={800}
            open={visible}
            onClose={onClose}
            footer={null}
        >
            {failure ? (
                <Alert type="warning" showIcon message={t(failure)}
                       action={<Button size="small" onClick={() => setAttempt(n => n + 1)}>{t('panel.query')}</Button>}/>
            ) : data ? (
                <>
                    {/* 三维状态 */}
                    <Card title={t('panel.playerStats')} size="small">
                        <Space direction="vertical" style={{width: '100%'}} size="middle">
                            <div>
                                <div style={{marginBottom: 8}}>
                                    <Tag color="#ff4d4f">{t('panel.health')}</Tag> {data.health.current.toFixed(1)}/{data.health.max}
                                </div>
                                <Progress percent={data.health.percent} strokeColor="#ff4d4f" showInfo={false}/>
                            </div>
                            <div>
                                <div style={{marginBottom: 8}}>
                                    <Tag color="#faad14">{t('panel.hunger')}</Tag> {data.hunger.current.toFixed(1)}/{data.hunger.max}
                                </div>
                                <Progress percent={data.hunger.percent} strokeColor="#faad14" showInfo={false}/>
                            </div>
                            <div>
                                <div style={{marginBottom: 8}}>
                                    <Tag color="#722ed1">{t('panel.sanity')}</Tag> {data.sanity.current.toFixed(1)}/{data.sanity.max}
                                </div>
                                <Progress percent={data.sanity.percent} strokeColor="#722ed1" showInfo={false}/>
                            </div>
                        </Space>
                    </Card>

                    <Divider/>

                    {/* 环境状态 */}
                    <Card title={t('panel.environmentStatus')} size="small">
                        <Descriptions bordered size="small" column={2}>
                            <Descriptions.Item label={t('panel.temperature')}>{data.temperature}°C</Descriptions.Item>
                            <Descriptions.Item label={t('panel.moisture')}>{data.moisture}%</Descriptions.Item>
                        </Descriptions>
                    </Card>

                    <Divider/>

                    {/* 装备 */}
                    <Card title={t('panel.equipment')} size="small">
                        <Descriptions bordered size="small" column={3}>
                            <Descriptions.Item label={t('panel.headEquipment')}>{data.head_equipment?.name || t('panel.none')}</Descriptions.Item>
                            <Descriptions.Item label={t('panel.handEquipment')}>{data.hand_equipment?.name || t('panel.none')}</Descriptions.Item>
                            <Descriptions.Item label={t('panel.bodyEquipment')}>{data.body_equipment?.name || t('panel.none')}</Descriptions.Item>
                        </Descriptions>
                    </Card>

                    <Divider/>

                    {/* 背包物品 */}
                    <Card title={t('panel.backpackItems')} size="small" style={{marginBottom: 16}} extra={<Tag color="blue">{t('panel.quantity')}: {data.backpack_items.length}</Tag>}>
                        {data.backpack_items.length > 0 ? (
                            <List
                                size="small"
                                dataSource={data.backpack_items}
                                renderItem={item => (
                                    <List.Item>
                                        <Tag>{t('panel.slot', {n: item.slot})}</Tag>
                                        <span style={{flex: 1, marginLeft: 8}}>{item.name}</span>
                                        <Tag color="blue">x{item.count}</Tag>
                                        <Tag color="green">{t('panel.freshness', {n: item.freshness})}</Tag>
                                    </List.Item>
                                )}
                            />
                        ) : (
                            <div style={{textAlign: 'center', color: '#999', padding: '20px 0'}}>
                                {t('panel.backpackEmpty')}
                            </div>
                        )}
                    </Card>

                    {/* 物品栏 */}
                    <Card title={t('panel.inventory')} size="small" extra={<Tag color="orange">{t('panel.quantity')}: {data.inventory_items.length}</Tag>}>
                        {data.inventory_items.length > 0 ? (
                            <List
                                size="small"
                                dataSource={data.inventory_items}
                                renderItem={item => (
                                    <List.Item>
                                        <Tag>{t('panel.slot', {n: item.slot})}</Tag>
                                        <span style={{flex: 1, marginLeft: 8}}>{item.name}</span>
                                        <Tag color="blue">x{item.count}</Tag>
                                        <Tag color="green">{t('panel.freshness', {n: item.freshness})}</Tag>
                                    </List.Item>
                                )}
                            />
                        ) : (
                            <div style={{textAlign: 'center', color: '#999', padding: '20px 0'}}>
                                {t('panel.inventoryEmpty')}
                            </div>
                        )}
                    </Card>
                </>
            ) : (
                <Skeleton active/>
            )}


        </Drawer>
    );
};
