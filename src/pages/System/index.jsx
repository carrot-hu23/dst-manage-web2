import React, {useState} from "react";

import {Tabs} from "antd";
import {useTranslation} from "react-i18next";
import DstConfigSetting from "./DstConfigSetting/index.jsx";
import TimedTask from "./TimedTask/index.jsx";
import AutoGameUpdate from "./AutoGameUpdate/index.jsx";
import AutoGameDown from "./AutoGameDown/index.jsx";
import AutoModUpdate from "./AutoModUpdate/index.jsx";
import WebLinkSetting from "./WebLinkSetting/index.jsx";
import ThemeSetting from "./ThemeSetting/index";


const System = () => {

    const {t} = useTranslation()

    const [activeTab, setActiveTab] = useState('1');
    const items = [
        {
            key: '1',
            label: t('setting.dstConfig'),
            children: <DstConfigSetting/>,
        },
        {
            key: '2',
            label: t('setting.timedTask'),
            children: <TimedTask active={activeTab === '2'}/>,
        },
        {
            key: '3',
            label: t('setting.autoGameUpdate'),
            children: <AutoGameUpdate/>,
        },
        {
            key: '4',
            label: t('setting.autoGameDown'),
            children: <AutoGameDown/>,
        },
        {
            key: '5',
            label: t('setting.autoModUpdate'),
            children: <AutoModUpdate />,
        },
        {
            key: '7',
            label: t('setting.webLinkSetting'),
            children: <WebLinkSetting/>,
        },
        {
            key: '6',
            label: t('setting.theme'),
            children: <ThemeSetting />,
        },
    ];
    return (
        <Tabs activeKey={activeTab} onChange={setActiveTab} items={items}/>

    )
}

export default System