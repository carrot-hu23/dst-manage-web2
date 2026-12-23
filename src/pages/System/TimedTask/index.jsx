import React, {useEffect, useState} from "react";

import {
    Alert,
    Button,
    Form,
    Input,
    InputNumber,
    message,
    Modal,
    Popconfirm,
    Segmented,
    Select,
    Space,
    Table,
    Tag
} from "antd";


import {useParams} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {addJobTaskApi, deleteJobTaskApi, getJobTaskListApi, getTaskServerTime} from "../../../api/jobTaskApi.jsx";
import {getLevelListApi} from "../../../api/levelApi";

const {Option} = Select;
const { TextArea } = Input;

const taskTimeFormat = new Intl.DateTimeFormat(undefined, {
    timeZone: 'Etc/GMT-8', // IANA name for fixed UTC+8
    dateStyle: 'short',
    timeStyle: 'medium',
    hourCycle: 'h23',
});

function formatTaskTime(value) {
    if (!value || value.startsWith('0001-01-01')) return '—';
    return taskTimeFormat.format(new Date(value));
}

function TaskClocks() {
    const {t} = useTranslation();
    const [sample, setSample] = useState(null);
    const [unavailable, setUnavailable] = useState(false);
    const [, tick] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        let pending = false;
        async function sync() {
            if (document.hidden || pending) return;
            pending = true;
            const start = performance.now();
            try {
                const serverMs = await getTaskServerTime(controller.signal);
                const end = performance.now();
                if (controller.signal.aborted) return;
                const uncertainty = (end - start) / 2;
                setSample({serverMs, midpoint: start + uncertainty, uncertainty});
                setUnavailable(false);
            } catch {
                if (!controller.signal.aborted) {
                    setSample(null);
                    setUnavailable(true);
                }
            } finally {
                pending = false;
            }
        }
        void sync();
        const refresh = window.setInterval(sync, 30000);
        const clock = window.setInterval(() => tick(n => n + 1), 1000);
        document.addEventListener('visibilitychange', sync);
        return () => {
            controller.abort();
            window.clearInterval(refresh);
            window.clearInterval(clock);
            document.removeEventListener('visibilitychange', sync);
        };
    }, []);

    const browserMs = Date.now();
    const serverMs = sample && sample.serverMs + performance.now() - sample.midpoint;
    const delta = sample ? browserMs - serverMs : 0;
    const warn = sample && Math.abs(delta) > 5000 + sample.uncertainty;
    return <div style={{marginBottom: 16}}>
        <Space wrap>
            <span>{t('taskClock.browser')} (UTC+8)　{taskTimeFormat.format(browserMs)}</span>
            <span>{t('taskClock.server')} (UTC+8)　{sample ? taskTimeFormat.format(serverMs) : '—'}</span>
        </Space>
        {unavailable && <Alert type="warning" showIcon message={t('taskClock.unavailable')}/>}
        {warn && <Alert type="warning" showIcon message={t(delta > 0 ? 'taskClock.ahead' : 'taskClock.behind', {
            seconds: Math.round(Math.abs(delta) / 1000),
        })} description={t('taskClock.sync')}/>}
    </div>;
}

export default ({active}) => {

    const {t} = useTranslation()
    const jobTaskEnum = {
        "backup": t('setting.timedTask.category.backup'),
        "update": t('setting.timedTask.category.update'),
        "start": t('setting.timedTask.category.start'),
        "stop": t('setting.timedTask.category.stop'),
        "startGame": t('setting.timedTask.category.startGame'),
        "stopGame": t('setting.timedTask.category.stopGame'),

        "restart": t('setting.timedTask.category.restart'),
        "regenerate": t('setting.timedTask.category.regenerate'),
        "script": t('setting.timedTask.category.script'),
        "none": t('setting.timedTask.category.none')
    }

    const {cluster} = useParams()

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [data, setData] = useState([]);
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const dataSource = data.slice(startIndex, endIndex);

    const [isOpenAddJobTask, setIsOpenAddJobTask] = useState(false)

    function getJobTaskList() {
        getJobTaskListApi("")
            .then(resp => {
                const {data} = resp
                setData(data || [])
            })
    }
    useEffect(() => {
        getJobTaskList()
    }, [])

    const ShowAnnouncement = ({announcement}) =>{
        if (announcement === null || announcement === undefined) {
            announcement = ""
        }
        const list = announcement.split("\n")

        return(<>
            {list.map(item=>(
                <div>
                    {item}
                </div>
            ))}
        </>)
    }

    const columns = [
        {
            title: t('setting.timedTask.column.level'),
            dataIndex: 'levelName',
            key: 'levelName',
        },
        {
            title: t('setting.timedTask.column.jobId'),
            dataIndex: 'jobId',
            key: 'jobId',
        },
        {
            title: t('setting.timedTask.column.cron'),
            dataIndex: 'cron',
            key: 'cron',
        },
        {
            title: `${t('setting.timedTask.column.prev')} (UTC+8)`,
            dataIndex: 'prev',
            key: 'prev',
            render: formatTaskTime,
        },
        {
            title: `${t('setting.timedTask.column.next')} (UTC+8)`,
            dataIndex: 'next',
            key: 'next',
            render: formatTaskTime,
        },
        {
            title: t('setting.timedTask.column.valid'),
            dataIndex: 'valid',
            key: 'valid',
            render: (text, record, _, action) => (
                <>
                    {record.valid && <Tag color="green">{t('setting.timedTask.valid.active')}</Tag>}
                    {!record.valid && <Tag color="purple">{t('setting.timedTask.valid.inactive')}</Tag>}
                </>
            )
        },
        {
            title: t('setting.timedTask.column.comment'),
            dataIndex: 'comment',
            key: 'comment',
        },
        {
            title: t('setting.timedTask.column.announcement'),
            dataIndex: 'announcement',
            key: 'announcement',
            render: (text, record, _, action)=> <ShowAnnouncement announcement={record.announcement} />
        },
        {
            title: t('setting.timedTask.column.category'),
            dataIndex: 'category',
            key: 'category',
            render: (text, record, _, action)=> <Tag>{jobTaskEnum[record.category]}</Tag>
        },
        {
            title: t('panel.action'),
            key: 'action',
            render: (_, record) => (
                <Space size="middle">

                    <Popconfirm
                        title={t('setting.timedTask.delete.title')}
                        description={t('setting.timedTask.delete.desc')}
                        onConfirm={() => {
                            deleteJobTaskApi("", record.jobId)
                                .then(resp=>{
                                    if (resp.code !== 200) {
                                        message.error(t('setting.timedTask.delete.error'))
                                    } else {
                                        message.success(t('setting.timedTask.delete.ok'))
                                        getJobTaskList()
                                    }
                                })
                        }}
                        onCancel={() => {

                        }}
                        okText={t('panel.y')}
                        cancelText={t('panel.n')}
                    >
                        <Button type="link" danger >{t('backup.delete')}</Button>
                    </Popconfirm>

                </Space>
            ),
        },
    ]

    const AddJobTaskModal = ({isModalOpen, setIsModalOpen}) => {

        const [levels, setLevels] = useState([])
        useEffect(()=>{
            getLevelListApi()
                .then(resp => {
                    if (resp.code === 200) {
                        const levels = resp.data
                        setLevels(levels)
                    }
                })
        },[])

        const [form] = Form.useForm()
        const handleOk = async () => {
            let data;
            try {
                data = await form.validateFields();
            } catch {
                return;
            }
            if (activeTab === 'default') {
                const [hour, minute] = data.date.split(':').map(Number);
                data.cron = `${minute} ${hour} * * *`;
                delete data.date;
            }
            // eslint-disable-next-line no-restricted-syntax
            for (const level of levels) {
                if (level.uuid === data.levelName) {
                    data.uuid = level.uuid
                    data.levelName = level.levelName
                }
            }
            addJobTaskApi("", data).then((response => {
                if (response.code === 200) {
                    setIsModalOpen(false);
                    getJobTaskList();
                    message.success(t('setting.timedTask.create.ok'));
                } else {
                    message.error(t('setting.timedTask.create.error') + response.msg);
                }
            })).catch(err => {
                const reason = err.response?.data?.msg
                message.error(reason || t('setting.timedTask.create.error'))
            })
        };
        const [activeTab, setActiveTab] = useState('default');

        const handleTabChange = (value) => {
            setActiveTab(value);
        };
        return (
            <Modal title={t('setting.timedTask.create.title')} open={isModalOpen} onOk={handleOk} onCancel={() => setIsModalOpen(false)}>
                <Alert message={t('setting.timedTask.tips1')} type="warning" showIcon closable />
                <br/>
                <Form
                    form={form}
                    layout="horizontal"
                    labelCol={{
                        span: 6,
                    }}
                    initialValues={{
                        times: 1,
                        sleep: 5
                    }}
                >
                    <Segmented
                        block
                        value={activeTab}
                        onChange={handleTabChange}
                        options={[
                            {label: t('setting.timedTask.mode.default'), value: 'default'},
                            {label: t('setting.timedTask.mode.custom'), value: 'custom'},
                        ]}
                    />
                    <br/>
                    {activeTab === 'default' && <div>
                        <Form.Item
                            label={`${t('setting.timedTask.form.time')} (UTC+8)`}
                            name='date'
                            rules={[{required: true, message: t('setting.timedTask.form.time.required'),},]}
                        >
                            <Input type="time" step={60} />
                        </Form.Item>
                    </div>}
                    {activeTab === 'custom' && <div>
                        <Form.Item
                            label={`${t('setting.timedTask.form.cron')} (UTC+8)`}
                            name='cron'
                            rules={[
                                { required: true, message: t('setting.timedTask.form.cron.required') },
                                {
                                    // The server's cron.ParseStandard validates ranges, lists and steps.
                                    pattern: /^\s*\S+(?:\s+\S+){4}\s*$/,
                                    message: t('setting.timedTask.form.cron.pattern'),
                                },
                            ]}
                        >
                            <Input placeholder={t('setting.timedTask.form.cron.placeholder')} />
                        </Form.Item>
                    </div>}
                    <Form.Item
                        label={t('setting.timedTask.column.category')}
                        name='category'
                        rules={[{required: true, message: t('setting.timedTask.form.category.required'),},]}
                    >
                        <Select>
                            <Option value="startGame">{t('setting.timedTask.category.startGame')}</Option>
                            <Option value="stopGame">{t('setting.timedTask.category.stopGame')}</Option>
                            <Option value="backup">{t('setting.timedTask.category.backup')}</Option>
                            <Option value="update">{t('setting.timedTask.category.update')}</Option>
                            <Option value="start">{t('setting.timedTask.category.start')}</Option>
                            <Option value="stop">{t('setting.timedTask.category.stop')}</Option>
                            <Option value="regenerate">{t('setting.timedTask.category.regenerate')}</Option>
                            <Option value="none">{t('setting.timedTask.category.none')}</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item
                        label={t('setting.timedTask.column.level')}
                        name='levelName'
                        rules={[{required: true, message: t('setting.timedTask.form.level.required'),},]}
                    >
                        <Select>
                            {levels.map((item,index)=>
                                <Option key={index} value={item.uuid}>{item.levelName}</Option>
                            )}
                        </Select>
                    </Form.Item>
                    <Form.Item
                        label={t('setting.timedTask.column.comment')}
                        name='comment'
                    >
                        <Input placeholder={t('setting.timedTask.column.comment')}
                        />
                    </Form.Item>
                    <Form.Item
                        label={t('setting.timedTask.column.announcement')}
                        name='announcement'
                    >
                        <TextArea rows={6} placeholder={t('setting.announcement.placeholder')} />
                    </Form.Item>
                    <Form.Item
                        label={t('setting.delay.label')}
                        name='sleep'
                    >
                        <InputNumber
                            addonAfter={t('setting.delay.unit')}
                            style={{width: 120,}}
                            placeholder={t('setting.delay.placeholder')} />
                    </Form.Item>
                    <Form.Item
                        label={t('setting.announcementCount.label')}
                        name='times'
                    >
                        <InputNumber
                            addonAfter={t('setting.announcementCount.unit')}
                            style={{width: 120,}}
                            placeholder={t('setting.announcementCount.label')} />
                    </Form.Item>
                </Form>
            </Modal>
        )
    }

    return (<>
                {active && <TaskClocks/>}
                <div>
                    <Space size={16} wrap>
                        <Button type="primary" onClick={() => {setIsOpenAddJobTask(true)}}>
                            {t('setting.timedTask.button.create')}
                        </Button>
                        <a
                            target={'_blank'}
                            href={`https://cron.qqe2.com`} rel="noreferrer" >
                            {t('setting.timedTask.onlineCron')}
                        </a>
                    </Space>
                </div>
                <br/>
                <Table
                    scroll={{
                        x: 600,
                    }}
                    columns={columns}
                    dataSource={dataSource}
                    pagination={{
                        current: currentPage,
                        pageSize,
                        total: data.length,
                        onChange: setCurrentPage,
                        showSizeChanger: true,
                        onShowSizeChange: (current, size) => setPageSize(size),
                    }}
                />
            <AddJobTaskModal isModalOpen={isOpenAddJobTask} setIsModalOpen={setIsOpenAddJobTask}/>
    </>)
}