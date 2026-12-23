import React, {useEffect, useState} from "react";
import {Alert, Button, Empty, Skeleton, Tabs} from "antd";
import {useParams} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {autoCheck2Api} from "../../../api/autoCheckApi.jsx";
import Recovery from "./Recovery.jsx";

export function AutoCheckSettings({checkType}) {
    const {cluster} = useParams()
    const {t} = useTranslation()
    const [rows, setRows] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [reload, setReload] = useState(0)

    useEffect(() => {
        const controller = new AbortController()
        setLoading(true)
        setError(null)
        autoCheck2Api(cluster, checkType, controller.signal)
            .then(resp => {
                if (controller.signal.aborted) return
                if (resp?.code !== 200 || !Array.isArray(resp.data)) {
                    setError(resp?.msg || '')
                    return
                }
                setRows(resp.data)
            })
            .catch(err => {
                if (!controller.signal.aborted) setError(err.response?.data?.msg || '')
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false)
            })
        return () => controller.abort()
    }, [cluster, checkType, reload])

    if (loading) return <Skeleton active/>
    const refresh = <Button onClick={() => setReload(value => value + 1)}>{t('backup.refresh')}</Button>
    if (error !== null) {
        return <Alert type="error" showIcon message={error || t('customCommands.load.error')} action={refresh}/>
    }
    if (!rows.length) return <Empty>{refresh}</Empty>

    return <Tabs tabBarExtraContent={refresh}
        items={rows.map(row => ({
            key: JSON.stringify([row.clusterName, row.checkType, row.uuid]),
            label: checkType === 'UPDATE_GAME' ? t('setting.autoGameUpdate.tabLabel') : row.levelName || row.uuid,
            children: <Recovery autoCheck={row}/>,
        }))}
    />
}

export default function AutoGameDown() {
    return <AutoCheckSettings checkType="LEVEL_DOWN"/>
}
