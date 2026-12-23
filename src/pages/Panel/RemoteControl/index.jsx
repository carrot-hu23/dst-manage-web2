import React, {useEffect, useState} from "react";
import {useTranslation} from "react-i18next";

import {Button, Input, Select, Space, message, Spin, Divider, Tag} from 'antd';
import {sendCommandApi} from "../../../api/commdApi.ts";
import {useLevelsStore} from "../../../store/useLevelsStore.tsx";
import {ProCard} from "@ant-design/pro-components";
import OtherIOrder from "../../TooManyItemsPlus/OtherIOrder.tsx";


const {TextArea} = Input;

export default () => {
    const {t} = useTranslation()
    const levels = useLevelsStore((state) => state.levels)

    useEffect(() => {
        const historyJson = localStorage.getItem('history');
        let history = JSON.parse(historyJson);
        if (history === null) {
            history = []
        }
        setHistoryCommand(history)
    }, [])

    function addHistory(command) {
        const h = [...historyCommand]
        h.push(command)
        setHistoryCommand(h)
        localStorage.setItem("history", JSON.stringify(h))
    }

    function removeHistory(command) {
        const h = [...historyCommand]
        const j = h.filter(o => command !== o)
        setHistoryCommand(j)
        localStorage.setItem("history", JSON.stringify(j))
    }

    const [historyCommand, setHistoryCommand] = useState([])

    const [command, setCommand] = useState('');
    const [command2, setCommand2] = useState('');
    const [spin, setSpin] = useState(false)

    const onchange = (e) => {
        setCommand(e.target.value);
    };
    const onchange2 = (e) => {
        setCommand2(e.target.value);
    };

    const [commandLevel, setCommandLevel] = useState(levels[0]?.key)
    const [announcementLevel, setAnnouncementLevel] = useState(levels[0]?.key)

    const send = async (level, text, announce = false) => {
        if (!text.trim() || !levels.some(item => item.key === level)) {
            message.warning(t('panel.command.required'))
            return
        }
        setSpin(true)
        try {
            const payload = announce ? 'c_announce(' + JSON.stringify(text) + ')' : text
            const resp = await sendCommandApi("", level, payload)
            if (resp.code !== 200) {
                message.error(resp.msg || t('panel.command.send.error'))
                return
            }
            addHistory(text)
            message.success(t('panel.command.send.success'))
        } catch (error) {
            message.error(error.response?.data?.msg || t('panel.command.send.error'))
        } finally {
            setSpin(false)
        }
    }

    return (
        <ProCard>

            <OtherIOrder />
            <Divider/>
            <Spin spinning={spin} tip={t('panel.command.sending')}>
                <Space size={8}>
                    <Select
                        value={commandLevel}
                        style={{
                            width: 120,
                        }}
                        onChange={setCommandLevel}
                        options={levels.map(level => {
                            return {
                                value: level.key,
                                label: level.levelName,
                            }
                        })}
                    />
                </Space>
                <br/><br/>
                <TextArea onChange={onchange} rows={3}/>
                <br/><br/>
                <Button type="primary" onClick={() => send(commandLevel, command)}>
                    {t('panel.remote.send.command')}
                </Button>

                <Divider/>


                <Space size={8}>
                    <Select
                        value={announcementLevel}
                        style={{
                            width: 120,
                        }}
                        onChange={setAnnouncementLevel}
                        options={levels.map(level => {
                            return {
                                value: level.key,
                                label: level.levelName,
                            }
                        })}
                    />
                </Space>
                <br/><br/>
                <TextArea onChange={onchange2} rows={3}/>
                <br/><br/>
                <Button type="primary" onClick={() => send(announcementLevel, command2, true)}>
                    {t('panel.remote.send.message')}
                </Button>
            </Spin>
            <br/>
            <div>
                {t('panel.remote.send.history')}:
                {historyCommand.map(c => (
                    <Tag key={c} closeIcon onClose={() => removeHistory(c)}>{c}</Tag>
                ))}
            </div>

        </ProCard>
    );
}