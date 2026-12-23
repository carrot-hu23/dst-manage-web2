import React, {lazy, useEffect, useState} from "react";
import PageBoundary from "../../components/PageBoundary";
import {useTranslation} from "react-i18next";
import {Skeleton, Tabs} from 'antd';
import {useLevelsStore} from "../../store/useLevelsStore.tsx";
import {getLevelStatusApi} from "../../api/level.jsx";
import GameOperator from "./GameOperator/index.jsx";
import {useParams} from "react-router-dom";

const RemoteControl = lazy(() => import("./RemoteControl/index.jsx"));
const TooManyItemsPlus = lazy(() => import("../TooManyItemsPlus/index"));
const RenderCustomCommands = lazy(() => import("../CustomCommands/RenderCustomCommands.tsx"));
const CustomCommands = lazy(() => import("../CustomCommands/index.tsx"));

const Panel = () => {

    const { t } = useTranslation()
    const { cluster, name } = useParams()
    const setLevels = useLevelsStore((state) => state.setLevels)
    const [loading, setLoading] = useState(true)

    useEffect(()=>{
        setLoading(true)
        getLevelStatusApi()
            .then(resp => {
                if (resp.code === 200) {
                    const levels = resp.data
                    const items = []
                    levels.forEach(level=>{
                        const item = {
                            key: level.uuid,
                            uuid: level.uuid,
                            archiveGeneration: level.archiveGeneration,
                            levelName: level.levelName,
                            location: '未知',
                            ps: level.ps,
                            Ps: level.Ps,
                            status: level.status
                        }
                        items.push(item)
                    })
                    setLevels(items)
                }
                setLoading(false)
            })
    }, [cluster, name])

    const items = [
        {
            key: '1',
            label: t('panel.panel'),
            children: <GameOperator/>
        },
        {
            key: '2',
            label: t('panel.remote'),
            children: <PageBoundary><RemoteControl/></PageBoundary>,
        },
        {
            key: '3',
            label: 'TooManyItemsPlus',
            children: <PageBoundary><TooManyItemsPlus/></PageBoundary>,
        },
        {
            key: '5',
            label: t('panel.customCommands'),
            children: <PageBoundary><RenderCustomCommands/></PageBoundary>,
        },
        {
            key: '6',
            label: t('panel.customCommandsEdit'),
            children: <PageBoundary><CustomCommands/></PageBoundary>,
        },
    ];

    return (
        <>
            <Skeleton loading={loading} >
                <Tabs items={items}/>
            </Skeleton>
        </>
    )
};

export default Panel
